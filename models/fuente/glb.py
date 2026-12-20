"""Mini-biblioteca para generar modelos 3D (GLB) por código: tornos, cajas redondeadas y exportación glTF."""
import json, struct
import numpy as np

def srgb(h):
    h = h.lstrip('#'); c = np.array([int(h[i:i+2], 16) for i in (0, 2, 4)]) / 255.0
    return [float(x) for x in np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)] + [1.0]

def rot(axis, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a); M = np.eye(3)
    if axis == 'x': M[1, 1], M[1, 2], M[2, 1], M[2, 2] = c, -s, s, c
    if axis == 'y': M[0, 0], M[0, 2], M[2, 0], M[2, 2] = c, s, -s, c
    if axis == 'z': M[0, 0], M[0, 1], M[1, 0], M[1, 1] = c, -s, s, c
    return M

class Scene:
    def __init__(self):
        self.mats = {}; self.geo = {}
    def material(self, name, color, metal=0.0, rough=0.5, base=None, normal=None, nscale=1.0, alpha=None, mr=None):
        pbr = dict(baseColorFactor=srgb(color) if base is None else [1, 1, 1, 1], metallicFactor=metal, roughnessFactor=rough)
        self.mats[name] = dict(name=name, pbrMetallicRoughness=pbr, doubleSided=False)
        self.tex = getattr(self, 'tex', {})
        self.tex[name] = dict(base=base, normal=normal, nscale=nscale, alpha=alpha, mr=mr)
    def add(self, mat, P, N, R=np.eye(3), t=(0, 0, 0), UV=None):
        P = np.asarray(P, float); N = np.asarray(N, float)
        shp = P.shape[:2]
        Pf = P.reshape(-1, 3) @ R.T + np.asarray(t, float); Nf = N.reshape(-1, 3) @ R.T
        Nf /= np.maximum(np.linalg.norm(Nf, axis=1, keepdims=True), 1e-12)
        m, n = shp; ii, jj = np.meshgrid(np.arange(m - 1), np.arange(n - 1), indexing='ij')
        a = (ii * n + jj).ravel(); b = a + 1; c = a + n; d = c + 1
        tri = np.concatenate([np.stack([a, c, b], 1), np.stack([b, c, d], 1)])
        p0, p1, p2 = Pf[tri[:, 0]], Pf[tri[:, 1]], Pf[tri[:, 2]]
        gn = np.cross(p1 - p0, p2 - p0); nn = Nf[tri[:, 0]] + Nf[tri[:, 1]] + Nf[tri[:, 2]]
        if np.sum(np.einsum('ij,ij->i', gn, nn)) < 0: tri = tri[:, [0, 2, 1]]
        g = self.geo.setdefault(mat, dict(P=[], N=[], I=[], U=[], off=0))
        g['U'].append(np.zeros((len(Pf), 2)) if UV is None else np.asarray(UV, float).reshape(-1, 2)); g['P'].append(Pf); g['N'].append(Nf); g['I'].append(tri + g['off']); g['off'] += len(Pf)

    # ---- sólido de revolución (eje Z) ----
    def lathe(self, mat, pts, seg=96, ridge=None, theta=None, uvf=None, **xf):
        """pts: lista de (r, z) en mm; se recorre con el exterior del sólido a la derecha.
        ridge=(N, profundidad, [flags por punto]) estría los puntos marcados."""
        pts = np.asarray(pts, float) * 1e-3
        th0, th1 = (0, 2 * np.pi) if theta is None else (np.radians(theta[0]), np.radians(theta[1]))
        th = np.linspace(th0, th1, seg + 1)
        r = np.repeat(pts[:, :1], seg + 1, axis=1); z = np.repeat(pts[:, 1:], seg + 1, axis=1)
        if ridge:
            N_, dep, flags = ridge; g = .5 + .5 * np.tanh(2.6 * np.sin(N_ * th))
            f = np.asarray(flags, float)[:, None]
            r = r - f * dep * 1e-3 * (1 - g[None, :])
        P = np.stack([r * np.cos(th), r * np.sin(th), z], -1)
        d = np.diff(pts, axis=0); L = np.maximum(np.linalg.norm(d, axis=1), 1e-12)
        nseg = np.stack([d[:, 1] / L, -d[:, 0] / L], 1)
        nv = np.zeros((len(pts), 2)); nv[:-1] += nseg; nv[1:] += nseg
        nv /= np.maximum(np.linalg.norm(nv, axis=1, keepdims=True), 1e-12)
        Na = np.stack([nv[:, :1] * np.cos(th)[None, :], nv[:, :1] * np.sin(th)[None, :], np.repeat(nv[:, 1:], seg + 1, axis=1)], -1)
        if ridge:
            di = np.gradient(P, axis=0); dj = np.gradient(P, axis=1)
            Nn = np.cross(di, dj); Nn /= np.maximum(np.linalg.norm(Nn, axis=-1, keepdims=True), 1e-12)
            s = np.sign(np.sum(Nn * Na, -1, keepdims=True)); s[s == 0] = 1
            Na = Nn * s
        UV = None if uvf is None else np.stack(uvf(th[None, :] + 0 * r, r, z), -1)
        self.add(mat, P, Na, UV=UV, **self._xf(xf))

    def _xf(self, xf):
        return dict(R=xf.get('R', np.eye(3)), t=xf.get('t', (0, 0, 0)))

    # ---- caja redondeada ----
    def rbox(self, mat, c, h, r, uvs=.02, **xf):
        """c: centro, h: semiejes, r: radio de redondeo (metros)."""
        c = np.asarray(c, float); h = np.asarray(h, float); f = np.array([0, .12, .3, .5, .7, .88, 1.0])
        def samp(hb):
            rr = min(r, hb * .99); inner = np.linspace(-hb + rr, hb - rr, max(2, int(((hb - rr) * 2) / .006) + 2))
            return np.unique(np.concatenate([-hb + rr * f, inner, hb - rr * f[::-1]]))
        for a in range(3):
            for s in (-1, 1):
                b, cc = [k for k in range(3) if k != a]
                U, V = np.meshgrid(samp(h[b]), samp(h[cc]), indexing='ij')
                p = np.zeros(U.shape + (3,)); p[..., a] = s * h[a]; p[..., b] = U; p[..., cc] = V
                lim = np.maximum(h - r, 0); cl = np.clip(p, -lim, lim); dd = p - cl
                ln = np.linalg.norm(dd, axis=-1, keepdims=True)
                fn = np.zeros(3); fn[a] = s
                n = np.where(ln > 1e-9, dd / np.maximum(ln, 1e-12), fn)
                q = cl + n * r
                R = xf.get('R', np.eye(3)); t = np.asarray(xf.get('t', (0, 0, 0)), float)
                self.add(mat, q, n, R=R, t=c + t, UV=np.stack([q[..., b] / uvs + a * .37, q[..., cc] / uvs + s * .21], -1))

    def quad(self, mat, c, w, h, **xf):
        """Plano w x h (metros) mirando a +Z, con UV 0..1 (v=0 arriba). Sirve para decales."""
        x = np.array([-w / 2, w / 2]); y = np.array([h / 2, -h / 2]); X, Y = np.meshgrid(x, y)
        P = np.stack([X, Y, 0 * X], -1); N = np.zeros_like(P); N[..., 2] = 1
        UV = np.stack([(X + w / 2) / w, (h / 2 - Y) / h], -1)
        self.add(mat, P + np.asarray(c, float), N, UV=UV, **self._xf(xf))

    def cyl(self, mat, r, z0, z1, seg=48, ridge=None, caps=True, **xf):
        pts = [(0, z0), (r, z0), (r, z1), (0, z1)] if caps else [(r, z0), (r, z1)]
        if ridge:
            N_, dep = ridge; ridge = (N_, dep, [0, 1, 1, 0] if caps else [1, 1])
        self.lathe(mat, pts, seg=seg, ridge=ridge, **xf)

    def bounds(self):
        allp = np.concatenate([np.concatenate(g['P']) for g in self.geo.values()])
        return allp.min(0), allp.max(0)

    def center(self):
        lo, hi = self.bounds(); off = -(lo + hi) / 2
        for g in self.geo.values():
            g['P'] = [p + off for p in g['P']]

    def save(self, path, name='modelo'):
        bin_ = bytearray(); views = []; accs = []; prims = []; mats = []; matidx = {}; images = []; textures = []; cache = {}
        import io
        def img(im):
            if id(im) in cache: return cache[id(im)]
            b = io.BytesIO(); im.save(b, 'PNG'); data = b.getvalue()
            while len(bin_) % 4: bin_.append(0)
            views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(data))); bin_.extend(data)
            images.append(dict(bufferView=len(views) - 1, mimeType='image/png')); textures.append(dict(source=len(images) - 1, sampler=0))
            cache[id(im)] = len(textures) - 1; return cache[id(im)]
        def push(arr, target):
            while len(bin_) % 4: bin_.append(0)
            views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=arr.nbytes, target=target)); bin_.extend(arr.tobytes()); return len(views) - 1
        for k, (mname, g) in enumerate(self.geo.items()):
            P = np.concatenate(g['P']).astype(np.float32); N = np.concatenate(g['N']).astype(np.float32); I = np.concatenate(g['I'])
            T = getattr(self, 'tex', {}).get(mname, {}); UVa = np.concatenate(g['U']).astype(np.float32)
            idt = np.uint16 if len(P) < 65535 else np.uint32; I = I.astype(idt).ravel()
            vp = push(P, 34962); vn = push(N, 34962); vi = push(I, 34963)
            hasuv = any(T.get(k) is not None for k in ('base', 'normal'))
            if hasuv: vu = push(UVa, 34962)
            accs.append(dict(bufferView=vp, componentType=5126, count=len(P), type='VEC3', min=[float(x) for x in P.min(0)], max=[float(x) for x in P.max(0)]))
            accs.append(dict(bufferView=vn, componentType=5126, count=len(N), type='VEC3'))
            accs.append(dict(bufferView=vi, componentType=5125 if idt == np.uint32 else 5123, count=len(I), type='SCALAR'))
            matidx[mname] = len(mats); mats.append(self.mats[mname])
            ai = len(accs) - 3
            at = dict(POSITION=ai, NORMAL=ai + 1)
            if hasuv:
                accs.append(dict(bufferView=vu, componentType=5126, count=len(UVa), type='VEC2')); at['TEXCOORD_0'] = len(accs) - 1
            prims.append(dict(attributes=at, indices=ai + 2, material=matidx[mname], mode=4))
            mat_ = mats[-1]
            if T.get('base') is not None:
                mat_['pbrMetallicRoughness']['baseColorTexture'] = dict(index=img(T['base']))
                if T.get('alpha'): mat_['alphaMode'] = T['alpha']
            if T.get('normal') is not None:
                mat_['normalTexture'] = dict(index=img(T['normal']), scale=T.get('nscale', 1.0))
        while len(bin_) % 4: bin_.append(0)
        j = dict(asset=dict(version='2.0', generator='gen3d'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, name=name)], meshes=[dict(name=name, primitives=prims)],
                 materials=mats, **(dict(images=images, textures=textures, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)]) if images else {}), buffers=[dict(byteLength=len(bin_))], bufferViews=views, accessors=accs)
        js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
        glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
        open(path, 'wb').write(glb); return len(glb)
