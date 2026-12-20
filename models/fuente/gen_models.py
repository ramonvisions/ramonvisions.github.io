"""Genera los tres modelos GLB de 'Mi equipo' (Sony A6700, E 18-135 y FE 70-200 GM II) por código.
Medidas reales (mm) tomadas de las fichas y proporciones de las fotos de producto. Texturas procedurales (tex.py).
Uso: python3 gen_models.py <carpeta_salida>"""
import sys, os
import numpy as np
from glb import Scene, rot
import tex as T

MM = 1e-3
TAU = 2 * np.pi

def materials(S):
    S.material('black', '#1c1c1f', 0.0, 0.55)
    S.material('body', '#1b1b1e', 0.0, 0.5, normal=T.grain(256, 5, 1.1), nscale=.45)
    S.material('grip', '#101011', 0.0, 0.78, normal=T.leather(256, 3, 4.5), nscale=.8)
    S.material('rubber', '#131314', 0.0, 0.88)
    S.material('cavity', '#050506', 0.0, 0.9)
    S.material('metal_dark', '#2d2e33', 0.85, 0.34)
    S.material('silver', '#cfd2d8', 1.0, 0.26)
    S.material('glass', '#0a1220', 0.0, 0.04)
    S.material('glass_c', '#ffffff', 0.0, 0.05, base=T.glass_coating(512))
    S.material('lcd', '#06070a', 0.0, 0.07)
    S.material('sensor', '#222f55', 0.55, 0.14)
    S.material('white', '#b9b9b5', 0.0, 0.5)
    S.material('white2', '#a4a5a2', 0.0, 0.55)
    S.material('red', '#d6431f', 0.0, 0.4)
    S.material('mark', '#e8e8e8', 0.0, 0.6)
    S.material('contact', '#b89a4a', 1.0, 0.3)

def decal(S, name, img, rough=.5):
    S.material(name, '#ffffff', 0.0, rough, base=img, alpha='BLEND')

def transform_all(S, R):
    for g in S.geo.values():
        g['P'] = [p @ R.T for p in g['P']]; g['N'] = [n @ R.T for n in g['N']]

# ---------------------------------------------------------------- rótulos
def decal_sony():
    im, d = T.canvas(1024, 256); T.text(d, (512, 128), 'SONY', T.font('serifb', 190), (232, 232, 232, 255), spacing=14); return im
def decal_alpha():
    im, d = T.canvas(256, 256); T.text(d, (128, 118), 'α', T.font('serifi', 230), (232, 232, 232, 255)); return im
def decal_dial():
    im, d = T.canvas(512, 512, (210, 210, 214, 0))
    d.ellipse((6, 6, 506, 506), outline=(120, 120, 125, 255), width=5); d.ellipse((70, 70, 442, 442), outline=(90, 90, 95, 255), width=3)
    for k, ch in enumerate(['P', 'A', 'S', 'M', 'AUTO', 'S&Q']):
        a = 90 - k * 60; cx, cy = 256 + 175 * np.cos(np.radians(a)), 256 - 175 * np.sin(np.radians(a))
        T.rotated_text(im, (cx, cy), ch, T.font('interb', 56 if len(ch) == 1 else 32), a - 90, (225, 225, 228, 255))
    return im
def decal_g():
    im, d = T.canvas(256, 256, (214, 67, 31, 255)); T.text(d, (128, 132), 'G', T.font('interb', 190), (246, 246, 246, 255)); return im

