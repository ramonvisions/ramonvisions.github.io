/* «Mi cámara»: tres fichas con la cámara y los dos objetivos flotando, que se giran con el ratón, el dedo o las flechas.
   Se empaqueta con esbuild en assets/piezas-3d.js (construir.sh). Un solo lienzo para las tres: va por encima de la rejilla y cada
   pieza se dibuja en un cuadrado centrado en su ficha (--z veces el hueco), así puede salirse del borde. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const RAD = Math.PI / 180, FOV = 16, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), acerca = (d, a, k, dt) => d + (a - d) * (1 - Math.exp(-k * dt));
/* pose de salida (grados), tamaño (radio de la pieza respecto al medio cuadrado), luces de contorno y vaivén. Las imágenes de espera (fichas.py) se hacen con esto */
const PIEZAS = {
  camara: { giro: 31, alza: 9, ladea: 0, r: .80, a: ['#9fb4ff', 2.4], b: ['#ffffff', 1.8], k: 1.7, w: .52, f: 0 },
  zoom: { giro: 47, alza: 13, ladea: 17, r: .70, a: ['#ffffff', 3.4], b: ['#9fb4ff', 3], k: 2.1, w: .47, f: 1.7 },
  tele: { giro: 57, alza: 10, ladea: 24, r: .86, a: ['#d2ff02', 2.2], b: ['#ffffff', 1.4], k: 1.1, w: .43, f: 3.1 },
};

let ENV = null;   // reflejos del plató
/* plató: paneles de luz que se reflejan en el cuerpo negro y en el cristal */
function plato(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(.02, .022, .027);
  const panel = (x, y, z, w, h, i, c = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(0, 5, .5, 5, 2.6, 7); panel(-5, 1.2, 1.5, .9, 5, 11); panel(5, 1.4, .5, 1.1, 5, 8); panel(-2.2, 1.6, 5, 1.5, 2.2, 3.2);
  panel(2.6, .4, 5, .35, 3.4, 5); panel(1.5, 1.8, -5, 5, .7, 6); panel(0, -5, 0, 7, 7, .3, '#aab4cc');
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .012).texture;
  g.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return t;
}

/* el cristal del modelo es una textura plana y clara: encima va una lente curva, con su reflejo. «mira» = 1 delante, -1 detrás */
function cristal(g, radio, z, flecha, tapa, mira = 1, reflejo = 1) {
  const R = (radio * radio + flecha * flecha) / (2 * flecha), e = new THREE.SphereGeometry(R, 56, 14, 0, Math.PI * 2, 0, Math.asin(radio / R));
  e.rotateX(Math.PI / 2 * mira); e.translate(0, 0, z - R * mira);
  const c = new THREE.Mesh(e, new THREE.MeshPhysicalMaterial({
    color: '#05060a', roughness: .04, metalness: 0, transparent: true, opacity: tapa, envMap: ENV, envMapIntensity: reflejo, clearcoat: 1, clearcoatRoughness: .02,
    iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [260, 420], specularIntensity: 1, depthWrite: false,
  }));
  c.renderOrder = 2; g.add(c);
}
/* aro negro mate sobre las letras ilegibles del borde frontal (perfil en mm: radio, z) */
function aro(g, perfil) {
  const h = new THREE.LatheGeometry(perfil.map(([a, b]) => new THREE.Vector2(a / 1000, b / 1000)), 96); h.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(h, new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: .42, metalness: .1, side: THREE.DoubleSide })));
}
/* la trasera del modelo es una tapa lisa: aquí se le ponen la pantalla, con una foto de Ramón, y los mandos (medidas en metros) */
function trasera(g, foto) {
  const placa = (w, h, r, d) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .0003, bevelThickness: .0003, bevelSegments: 2, curveSegments: 8 }); };
  const Z = -.0214, t = new THREE.Group(); t.position.z = Z; t.rotation.y = Math.PI; g.add(t);      // mirando hacia atrás: la x va al revés
  const mate = new THREE.MeshStandardMaterial({ color: '#111214', roughness: .55, metalness: .1 }), negro = new THREE.MeshStandardMaterial({ color: '#070708', roughness: .5, metalness: 0, envMap: ENV, envMapIntensity: .5 });
  const marco = new THREE.Mesh(placa(.0705, .0452, .0022, .0009), negro); marco.position.set(-.0145, -.0068, 0); t.add(marco);
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(.0612, .0408), new THREE.MeshBasicMaterial({ map: foto, toneMapped: false, color: '#e2e2e2' })); pant.position.set(-.0145, -.0068, .00135); t.add(pant);
  const boton = (x, y, r, h = .0011) => { const c = new THREE.CylinderGeometry(r * .93, r, h, 40); c.rotateX(Math.PI / 2); const m = new THREE.Mesh(c, mate); m.position.set(x, y, h / 2); t.add(m); };
  boton(.0375, -.0075, .0088, .0014); boton(.0375, -.0075, .0034, .0021);
  [[.0305, .0068], [.0445, .0068], [.0305, -.0215], [.0445, -.0215]].forEach(([x, y]) => boton(x, y, .0025));
}

