/* Apartado 3D de «Mi equipo». Fuente: se empaqueta con esbuild en assets/equipo-3d.js con construir.sh.
   Usa los clips del modelo (INTRO, IDLE, ATTACH_*) a través de camera-experience.js: aquí no se rehace ninguna animación,
   solo se decide en qué momento de cada clip está el objetivo según el scroll o el botón pulsado. */
import * as THREE from 'three';
import { CameraExperience } from './camera-experience.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = (t) => t * t * (3 - 2 * t);
const tramo = (p, a, b) => suave(clamp((p - a) / (b - a)));
const acerca = (de, a, k, dt) => de + (a - de) * (1 - Math.exp(-k * dt));
const RAD = Math.PI / 180, APILADO = '(max-aspect-ratio: 5/4)'; // texto debajo del modelo (igual que en el CSS)
const FOV = 16, ALTO = 2 * Math.tan(FOV / 2 * RAD);

/* ---- guion ---- p = avance del scroll dentro del apartado (0..1) */
const PARADAS = [.085, .56, .955];                       // dónde lleva cada botón: cámara, 18-135, 70-200
const MONTAJE = { '18_135': [.335, .47, .635, .725], '70_200': [.675, .84, 9, 9] }; // entra, montado, empieza a salir, fuera
const VUELO = .3;                                        // parte de m en la que el objetivo llega volando; el resto es el clip
/* mira (x,y,z), giro, altura (grados), distancia, desplazamiento en pantalla (fracción de ancho y alto) */
const K = ['x', 'y', 'z', 'az', 'el', 'd', 'ox', 'oy'];
const ANCHO = [
  [0,    .000, .001, .000,   4,  7,  .62,  .00,  .015],
  [.05,  .000, .001, .000,   9,  7,  .58, -.15,  .010],
  [.125, .000, .001, .000,  15,  6,  .56, -.17,  .010],
  [.20,  .016, .000, .000,  34,  2,  .245, .19,  .000],
  [.275, .016, .000, .000,  26,  4,  .235, .20,  .000],
  [.36,  .060, .000, .045,   2, 11,  .86,  .06,  .000],
  [.47,  .058, .000, .045,  -2, 11,  .74,  .20,  .000],
  [.61,  .058, .000, .045, -26,  8,  .74,  .215, .000],
  [.72,  .055, .010, .050,  12, 15, 1.05,  .02,  .000],
  [.84,  .072, .000, .080,  62, 11,  .92, -.16,  .010],
  [1,    .072, .000, .080,  74,  7,  .90, -.17,  .010],
];
const ALTO_K = [
  [0,    .000, .001, .000,   6,  8, 1.32,  .00,  .125],
  [.125, .000, .001, .000,  16,  6, 1.22,  .00,  .150],
  [.20,  .017, .000, .000,  35,  2,  .52,  .00,  .120],
  [.275, .017, .000, .000,  28,  4,  .49,  .00,  .120],
  [.36,  .046, .000, .045,   6, 12, 1.75,  .00,  .150],
  [.47,  .032, .000, .040,   4, 11, 1.46,  .00,  .175],
  [.61,  .030, .000, .040, -20,  9, 1.52,  .00,  .175],
  [.72,  .050, .010, .050,  14, 15, 2.05,  .00,  .130],
  [.84,  .060, -.004, .055, 58, 12, 1.70,  .00,  .175],
  [1,    .062, -.004, .052, 68,  9, 1.72,  .00,  .175],
];
/* luces por escena: cámara, sensor, 18-135, cambio, 70-200. [luz principal, contra izq., contra der., entorno, giro del entorno] */
const LUZ_P = [.1, .22, .53, .74, .92];
const LUCES = [
  { k: '#ffffff', ki: 1.5, a: '#8fa8ff', ai: 2.2, b: '#ffffff', bi: 1.6, e: 1.0, r: 0 },
  { k: '#dfe6ff', ki: .5,  a: '#33ffc0', ai: 3.2, b: '#8a5bff', bi: 4.2, e: .7,  r: .9 },
  { k: '#ffe6c8', ki: 2.4, a: '#ffb066', ai: 4, b: '#ff8a4a', bi: 2.8, e: 1.2, r: 1.9 },
  { k: '#ffffff', ki: 1.2, a: '#ffffff', ai: 2.6, b: '#cfe0ff', bi: 2.4, e: 1.0, r: 2.8 },
  { k: '#ffffff', ki: 1.0, a: '#d2ff02', ai: 2.6, b: '#d2ff02', bi: 1.5, e: .85, r: 3.7 },
];

