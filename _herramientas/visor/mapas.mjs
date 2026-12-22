// Crea assets/mapas.json: Asturias con sus concejos (IGN, vía es-atlas) y las calles de cada sitio (OpenStreetMap, ya simplificadas en calles.json).
// Uso: npm i es-atlas topojson-client topojson-simplify && node mapas.mjs carpeta_node_modules salida.json
import fs from 'fs';import path from 'path';import { createRequire } from 'module';
const [, , nm, sal] = process.argv, req = createRequire(path.resolve(nm, 'x.js')), T = req('topojson-client'), S = req('topojson-simplify');
const dir = path.dirname(new URL(import.meta.url).pathname);
const SITIOS = { // [lat, lon, concejo]
  candin: [43.32639, -5.64385, 'Langreo'], nautico: [43.54254, -5.66033, 'Gijón/Xixón'], lennon: [43.40191, -5.80887, 'Siero'], cislan: [43.30650, -5.68919, 'Langreo'] };
const t = JSON.parse(fs.readFileSync(path.join(nm, 'es-atlas/es/municipalities.json')));
const m = { type: 'Topology', arcs: t.arcs, transform: t.transform, objects: { a: { type: 'GeometryCollection', geometries: t.objects.municipalities.geometries.filter((g) => String(g.id).startsWith('33')) } } };
let q = S.presimplify(m); q = S.simplify(q, 6e-5);
const k = Math.cos(43.3 * Math.PI / 180), W = 276, lon0 = -7.19, lon1 = -4.50, e = W / ((lon1 - lon0) * k), X = (o) => 12 + (o - lon0) * k * e, Y = (a) => 100 - (a - 43.285) * e;
const linea = (c, z) => { let s = '', px, py; c.forEach(([o, a], i) => { const x = Math.round(X(o) * 10), y = Math.round(Y(a) * 10); if (!i) s += `M${x / 10} ${y / 10}l`; else if (x !== px || y !== py) s += `${(x - px) / 10} ${(y - py) / 10} `; px = x; py = y; }); if (s.endsWith('l')) return ''; return s.trim().replace(/ -/g, '-').replace(/\b0\./g, '.') + (z ? 'z' : ''); };
const ml = (g) => g.coordinates.map((c) => linea(c)).join('');
const o = q.objects.a, sal2 = { borde: ml(T.mesh(q, o, (a, b) => a === b)), dentro: ml(T.mesh(q, o, (a, b) => a !== b)), concejos: {}, sitios: {} };
const calles = JSON.parse(fs.readFileSync(path.join(dir, 'calles.json')));
for (const [s, [a, l, c]] of Object.entries(SITIOS)) {
  const g = o.geometries.find((g) => g.properties.name === c || g.properties.name.split('/').includes(c.split('/')[0]));
  if (!g) throw new Error('No encuentro el concejo ' + c);
  const f = T.feature(q, g).geometry, ps = f.type === 'Polygon' ? [f.coordinates] : f.coordinates;
  sal2.concejos[c] = ps.map((p) => p.map((r) => linea(r, true)).join('')).join('');
  sal2.sitios[s] = { p: [+X(l).toFixed(1), +Y(a).toFixed(1)], g: [a, l], c, k: calles[s], ...(s === 'nautico' ? { mar: [140, -100] } : {}) };
}
fs.writeFileSync(sal, JSON.stringify(sal2)); console.log(fs.statSync(sal).size, 'bytes', Object.keys(sal2.concejos));
