// ZIP sin compresión (las fotos ya vienen comprimidas), calculado de antemano.
// Como se sabe dónde cae cada byte, el ZIP se sube por trozos y luego cada foto
// suelta se lee directamente de dentro del ZIP: se guarda una sola copia.

const T = Array.from({ length: 8 }, () => new Uint32Array(256));
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  T[0][n] = c >>> 0;
}
for (let n = 0; n < 256; n++) for (let k = 1; k < 8; k++) T[k][n] = (T[k - 1][n] >>> 8) ^ T[0][T[k - 1][n] & 255];

/** CRC-32 encadenable. `bytes` tiene que empezar en una posición múltiplo de 4. */
export function crc32(bytes, previo = 0) {
  const [A, B, C, D, E, F, G, H] = T;
  let crc = ~previo, k = 0;
  const pal = new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.length >> 2);
  const fin = (bytes.length >> 3) << 1;
  for (; k < fin; k += 2) {
    const a = pal[k] ^ crc, b = pal[k + 1];
    crc = H[a & 255] ^ G[(a >>> 8) & 255] ^ F[(a >>> 16) & 255] ^ E[a >>> 24] ^ D[b & 255] ^ C[(b >>> 8) & 255] ^ B[(b >>> 16) & 255] ^ A[b >>> 24];
  }
  for (let i = k * 4; i < bytes.length; i++) crc = A[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  return ~crc >>> 0;
}

const MAX32 = 0xffffffff;
export const MAX_ARCHIVO = MAX32 - 1;

function fechaDos(ms) {
  const d = new Date(ms || Date.now());
  const a = Math.min(Math.max(d.getFullYear(), 1980), 2107);
  return [(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), ((a - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()];
}

/** Quita lo que Windows no admite y evita nombres repetidos. */
export function nombresUnicos(nombres) {
  const vistos = new Set();
  return nombres.map((n) => {
    const limpio = (n || "archivo").normalize("NFC").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").replace(/^\.+/, "").slice(-180) || "archivo";
    const p = limpio.lastIndexOf(".");
    const base = p > 0 ? limpio.slice(0, p) : limpio, ext = p > 0 ? limpio.slice(p) : "";
    let final = limpio;
    for (let i = 2; vistos.has(final.toLowerCase()); i++) final = `${base} (${i})${ext}`;
    vistos.add(final.toLowerCase());
    return final;
  });
}

/** Coloca cada archivo dentro del ZIP. `archivos`: [{nombre, tam, fecha}] */
export function planear(archivos) {
  const cod = new TextEncoder();
  let pos = 0;
  const entradas = archivos.map((a) => {
    const nombre = cod.encode(a.nombre);
    const e = { nombre, tam: a.tam, fecha: fechaDos(a.fecha), cabecera: pos, datos: pos + 30 + nombre.length };
    pos = e.datos + a.tam;
    return e;
  });
  const indice = pos;
  const tamIndice = entradas.reduce((s, e) => s + 46 + e.nombre.length + (e.cabecera >= MAX32 ? 12 : 0), 0);
  const z64 = indice >= MAX32 || tamIndice >= MAX32 || entradas.length >= 0xffff;
  return { entradas, indice, tamIndice, z64, total: indice + tamIndice + (z64 ? 76 : 0) + 22 };
}

export function cabeceraLocal(e, crc) {
  const b = new Uint8Array(30 + e.nombre.length), v = new DataView(b.buffer);
  v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true);
  v.setUint16(10, e.fecha[0], true); v.setUint16(12, e.fecha[1], true);
  v.setUint32(14, crc, true); v.setUint32(18, e.tam, true); v.setUint32(22, e.tam, true);
  v.setUint16(26, e.nombre.length, true);
  b.set(e.nombre, 30);
  return b;
}

export function indiceFinal(plan, crcs) {
  const b = new Uint8Array(plan.total - plan.indice), v = new DataView(b.buffer);
  let p = 0;
  plan.entradas.forEach((e, i) => {
    const grande = e.cabecera >= MAX32;
    v.setUint32(p, 0x02014b50, true); v.setUint16(p + 4, grande ? 45 : 20, true); v.setUint16(p + 6, grande ? 45 : 20, true);
    v.setUint16(p + 8, 0x0800, true);
    v.setUint16(p + 12, e.fecha[0], true); v.setUint16(p + 14, e.fecha[1], true);
    v.setUint32(p + 16, crcs[i], true); v.setUint32(p + 20, e.tam, true); v.setUint32(p + 24, e.tam, true);
    v.setUint16(p + 28, e.nombre.length, true); v.setUint16(p + 30, grande ? 12 : 0, true);
    v.setUint32(p + 42, grande ? MAX32 : e.cabecera, true);
    b.set(e.nombre, p + 46);
    p += 46 + e.nombre.length;
    if (grande) { v.setUint16(p, 1, true); v.setUint16(p + 2, 8, true); v.setBigUint64(p + 4, BigInt(e.cabecera), true); p += 12; }
  });
  const n = plan.entradas.length;
  if (plan.z64) {
    v.setUint32(p, 0x06064b50, true); v.setBigUint64(p + 4, 44n, true); v.setUint16(p + 12, 45, true); v.setUint16(p + 14, 45, true);
    v.setBigUint64(p + 24, BigInt(n), true); v.setBigUint64(p + 32, BigInt(n), true);
    v.setBigUint64(p + 40, BigInt(plan.tamIndice), true); v.setBigUint64(p + 48, BigInt(plan.indice), true);
    v.setUint32(p + 56, 0x07064b50, true); v.setBigUint64(p + 64, BigInt(plan.indice + plan.tamIndice), true); v.setUint32(p + 72, 1, true);
    p += 76;
  }
  const n16 = Math.min(n, 0xffff);
  v.setUint32(p, 0x06054b50, true); v.setUint16(p + 8, n16, true); v.setUint16(p + 10, n16, true);
  v.setUint32(p + 12, Math.min(plan.tamIndice, MAX32), true); v.setUint32(p + 16, Math.min(plan.indice, MAX32), true);
  return b;
}

/** El trozo [desde, hasta) del ZIP. Espera al CRC de los archivos que toca. */
export async function trozo(plan, desde, hasta, blobs, crc) {
  const piezas = [];
  const meter = (pieza, ini) => {
    const tam = pieza.size ?? pieza.length, a = Math.max(desde - ini, 0), z = Math.min(hasta - ini, tam);
    if (a < z) piezas.push(pieza.slice(a, z));
  };
  for (let i = 0; i < plan.entradas.length; i++) {
    const e = plan.entradas[i];
    if (e.datos + e.tam <= desde) continue;
    if (e.cabecera >= hasta) break;
    if (e.datos > desde) meter(cabeceraLocal(e, await crc(i)), e.cabecera);
    meter(blobs[i], e.datos);
  }
  if (hasta > plan.indice) meter(indiceFinal(plan, await Promise.all(plan.entradas.map((_, i) => crc(i)))), plan.indice);
  return new Blob(piezas);
}