/* recorre los puntos del guion con una curva sin tirones (Hermite monótona) */
function curva(T, p, o) {
  const n = T.length; let i = 0; p = clamp(p);
  while (i < n - 2 && p > T[i + 1][0]) i++;
  const a = T[i], b = T[i + 1], h = b[0] - a[0], t = (p - a[0]) / h;
  const m = (j, c) => {
    if (j <= 0 || j >= n - 1) return 0;
    const s0 = (T[j][c] - T[j - 1][c]) / (T[j][0] - T[j - 1][0]), s1 = (T[j + 1][c] - T[j][c]) / (T[j + 1][0] - T[j][0]);
    return s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1);
  };
  for (let c = 1; c <= K.length; c++) {
    const t2 = t * t, t3 = t2 * t;
    o[K[c - 1]] = (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * h * m(i, c) + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * h * m(i + 1, c);
  }
  return o;
}

/* plató: paneles de luz que se reflejan en el cuerpo negro y en el cristal */
function plato(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(.012, .013, .016);
  const panel = (x, y, z, w, h, i, c = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(0, 5, .5, 5, 2.6, 7);          // techo
  panel(-5, 1.2, 1.5, .9, 5, 11);      // tira izquierda
  panel(5, 1.4, .5, 1.1, 5, 8);        // tira derecha
  panel(-2.2, 1.6, 5, 1.5, 2.2, 3.2);  // ventana frontal
  panel(2.6, .4, 5, .35, 3.4, 5);      // tira frontal
  panel(1.5, 1.8, -5, 5, .7, 6);       // contra
  panel(0, -5, 0, 7, 7, .16, '#aab4cc');
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .012).texture;
  g.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return t;
}

/* el cristal del modelo es una textura plana y clara: encima va una lente curva de verdad, con su reflejo */
function cristal(raiz, radio, z, flecha, tapa, aro) {
  const R = (radio * radio + flecha * flecha) / (2 * flecha);
  const g = new THREE.SphereGeometry(R, 56, 14, 0, Math.PI * 2, 0, Math.asin(radio / R)); g.rotateX(Math.PI / 2); g.translate(0, 0, z - R);
  const m = new THREE.MeshPhysicalMaterial({
    color: '#05060a', roughness: .04, metalness: 0, transparent: true, opacity: tapa, envMapIntensity: 1.5,
    clearcoat: 1, clearcoatRoughness: .02, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [260, 420], specularIntensity: 1, depthWrite: false,
  });
  const c = new THREE.Mesh(g, m); c.renderOrder = 2; raiz.add(c);
  /* aro negro mate sobre las letras ilegibles del borde frontal (perfil en mm: radio, z) */
  const h = new THREE.LatheGeometry(aro.map(([a, b]) => new THREE.Vector2(a / 1000, b / 1000)), 96); h.rotateX(Math.PI / 2);
  raiz.add(new THREE.Mesh(h, new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: .42, metalness: .1, side: THREE.DoubleSide })));
}