# ---------------------------------------------------------------- A6700
def a6700():
    S = Scene(); materials(S)
    x0, y0 = .0150, -.0055
    for n, im in (('d_sony', decal_sony()), ('d_alpha', decal_alpha()), ('d_dial', decal_dial())):
        decal(S, n, im)
    S.rbox('body', (0, -.0025, -.0105), (.061, .032, .027), .0055, uvs=.03)
    S.rbox('grip', (-.0435, -.003, 0), (.0175, .0315, .0375), .0145, uvs=.018)
    S.rbox('body', (.004, .0305, -.0270), (.026, .004, .0105), .0035, uvs=.03)
    S.rbox('metal_dark', (.007, .0351, -.0270), (.0095, .0007, .0090), .0005)
    S.rbox('cavity', (.007, .0357, -.0270), (.0082, .0001, .0072), .0001)
    for k in range(5):
        S.rbox('contact', (.001 + k * .003, .0358, -.0262), (.0005, .00012, .0032), .0001)
    S.rbox('rubber', (.004, .0270, -.0397), (.0118, .0072, .0022), .0018)
    S.rbox('lcd', (.004, .0272, -.0421), (.0082, .0050, .0003), .0002)
    # ruedas y botones superiores
    S.cyl('metal_dark', 10.5, 0, 6, seg=96, ridge=(40, .45), R=rot('x', -90), t=(-.0415, .0285, -.0120))
    S.quad('d_dial', (0, 0, 0), .0196, .0196, R=rot('x', -90), t=(-.0415, .03455, -.0120))
    S.cyl('metal_dark', 9, -3, 3, seg=96, ridge=(54, .35), R=rot('y', 90), t=(-.0415, .0222, .0268))
    S.cyl('black', 6.5, 0, 1.2, seg=48, R=rot('x', -90), t=(-.0505, .0285, .0115))
    S.cyl('rubber', 4.0, 1.2, 3.4, seg=48, R=rot('x', -90), t=(-.0505, .0285, .0115))
    S.cyl('red', 3.4, 0, 1.0, seg=32, R=rot('x', -90), t=(-.0245, .0295, -.0075))
    S.cyl('metal_dark', 3.4, 0, 1.0, seg=32, R=rot('x', -90), t=(-.0245, .0295, .0035))
    # montura E
    t = (x0, y0, .0165)
    S.lathe('black', [(28.8, 0), (28.8, 1.3), (25.0, 1.3)], seg=128, t=t)
    S.lathe('silver', [(25.0, 1.3), (25.0, 5.5), (19.5, 5.5), (19.5, 1.3)], seg=128, t=t)
    S.lathe('cavity', [(19.5, 1.45), (0, 1.45)], seg=96, t=t)
    S.rbox('metal_dark', (x0, y0, .0165 + .0016), (.0128, .0089, .0001), .0001)
    S.rbox('sensor', (x0, y0, .0165 + .00165), (.0117, .0078, .0003), .0002)
    for a in (100, 220, 340):
        S.rbox('silver', (x0 + .0197 * np.cos(np.radians(a)), y0 + .0197 * np.sin(np.radians(a)), .0165 + .0035), (.0040, .0014, .0010), .0004, R=rot('z', a + 90))
    for k in range(7):
        S.rbox('contact', (x0 - .0150 + k * .0016, y0 - .0165 + (k % 2) * .0004, .0165 + .0015), (.0005, .0005, .0001), .0001)
    S.cyl('black', 3.5, 0, 1.6, seg=48, t=(-.0125, -.0185, .0165))
    S.cyl('silver', 1.1, 1.6, 2.0, seg=24, t=(-.0125, -.0185, .0165))
    S.cyl('lcd', 2.0, 0, .5, seg=24, t=(.0420, .0200, .0165))
    S.quad('d_sony', (-.0115, .0218, .0167), .0190, .0048)
    S.quad('d_alpha', (.0480, .0215, .0167), .0070, .0070)
    for sx, rr in ((1, rot('y', 90)), (-1, rot('y', -90))):
        S.cyl('metal_dark', 3.5, 0, 4.5, seg=32, R=rr, t=(sx * .061, .0200, -.0100))
        S.cyl('silver', 2.4, 4.5, 5.0, seg=32, R=rr, t=(sx * .061, .0200, -.0100))
    # parte trasera
    S.rbox('black', (.012, -.0085, -.0379), (.0392, .0225, .0005), .003)
    S.rbox('lcd', (.012, -.0085, -.0384), (.0365, .0200, .0004), .002)
    S.cyl('metal_dark', 14.5, 0, 2.0, seg=120, ridge=(60, .35), R=rot('x', 180), t=(-.0425, -.0105, -.0375))
    S.cyl('black', 9.0, 2.0, 2.7, seg=64, R=rot('x', 180), t=(-.0425, -.0105, -.0375))
    S.cyl('metal_dark', 5.4, 2.7, 3.1, seg=48, R=rot('x', 180), t=(-.0425, -.0105, -.0375))
    for (bx, by) in ((-.0425, .0125), (-.0425, .0165), (-.0505, -.0300), (-.0385, -.0300)):
        S.cyl('metal_dark', 3.0, 0, 1.3, seg=32, R=rot('x', 180), t=(bx, by, -.0375))
    S.rbox('grip', (-.0572, .0075, -.0393), (.0030, .0100, .0020), .0015, uvs=.018)
    S.cyl('silver', 4.5, -.3, .6, seg=48, R=rot('x', 90), t=(x0, -.0345, -.0030))
    S.center(); return S