export async function iniciar(sec, { glb, reducido = false, tactil = false } = {}) {
  const cv = sec.querySelector('canvas'), fichas = [...sec.querySelectorAll('[data-m]')];
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.autoClear = false; renderer.setClearColor(0, 0);
  const env = ENV = plato(renderer), camara = new THREE.PerspectiveCamera(FOV, 1, .02, 12), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
  const textura = (u) => new Promise((ok) => new THREE.TextureLoader().load(u, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, () => ok(null)));
  const [gltf, foto] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(glb), textura(sec.dataset.pantalla)]);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), coge = (n) => { const m = gltf.scene.getObjectByName(n); m.material.side = THREE.FrontSide; [m.material.map, m.material.normalMap, m.material.roughnessMap].forEach((t) => t && (t.anisotropy = aniso)); return m; };

  /* cada pieza, en su grupo y con las coordenadas de siempre (los objetivos, con la bayoneta en z = 0) */
  const cuerpos = {
    camara() { const g = new THREE.Group(), m = coge('SONY_A6700'); m.position.set(0, 0, 0); g.add(m); if (foto) trasera(g, foto); return g; },
    zoom() { const g = new THREE.Group(); g.add(coge('SONY_E_18_135')); cristal(g, .0186, .0826, .0021, .93, 1, .32); aro(g, [[18.9, 81.2], [19.5, 83.6], [20.4, 84.4], [21, 84.9], [25.2, 85], [25.6, 84.5], [26.4, 84.6]]); cristal(g, .0172, -.0056, .0011, .9, -1); return g; },
    tele() { const g = new THREE.Group(); g.add(coge('SONY_FE_70_200_GM2')); cristal(g, .0256, .1968, .0016, .62); aro(g, [[25.9, 196.2], [26.6, 197.2], [27.5, 197.5], [31.8, 197.5]]); cristal(g, .0165, -.0071, .0011, .9, -1); return g; },
  };
  const P = fichas.map((f) => {
    const o = PIEZAS[f.dataset.m], g = cuerpos[f.dataset.m](), hueco = f.querySelector('.tri__e'), escena = new THREE.Scene(), pivote = new THREE.Group(), base = new THREE.Group();
    const caja = new THREE.Box3().setFromObject(g), radio = caja.getSize(new THREE.Vector3()).length() / 2; g.position.sub(caja.getCenter(new THREE.Vector3()));
    base.rotation.set(o.alza * RAD, o.giro * RAD, o.ladea * RAD, 'ZXY'); base.add(g); pivote.add(base); escena.add(pivote); escena.environment = env;
    [['#ffffff', o.k, -.5, .75, .8], [...o.a, -1, .35, -.7], [...o.b, 1, .5, -.55]].forEach(([c, i, x, y, z]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); escena.add(l); });
    return { o, f, hueco, escena, pivote, d: radio / o.r / Math.tan(FOV / 2 * RAD), radio, ve: false, tocada: false, yaw: 0, pit: 0, vy: 0, vp: 0, sy: 0, sp: 0, mx: 0, my: 0, tx: 0, ty: 0, vai: 0, t: 0, vuelta: -1, agarra: null, x: 0, y: 0, l: 0 };
  });

  let W = 1, H = 1, pr = Math.min(devicePixelRatio || 1, tactil ? 1.75 : 2), corre = 0, antes = 0, listo = false, sucio = true;
  const medir = () => {
    const c = cv.getBoundingClientRect(); W = Math.round(c.width); H = Math.round(c.height); renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
    P.forEach((p) => { const r = p.hueco.getBoundingClientRect(), z = parseFloat(getComputedStyle(p.hueco).getPropertyValue('--z')) || 1.4; p.w = r.width; p.l = Math.min(r.width, r.height) * z; p.x = r.left - c.left + r.width / 2 - p.l / 2; p.y = r.top - c.top + r.height / 2 - p.l / 2; });
    sucio = true; pide();
  };

  const qy = new THREE.Quaternion(), qx = new THREE.Quaternion();
  const mueve = (p, dt) => {
    p.t += dt; const u = p.vuelta < 0 ? 0 : Math.min(1, p.vuelta += dt / 2.8), vuelta = p.vuelta < 0 ? 0 : (u < .5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2) * Math.PI * 2; if (u >= 1) p.vuelta = -1;
    if (!p.agarra) {
      p.yaw += p.vy * dt; p.pit += p.vp * dt; p.vy *= Math.exp(-dt * 2.1); p.vp *= Math.exp(-dt * 5);
      p.pit = acerca(clamp(p.pit, -1.2, 1.2), 0, .7, dt);                                            // al soltarla se endereza sola, sin prisa
    }
    p.vai = reducido ? 0 : acerca(p.vai, p.agarra ? 0 : 1, 1.2, dt);
    p.mx = acerca(p.mx, p.agarra ? 0 : p.tx, 4, dt); p.my = acerca(p.my, p.agarra ? 0 : p.ty, 4, dt);
    const s = p.vai, w = p.o.w, fase = p.t + p.o.f, cero = Math.sin(p.o.f * w), cero2 = Math.sin(p.o.f * w * 1.7);      // empieza justo donde está la imagen de espera
    pivoteGira(p, p.yaw + vuelta + p.mx * .16 + s * .17 * (Math.sin(fase * w) - cero), p.pit + p.my * .1 + s * .035 * (Math.sin(fase * w * 1.3) - Math.sin(p.o.f * w * 1.3)));
    p.pivote.position.y = s * p.radio * .038 * (Math.sin(fase * w * 1.7) - cero2);
  };
  const pivoteGira = (p, yaw, pit) => p.pivote.quaternion.copy(qx.setFromAxisAngle(X, pit)).multiply(qy.setFromAxisAngle(Y, yaw));
  const pinta = (dt) => {
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.clear();
    for (const p of P) {
      if (!p.ve) continue; mueve(p, dt); camara.position.z = p.d; renderer.setViewport(p.x, H - p.y - p.l, p.l, p.l); renderer.clearDepth(); renderer.render(p.escena, camara);
    }
  };

  /* si el equipo no llega, baja la nitidez antes que la fluidez */
  let suma = 0, cuenta = 0;
  const ritmo = (dt) => { if (dt > .25) return; suma += dt; if (++cuenta < 45) return; const m = suma / cuenta; suma = cuenta = 0; if (m > .024 && pr > .8) { pr = Math.max(.8, pr * .82); medir(); } };
  const bucle = (t) => {
    corre = 0; if (!listo || document.hidden || !P.some((p) => p.ve)) { antes = 0; return; }
    if (reducido) { if (sucio) { sucio = false; pinta(0); } return; }
    corre = requestAnimationFrame(bucle); const dt = antes ? Math.min(.25, (t - antes) / 1000) : .016; antes = t; ritmo(dt); pinta(Math.min(dt, .05));
  };
  const pide = () => { if (!corre && listo) corre = requestAnimationFrame(bucle); };

  /* girar: arrastrando en el hueco de la pieza; en el móvil, de lado (hacia arriba y abajo sigue bajando la página) */
  P.forEach((p) => {
    const h = p.hueco, k = () => Math.PI * 1.15 / p.w, toca = () => { p.vuelta = -1; if (!p.tocada) { p.tocada = true; p.f.classList.add('tocada'); } };
    h.addEventListener('pointerdown', (e) => { if (e.button || !listo) return; toca(); p.agarra = { x: e.clientX, y: e.clientY, t: e.timeStamp }; p.yaw += p.mx * .16; p.mx = 0; p.vy = p.vp = 0; h.setPointerCapture(e.pointerId); h.classList.add('gira'); });
    h.addEventListener('pointermove', (e) => {
      const a = p.agarra; if (!a) { if (e.pointerType === 'mouse' && !reducido) { const r = h.getBoundingClientRect(); p.tx = (e.clientX - r.left) / r.width * 2 - 1; p.ty = (e.clientY - r.top) / r.height * 2 - 1; } return; }
      const dx = (e.clientX - a.x) * k(), dy = (e.clientY - a.y) * k(), dt = Math.max(4, e.timeStamp - a.t) / 1000;
      p.yaw += dx; p.pit = clamp(p.pit + dy, -1.2, 1.2); p.vy = p.vy * .5 + dx / dt * .5; p.vp = p.vp * .5 + dy / dt * .5; a.x = e.clientX; a.y = e.clientY; a.t = e.timeStamp; sucio = true; pide();
    });
    const suelta = (e) => { if (!p.agarra) return; if (reducido || e.timeStamp - p.agarra.t > 90) p.vy = p.vp = 0; p.vy = clamp(p.vy, -14, 14); p.agarra = null; h.classList.remove('gira'); };
    h.addEventListener('pointerup', suelta); h.addEventListener('pointercancel', suelta); h.addEventListener('pointerleave', () => { p.tx = p.ty = 0; });
    h.addEventListener('keydown', (e) => { const s = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (!s || !listo) return; e.preventDefault(); toca(); if (reducido) p.yaw += s * .35; else p.vy = clamp(p.vy + s * 1.3, -6, 6); sucio = true; pide(); });
  });

  new ResizeObserver(medir).observe(cv);
  document.addEventListener('visibilitychange', () => { antes = 0; pide(); });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); listo = false; sec.classList.remove('vivo'); });
  cv.addEventListener('webglcontextrestored', () => { listo = true; sec.classList.add('vivo'); sucio = true; pide(); });
  medir(); for (const p of P) await renderer.compileAsync(p.escena, camara);
  listo = true; P.forEach((p) => { p.ve = true; }); pinta(0);
  sec.classList.add('vivo'); P.forEach((p) => { p.hueco.tabIndex = 0; });
  const io = new IntersectionObserver((es) => { es.forEach((e) => { P.find((p) => p.hueco === e.target).ve = e.isIntersecting; }); antes = 0; sucio = true; pide(); }, { rootMargin: '30% 0px' }); P.forEach((p) => io.observe(p.hueco));
  /* la primera vez que se ve bien, da una vuelta entera: así se entiende que se puede girar */
  if (!reducido) { const v = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; v.unobserve(e.target); const i = P.findIndex((p) => p.hueco === e.target); setTimeout(() => { if (!P[i].tocada) P[i].vuelta = 0; }, 700 + (matchMedia('(min-width:900px)').matches ? i * 260 : 0)); }), { threshold: .6 }); P.forEach((p) => v.observe(p.hueco)); }
  pide();
  /* para las pruebas y las imágenes de espera (fichas.py): «pon» para el movimiento y dibuja una pieza sola en la pose pedida */
  sec.piezas = {
    estado: () => P.map((p) => ({ m: p.f.dataset.m, yaw: p.yaw, pit: p.pit, ve: p.ve, l: p.l, vuelta: p.vuelta })), pr: () => pr, tri: () => renderer.info.render.triangles,
    pon: (i, yaw = 0, pit = 0) => { cancelAnimationFrame(corre); corre = 1; const p = P[i]; pivoteGira(p, yaw, pit); p.pivote.position.y = 0; renderer.setViewport(0, 0, W, H); renderer.clear(); camara.position.z = p.d; renderer.setViewport(p.x, H - p.y - p.l, p.l, p.l); renderer.render(p.escena, camara); return [p.x * pr, p.y * pr, p.l * pr]; },
  };
}