export async function iniciar(sec, { glb, reducido = false, tactil = false } = {}) {
  const st = sec.querySelector('.e3__st'), cv = sec.querySelector('canvas'), arts = [...sec.querySelectorAll('.eqc')];
  const botones = [...sec.querySelectorAll('.e3__nav button')], letras = [...sec.querySelectorAll('.e3__big span')], fondos = [...sec.querySelectorAll('.e3__bg i')];
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  const scene = new THREE.Scene(); scene.environment = plato(renderer);
  const camara = new THREE.PerspectiveCamera(FOV, 1, .02, 12);
  const luz = [0, 1, 2].map(() => { const l = new THREE.DirectionalLight(0xffffff, 1); scene.add(l, l.target); return l; });

  const carga = CameraExperience.load(glb), obj = {}; let xp, raizC;

  /* al encenderse, la cámara gira hasta quedarse de tres cuartos (2,8 s) y después se mece muy despacio */
  let giro = new THREE.Quaternion(), giroE = new THREE.Vector3(), giroT = 0;
  const gira = (dt) => {
    giroT += dt; const u = clamp(giroT / 2.8), k = 1 - Math.pow(1 - u, 4), s = tramo(giroT, 1.1, 6), w = giroT - 1.1, cerca = 1 - .55 * tramo(avance, .1, .2) * (1 - tramo(avance, .275, .36));
    giroE.set(0, .6632 - (1 - k) * .44 + .075 * s * cerca * Math.sin(w * .62), 0); giro.setFromAxisAngle(ejeY, giroE.y); raizC.quaternion.copy(giro); raizC.rotateX(.016 * s * cerca * Math.sin(w * .41));
  }, ejeY = new THREE.Vector3(0, 1, 0);

  let W = 1, H = 1, avance = 0, entrada = 1, escena = -1, pr = 1, visible = false, corre = 0, antes = 0, listo = false, manual = 0, sucio = true;
  const prMax = Math.min(devicePixelRatio || 1, tactil ? 1.6 : 2);
  const v = {}, vf = {}, l = {}, raton = { x: 0, y: 0, tx: 0, ty: 0 };
  const cA = new THREE.Color(), cB = new THREE.Color(), dcha = new THREE.Vector3(), arriba = new THREE.Vector3(), des = new THREE.Vector3(), mira = new THREE.Vector3();
  let brillo = 1;

  /* imagen de espera: la misma cámara, ya dibujada, colocada donde va a salir el 3D. D0 = distancia a la que se hizo (cartel.py) */
  const po = sec.querySelector('.e3__po');
  const cartel = () => {
    if (!po || listo) return; vista(); const alto = matchMedia(APILADO).matches, px = H * (alto ? 1.45 : .8) / vf.d;
    po.firstElementChild.style.cssText = `width:${px.toFixed(1)}px;height:${px.toFixed(1)}px;transform:translate(${((.5 + vf.ox) * W - px / 2).toFixed(1)}px,${((.5 - vf.oy) * H - px / 2).toFixed(1)}px)`;
    po.classList.toggle('on', !reducido && avance < .12);
  };

  const medir = () => { W = st.clientWidth; H = st.clientHeight; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); camara.aspect = W / H; sucio = true; leer(); pide(); };
  const leer = () => {
    const vh = innerHeight, r = sec.getBoundingClientRect();
    entrada = reducido ? 0 : clamp(r.top / vh);
    avance = reducido ? PARADAS[manual] : clamp(-r.top / Math.max(1, r.height - H));
    /* la ventana se abre hasta ocupar la pantalla y se vuelve a cerrar al final */
    const c = reducido ? 1 : Math.max(tramo(r.top / vh, 0, .42), tramo(avance, .965, 1));
    st.style.setProperty('--ent', entrada.toFixed(4));
    const p = avance, f = [];
    const s = p < .30 ? 0 : p < .655 ? 1 : 2;
    if (s !== escena) { escena = s; botones.forEach((b, i) => b.setAttribute('aria-pressed', i === s)); sec.style.setProperty('--s', s); }
    const on = (el, si) => el.classList.toggle('on', si);
    if (reducido) { arts.forEach((a, i) => { on(a, i === s); a.classList.toggle('datos', i === s); a.inert = i !== s; }); letras.forEach((e, i) => on(e, i === s)); }
    else {
      on(arts[0], p > .035 && p < .145); arts[0].classList.toggle('datos', p > .185 && p < .295);
      on(arts[1], p > .455 && p < .64); arts[1].classList.toggle('datos', p > .485 && p < .64);
      on(arts[2], p > .825); arts[2].classList.toggle('datos', p > .855);
      on(letras[0], p < .15); on(letras[1], p > .33 && p < .635); on(letras[2], p > .67);
      letras[0].style.setProperty('--b', (1 - tramo(p, .015, .07) * .9).toFixed(3));
      letras[1].style.setProperty('--b', (1 - tramo(p, .43, .5) * .9).toFixed(3));
      letras[2].style.setProperty('--b', (1 - tramo(p, .79, .86) * .86).toFixed(3));
    }
    LUZ_P.forEach((q, i) => { const a = LUZ_P[i - 1] ?? -1, b = LUZ_P[i + 1] ?? 2; f[i] = p < q ? (i ? tramo(p, a, q) : 1) : (i < 4 ? 1 - tramo(p, q, b) : 1); });
    fondos.forEach((e, i) => { e.style.opacity = f[i].toFixed(3); e.style.visibility = f[i] < .003 ? 'hidden' : ''; });
    l.f = f; cartel();
  };

  const vista = () => {
    const alto = matchMedia(APILADO).matches; curva(alto ? ALTO_K : ANCHO, avance, vf);
    if (!alto) { vf.d *= Math.max(1, 1.5 / (W / H)); vf.ox *= clamp((W / H - .6) / .7, .6, 1.12); }
    else {
      const a = W / H, f = clamp(.5 / a, .5, 1.25), g = Math.max(f, .74);   // g: el plano del sensor no se acerca tanto
      vf.d *= g + (f - g) * clamp((vf.d - .6) / .6); vf.oy += clamp((a - .47) * .6, 0, .06) * (1 - clamp((a - .75) / .2));
    }
    /* antes de fijarse, la cámara se centra en el trozo de ventana que se ve */
    const e = entrada; vf.oy = vf.oy * (1 - e) + e * (alto ? .5 - .13 * clamp((W / H - .55) / .4) : .34); vf.d *= 1 + e * (alto ? .12 + .6 * clamp((W / H - .6) / .4) : .85);
  };

  const pintar = (dt) => {
    vista();
    const corte = reducido || v.d === undefined;
    for (const k of K) v[k] = corte ? vf[k] : acerca(v[k], vf[k], k === 'oy' && entrada > 0 ? 30 : 5.5, dt);
    raton.x = acerca(raton.x, raton.tx, 4, dt); raton.y = acerca(raton.y, raton.ty, 4, dt);
    const az = (v.az + raton.x * 6) * RAD, el = (v.el - raton.y * 4) * RAD;
    mira.set(v.x, v.y, v.z);
    camara.position.set(mira.x + v.d * Math.sin(az) * Math.cos(el), mira.y + v.d * Math.sin(el), mira.z + v.d * Math.cos(az) * Math.cos(el));
    camara.lookAt(mira); camara.setViewOffset(W, H, -v.ox * W, v.oy * H, W, H); camara.updateMatrixWorld();

    /* objetivos: persiguen lo que pide el scroll a la velocidad natural del clip; nunca hay dos cerca de la montura */
    const A = obj['18_135'], B = obj['70_200'];
    for (const k in obj) {
      const o = obj[k], [a, b, c, d] = MONTAJE[k], p = avance;
      let q = p < b ? clamp((p - a) / (b - a)) : p < c ? 1 : 1 - clamp((p - c) / (d - c));
      const otro = o === A ? B : A;
      if (otro.m > VUELO * .75 && (o === B || otro.m > o.m)) q = Math.min(q, VUELO * .75);
      const paso = dt / 1.5;
      o.m = reducido ? q : clamp(acerca(o.m, q, 9, dt), o.m - paso, o.m + paso);
      if (Math.abs(o.m - q) < .0004) o.m = q;
      o.clip.time = clamp((o.m - VUELO) / (1 - VUELO)) * o.dur * .99999;
      o.raiz.visible = o.m > .002;
    }
    xp.mixer.update(reducido ? 0 : dt); gira(reducido ? 0 : dt);
    xp.scene.updateMatrixWorld(true);
    const hh = ALTO * v.d / 2, hw = hh * W / H; dcha.setFromMatrixColumn(camara.matrixWorld, 0); arriba.setFromMatrixColumn(camara.matrixWorld, 1);
    for (const k in obj) {
      const o = obj[k], u = 1 - clamp(o.m / VUELO), e = u * u; if (!o.raiz.visible) continue;
      if (o === A) des.copy(dcha).multiplyScalar((hw * 1.5 + .12) * e).addScaledVector(arriba, -hh * .7 * e);
      else des.copy(arriba).multiplyScalar((hh * 1.5 + .16) * e).addScaledVector(dcha, hw * .8 * e);
      o.raiz.getWorldQuaternion(o.q).invert(); o.vuelo.position.copy(des.applyQuaternion(o.q)); o.vuelo.rotation.set(-e * .9, e * .7, e * 1.6);
    }

    /* luces: mezcla de las escenas, atadas a la vista para que el contorno no se pierda al girar */
    const mez = (c, i) => { cA.setRGB(0, 0, 0); let I = 0; LUCES.forEach((L, j) => { const w = l.f[j]; cA.add(cB.set(L[c]).multiplyScalar(w)); I += L[i] * w; }); return I; };
    const T = l.f.reduce((a, b) => a + b, 0) || 1, num = (c) => LUCES.reduce((a, L, j) => a + L[c] * l.f[j], 0) / T;
    [['k', 'ki', -.5 + raton.x * .5, .75, .7], ['a', 'ai', -1, .35, -.75], ['b', 'bi', 1, .5, -.6]].forEach(([c, i, x, y, z], n) => {
      const I = mez(c, i) / T; l['i' + n] = corte ? I : acerca(l['i' + n], I, 4, dt); cA.multiplyScalar(1 / T);
      if (corte) luz[n].color.copy(cA); else luz[n].color.lerp(cA, 1 - Math.exp(-4 * dt));
      luz[n].intensity = l['i' + n] * brillo; des.set(x, y, z).applyQuaternion(camara.quaternion); luz[n].position.copy(mira).add(des); luz[n].target.position.copy(mira); luz[n].target.updateMatrixWorld();
    });
    l.e = corte ? num('e') : acerca(l.e, num('e'), 4, dt); l.r = corte ? num('r') : acerca(l.r, num('r'), 3, dt);
    scene.environmentIntensity = l.e * brillo; scene.environmentRotation.set(0, az + l.r * .55 + raton.x * .25, 0);
    brillo = reducido ? 1 : acerca(brillo, 1, 3.2, dt);
    renderer.render(scene, camara);
  };

  /* resolución que se adapta: si el equipo no llega, baja la nitidez antes que la fluidez */
  let suma = 0, cuenta = 0;
  const medirRitmo = (dt) => {
    if (dt > .25) return; suma += dt; if (++cuenta < 45) return;
    const m = suma / cuenta; suma = cuenta = 0;
    if (m > .024 && pr > .8) { pr = Math.max(.8, pr * .82); medir(); }
  };
  const bucle = (t) => {
    corre = 0; if (!visible || document.hidden) { antes = 0; return; }
    if (reducido) { if (sucio) { pintar(0); sucio = false; } return; }
    corre = requestAnimationFrame(bucle);
    const dt = antes ? Math.min(.25, (t - antes) / 1000) : .016; antes = t;
    medirRitmo(dt);
    pintar(Math.min(dt, .05));
  };
  const pide = () => { if (!corre && visible && listo) corre = requestAnimationFrame(bucle); };

  let tic = false;
  addEventListener('scroll', () => { if (tic) return; tic = true; requestAnimationFrame(() => { tic = false; leer(); }); }, { passive: true });
  new ResizeObserver(medir).observe(st);
  document.addEventListener('visibilitychange', () => { antes = 0; pide(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; antes = 0; pide(); }).observe(st);
  if (!tactil && !reducido) {
    addEventListener('pointermove', (e) => { raton.tx = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); raton.ty = clamp(e.clientY / innerHeight * 2 - 1, -1, 1); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { raton.tx = raton.ty = 0; });
  }

  /* botones: llevan el scroll a la escena; la vista viaja en directo y el objetivo se desmonta y se monta con su clip */
  botones.forEach((b, i) => b.addEventListener('click', () => {
    if (reducido) { manual = i; sucio = true; leer(); pide(); return; }
    const r = sec.getBoundingClientRect(), y = scrollY + r.top + PARADAS[i] * (r.height - H);
    scrollTo({ top: y, behavior: r.top > 4 || r.bottom < H - 4 ? 'smooth' : 'instant' }); leer();
  }));

  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); listo = false; cancelAnimationFrame(corre); corre = 0; });
  cv.addEventListener('webglcontextrestored', () => { listo = true; pide(); });

  pr = prMax; medir();

  xp = await carga;
  xp.instant = reducido; scene.add(xp.scene);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  xp.scene.traverse((o) => { if (!o.isMesh) return; const m = o.material; if (!m.map) return; m.side = THREE.FrontSide; [m.map, m.normalMap, m.roughnessMap].forEach((t) => t && (t.anisotropy = aniso)); });
  cristal(xp.lensRoots['18_135'], .0186, .0826, .0021, .93, [[18.9, 81.2], [19.5, 83.6], [20.4, 84.4], [21, 84.9], [25.2, 85], [25.6, 84.5], [26.4, 84.6]]);
  cristal(xp.lensRoots['70_200'], .0256, .1968, .0016, .62, [[25.9, 196.2], [26.6, 197.2], [27.5, 197.5], [31.8, 197.5]]);

  /* cada objetivo: m = 0 fuera de plano · VUELO = donde empieza su clip ATTACH · 1 = montado */
  for (const k of Object.keys(MONTAJE)) {
    const raiz = xp.lensRoots[k], vuelo = new THREE.Group(); vuelo.add(...raiz.children); raiz.add(vuelo);
    const clip = xp.actions[`ATTACH_${k}`]; clip.reset().play(); clip.paused = true;
    obj[k] = { raiz, vuelo, clip, dur: clip.getClip().duration, m: 0, q: new THREE.Quaternion() };
  }
  raizC = xp.scene.getObjectByName('CAMERA_ROOT');

  Object.values(obj).forEach((o) => { o.raiz.visible = true; });
  await renderer.compileAsync(scene, camara);
  Object.values(obj).forEach((o) => { o.raiz.visible = false; });

  /* arranque: gira la primera vez que se ve; si el visitante ya ha bajado más allá, directamente en reposo */
  const empezar = () => {
    if (listo) return; listo = true; sec.classList.add('vivo'); giroT = reducido || avance > .12 ? 2.8 : -.4;   // espera un poco a que la imagen se funda con el 3D
    pide();
  };
  if (reducido) empezar();
  else { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); empezar(); } }, { rootMargin: '0px 0px -12% 0px' }); io.observe(st); }

  /* para las pruebas: avanzar el reloj a mano */
  sec.e3 = { vista: () => ({ ...v, W, H }), gira: (t) => { giroT = t; }, paso: (s, n = 1) => { cancelAnimationFrame(corre); corre = 1; leer(); for (let i = 0; i < n; i++) { if (i < n - 1) { const r = renderer.render; renderer.render = () => {}; pintar(s); renderer.render = r; } else pintar(s); } return { avance, entrada, m: [obj['18_135'].m, obj['70_200'].m], pr, tri: renderer.info.render.triangles }; } };
}