# ---------------------------------------------------------------- E 18-135
def lens18135():
    S = Scene(); materials(S)
    W, H = 2048, 330
    im, d = T.canvas(W, H, (28, 28, 31, 255))
    u = lambda deg: (270 + deg) / 360 * W
    for lab, off in zip(['18', '24', '35', '50', '70', '100', '135'], [0, -7.5, -15.5, -25, -36, -49, -64]):
        T.text(d, (u(off), 38), lab, T.font('narrow', 36), (232, 232, 232, 255))
    d.rectangle((u(0) - 3, 70, u(0) + 3, 112), fill=(236, 236, 236, 255))
    T.text(d, (u(6), 215), '3.5-5.6/18-135', T.font('narrowb', 50), (232, 232, 232, 255), spacing=4)
    T.text(d, (u(-17), 295), 'Optical SteadyShot', T.font('narrow', 30), (150, 150, 156, 255))
    S.material('lens_base', '#ffffff', 0.0, 0.55, base=im.convert('RGB'))
    S.lathe('black', [(0, 1.5), (20, 1.5)], seg=64)
    S.lathe('silver', [(20, 2.0), (20, 0), (26.5, 0), (26.5, 2.5)], seg=128)
    S.lathe('black', [(26.5, 2.5), (29.5, 2.5)], seg=160)
    S.lathe('lens_base', [(29.5, 2.5), (29.5, 31.5)], seg=240, uvf=lambda th, r, z: (th / TAU, (31.5e-3 - z) / 29e-3))
    for a in (60, 180, 300):
        S.rbox('contact', (.0212 * np.cos(np.radians(a)), .0212 * np.sin(np.radians(a)), -.0001), (.0016, .0010, .0002), .0001)
    S.lathe('rubber', [(29.5, 31.5), (33.2, 31.5)], seg=360, ridge=(90, .4, [0, 1]))
    S.lathe('rubber', [(33.2, 31.5), (33.2, 49.3)], seg=360, ridge=(90, .4, [1, 1]))
    S.lathe('rubber', [(33.2, 49.3), (32.4, 49.3), (32.4, 51.0), (33.4, 51.0)], seg=360, ridge=(90, .4, [1, 0, 0, 0]))
    S.lathe('rubber', [(33.4, 51.0), (33.4, 68.0)], seg=360, ridge=(100, .4, [1, 1]))
    S.lathe('black', [(33.4, 68.0), (33.8, 69.0), (33.8, 86.0), (32.5, 87.2), (30.5, 87.2), (30.5, 82.0), (27.0, 82.0)], seg=160)
    rs = np.array([27, 24, 20, 16, 12, 8, 4, 0.0])
    S.lathe('glass_c', list(zip(rs, 80.0 + 1.8 * (rs / 27) ** 2)), seg=96, uvf=lambda th, r, z: (r * np.cos(th) / (2 * .027) + .5, .5 - r * np.sin(th) / (2 * .027)))
    S.lathe('metal_dark', [(27.0, 82.0), (27.0, 81.6), (26.4, 81.6), (26.4, 82.0)], seg=96)
    S.cyl('red', .9, 0, .9, seg=24, R=rot('x', 90), t=(0, -.0330, 66 * MM))
    S.rbox('black', (-.0299, 0, 24 * MM), (1.2 * MM, 3.5 * MM, 6 * MM), .6 * MM)
    transform_all(S, rot('x', -90)); S.center(); return S

# ---------------------------------------------------------------- FE 70-200 GM II
def panel_texture():
    W, H = 260, 1024; im, d = T.canvas(W, H, (176, 177, 174, 255))
    th0, th1 = -63.0, 63.0
    yv = lambda yy: (th1 - np.degrees(np.arcsin(yy / 43.3))) / (th1 - th0) * H
    f = T.font('narrow', 21); fb = T.font('narrowb', 22); ink = (30, 30, 32, 255)
    T.text(d, (W / 2, yv(34.5)), 'AF / MF', fb, ink)
    T.text(d, (W / 2, yv(21.5)), 'FULL TIME DMF', f, ink); T.text(d, (W / 2, yv(11.5)), 'ON / OFF', f, ink)
    T.text(d, (W / 2, yv(3.2)), 'FULL / ∞-3m', f, ink)
    T.text(d, (W / 2, yv(-1.6)), 'OSS', fb, ink); T.text(d, (W / 2, yv(-10.4)), 'ON / OFF', f, ink)
    T.text(d, (W / 2, yv(-15.5)), 'MODE', fb, ink); T.text(d, (W / 2, yv(-26)), '1  2  3', f, ink)
    return im.convert('RGB')

def lens70200():
    S = Scene(); materials(S)
    decal(S, 'd_g', decal_g(), .4)
    S.material('panel', '#ffffff', 0.0, 0.55, base=panel_texture())
    S.lathe('cavity', [(0, 1.0), (22, 1.0)], seg=64)
    S.lathe('silver', [(22, 2.0), (22, 0), (29, 0), (29, 4.5)], seg=160)
    S.lathe('black', [(29, 4.5), (31, 4.5), (31, 7.0)], seg=160)
    S.lathe('white', [(31, 7.0), (34, 18), (37.5, 29), (40.5, 38), (41.4, 62), (42.5, 63), (42.5, 89)], seg=240)
    S.lathe('white', [(42.5, 89), (43.2, 89)], seg=480, ridge=(120, .3, [0, 1]))
    S.lathe('white', [(43.2, 89), (43.2, 102)], seg=480, ridge=(120, .3, [1, 1]))
    S.lathe('white', [(43.2, 102), (42.5, 102), (42.5, 108), (43.4, 108)], seg=480, ridge=(120, .3, [1, 0, 0, 0]))
    S.lathe('rubber', [(43.4, 108), (43.4, 141)], seg=480, ridge=(110, .55, [1, 1]))
    S.lathe('white', [(43.4, 141), (44.0, 141), (44.0, 160), (42.8, 160), (42.8, 165), (43.4, 165)], seg=240)
    S.lathe('rubber', [(43.4, 165), (43.4, 193)], seg=480, ridge=(110, .55, [1, 1]))
    S.lathe('black', [(43.4, 193), (41.5, 193), (41.5, 196), (40, 196), (40, 194.5), (37, 194.5)], seg=240)
    rs = np.array([37, 33, 28, 22, 16, 10, 5, 0.0])
    S.lathe('glass_c', list(zip(rs, 193.0 + 1.5 * (1 - (rs / 37) ** 2))), seg=96, uvf=lambda th, r, z: (r * np.cos(th) / (2 * .037) + .5, .5 - r * np.sin(th) / (2 * .037)))
    S.lathe('white', [(43.0, 196), (45.3, 196), (56.5, 276)], seg=240)
    S.lathe('rubber', [(56.5, 276), (56.5, 278), (54.0, 278)], seg=240)
    S.lathe('cavity', [(54.0, 278), (54.0, 276), (43.0, 196)], seg=240)
    th1 = np.radians(63.0)
    S.lathe('panel', [(42.9, 65), (42.9, 89)], seg=80, theta=(-63, 63), uvf=lambda th, r, z: ((89e-3 - z) / 24e-3, (th1 - th) / (2 * th1)))
    for yy in (27, 15, 7.7, -6.7, -21):
        ph = np.degrees(np.arcsin(yy / 43.3)); xx = np.sqrt(43.3 ** 2 - yy ** 2)
        S.rbox('black', (xx * MM, yy * MM, 77.5 * MM), (.55 * MM, 1.5 * MM, 5.0 * MM), .35 * MM, R=rot('z', ph))
    S.lathe('white2', [(5.8, 0), (5.8, 1.4), (4.0, 1.4)], seg=64, R=rot('y', 90), t=(43.8 * MM, 0, 150 * MM))
    ph = 22.7; rr = 44.4
    S.rbox('red', (rr * np.cos(np.radians(ph)) * MM, rr * np.sin(np.radians(ph)) * MM, 150 * MM), (.6 * MM, 3.4 * MM, 3.9 * MM), .5 * MM, R=rot('z', ph))
    rd = 45.1
    S.quad('d_g', (0, 0, 0), 6.0 * MM, 6.8 * MM, R=rot('z', ph) @ rot('y', 90), t=(rd * np.cos(np.radians(ph)) * MM, rd * np.sin(np.radians(ph)) * MM, 150 * MM))
    S.cyl('mark', 1.3, 0, .6, seg=24, R=rot('y', 90), t=(31.4 * MM, 0, 9.6 * MM))
    S.cyl('black', 1.0, 0, .6, seg=24, R=rot('y', 90), t=(41.1 * MM, 0, 59.5 * MM))
    S.lathe('white', [(41.4, 37), (44.6, 37), (44.6, 57), (41.4, 57)], seg=240)
    S.cyl('white2', 7.5, 0, 6, seg=64, ridge=(30, .4), R=rot('y', 90), t=(.029, -.033, .0494))
    S.cyl('white', 5.5, 6, 6.8, seg=48, R=rot('y', 90), t=(.029, -.033, .0494))
    S.rbox('white', (0, -54 * MM, 47 * MM), (13 * MM, 12 * MM, 11 * MM), 3 * MM)
    S.rbox('white', (0, -70 * MM, 76 * MM), (13 * MM, 5.5 * MM, 40 * MM), 3 * MM)
    S.rbox('rubber', (0, -75.6 * MM, 76 * MM), (11 * MM, .5 * MM, 38 * MM), .4 * MM)
    transform_all(S, rot('y', -90)); S.center(); return S

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    os.makedirs(out, exist_ok=True)
    for name, fn in (('sony-a6700', a6700), ('sony-e-18-135', lens18135), ('sony-fe-70-200-gm2', lens70200)):
        S = fn(); n = S.save(os.path.join(out, name + '.glb'), name)
        lo, hi = S.bounds(); tris = sum(sum(len(i) for i in g['I']) for g in S.geo.values())
        print(name, f'{n/1024:.0f} KB', f'{tris} tris', 'dim mm', np.round((hi - lo) * 1000, 1))
