// ramonvisions · entregas
// Worker de Cloudflare con un almacén R2 (FOTOS). Guarda por cada entrega:
//   m/<id>.json   ficha (título, caducidad, fotos y su posición dentro del ZIP)
//   d/<id>/zip    todas las fotos en un ZIP; las sueltas se leen de dentro
//   d/<id>/t|p/<n> miniatura y vista previa
//   s/<id>        cuántas veces se ha abierto y descargado
//   a/<ip>        intentos fallidos de contraseña
import { paginaAcceso, paginaPanel, paginaEntrega, paginaCaducada, paginaFalta } from "./paginas.js";

const DIA = 86400e3, HORA = 3600e3;
const DIAS = [3, 7, 14, 30];
const MAX_TROZO = 64 * 1024 * 1024;
const SESION = 30 * DIA;
const INTENTOS = 8, CASTIGO = 15 * 60e3;

const CABECERAS = {
  "Content-Security-Policy": "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; worker-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "same-origin",
};
const html = (cuerpo, status = 200, extra = {}) =>
  new Response(cuerpo, { status, headers: { ...CABECERAS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...extra } });
const json = (dato, status = 200, extra = {}) =>
  new Response(JSON.stringify(dato), { status, headers: { ...CABECERAS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra } });
class Fallo extends Error { constructor(status, msg) { super(msg); this.status = status; } }

export default {
  async fetch(req, env, ctx) {
    try {
      return await atender(req, env, ctx);
    } catch (e) {
      if (e instanceof Fallo) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: "Algo ha fallado en el servidor. Prueba otra vez." }, 500);
    }
  },
  async scheduled(_evento, env) { await limpiar(env); },
};

async function atender(req, env, ctx) {
  const url = new URL(req.url), ruta = url.pathname, met = req.method;
  if (ruta.startsWith("/e/")) return publico(req, env, ctx, url);

  if (!env.ADMIN_PASSWORD) return html(paginaFalta(), 503);
  if (ruta === "/" && (met === "GET" || met === "HEAD")) return html((await conSesion(req, env)) ? paginaPanel() : paginaAcceso(url.searchParams.has("dentro") ? "La contraseña es correcta, pero el navegador no ha guardado la sesión. Permite las cookies de esta página y vuelve a entrar." : ""));

  if (ruta === "/api/entrar" && met === "GET") return new Response(null, { status: 303, headers: { Location: "/" } });
  if (ruta.startsWith("/api/")) {
    if (met !== "GET" && req.headers.get("Origin") !== url.origin) throw new Fallo(403, "Petición de otro sitio.");
    if (ruta === "/api/entrar" && met === "POST") return entrar(req, env);
    if (!(await conSesion(req, env))) throw new Fallo(401, "La sesión ha caducado. Vuelve a entrar.");
    if (ruta === "/api/salir" && met === "POST") return json({ ok: true }, 200, { "Set-Cookie": "sesion=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax" });
    return panel(req, env, ruta.slice(5).split("/"), url);
  }
  return html(paginaCaducada(), 404);
}

/* ---------- acceso ---------- */

const bytes = (t) => new TextEncoder().encode(t);
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function firma(env, texto) {
  const k = await crypto.subtle.importKey("raw", bytes("entregas|" + env.ADMIN_PASSWORD), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, bytes(texto)));
}
// Compara las firmas, no los textos: así no se filtra nada por el tiempo que tarda.
async function iguales(env, a, b) {
  const [x, y] = await Promise.all([firma(env, "=" + a), firma(env, "=" + b)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}
async function conSesion(req, env) {
  const m = /(?:^|;\s*)sesion=(\d+)\.([0-9a-f]{64})/.exec(req.headers.get("Cookie") || "");
  return !!m && +m[1] > Date.now() && iguales(env, m[2], await firma(env, m[1]));
}
async function entrar(req, env) {
  const clave = "a/" + (await firma(env, "ip" + (req.headers.get("CF-Connecting-IP") || "local"))).slice(0, 32);
  const previo = await env.FOTOS.head(clave);
  const n = previo && Date.now() - previo.uploaded.getTime() < CASTIGO ? +(previo.customMetadata?.n || 0) : 0;
  if (n >= INTENTOS) return html(paginaAcceso("Demasiados intentos. Espera 15 minutos."), 429);
  const dada = (await req.formData().catch(() => null))?.get("clave");
  if (typeof dada !== "string" || !(await iguales(env, dada, env.ADMIN_PASSWORD))) {
    await env.FOTOS.put(clave, "", { customMetadata: { n: String(n + 1) } });
    return html(paginaAcceso("Esa no es la contraseña."), 401);
  }
  if (previo) await env.FOTOS.delete(clave);
  const fin = String(Date.now() + SESION);
  // Formulario normal, sin JavaScript. La cookie es Lax y no Strict: con Strict, si llegas
  // desde un enlace de otra app, hay navegadores que no la mandan al recargar y no te dejan entrar.
  return new Response(null, { status: 303, headers: { Location: "/?dentro", "Cache-Control": "no-store", "Set-Cookie": `sesion=${fin}.${await firma(env, fin)}; Path=/; Max-Age=${SESION / 1000}; HttpOnly; Secure; SameSite=Lax` } });
}

/* ---------- panel (solo con sesión) ---------- */

async function panel(req, env, [cosa, id, sub, a, b], url) {
  const met = req.method;
  if (cosa !== "entregas") throw new Fallo(404, "No existe.");
  if (!id) {
    if (met === "GET") return json(await listar(env));
    if (met === "POST") return crear(req, env);
    throw new Fallo(405, "No permitido.");
  }
  if (!/^[A-Za-z0-9]{12}$/.test(id)) throw new Fallo(404, "No existe.");

  if (sub === "trozo" && met === "PUT") {
    const n = +a, tam = +req.headers.get("Content-Length");
    if (!(n >= 1 && n <= 10000) || !(tam > 0 && tam <= MAX_TROZO)) throw new Fallo(400, "Trozo no válido.");
    const subida = env.FOTOS.resumeMultipartUpload(`d/${id}/zip`, url.searchParams.get("s") || "");
    const p = await subida.uploadPart(n, req.body);
    return json({ partNumber: p.partNumber, etag: p.etag });
  }
  if (sub === "img" && met === "PUT") {
    if (!/^[tp]$/.test(a) || !/^\d{1,5}$/.test(b) || +req.headers.get("Content-Length") > 8e6) throw new Fallo(400, "Imagen no válida.");
    await env.FOTOS.put(`d/${id}/${a}/${b}`, req.body, { httpMetadata: { contentType: "image/jpeg" } });
    return json({ ok: true });
  }

  const ficha = await leerFicha(env, id);
  if (!ficha) throw new Fallo(404, "Esa entrega ya no existe.");
  if (sub === "cerrar" && met === "POST") return cerrar(req, env, ficha);
  if (met === "PATCH") {
    if (ficha.estado !== "lista") throw new Fallo(409, "Esa entrega no está terminada.");
    const { dias } = await req.json();
    if (!DIAS.includes(dias)) throw new Fallo(400, "Plazo no válido.");
    ficha.caduca = Math.max(ficha.caduca, Date.now()) + dias * DIA;
    await guardarFicha(env, ficha);
    return json({ caduca: ficha.caduca });
  }
  if (met === "DELETE") { await borrar(env, ficha); return json({ ok: true }); }
  throw new Fallo(405, "No permitido.");
}

async function todas(env, prefix) {
  const r = [];
  let cursor;
  do {
    const l = await env.FOTOS.list({ prefix, cursor, include: ["customMetadata"] });
    r.push(...l.objects);
    cursor = l.truncated ? l.cursor : undefined;
  } while (cursor);
  return r;
}
const tope = (env) => Math.round((+env.TOPE_GB || 9.5) * 1e9);

async function listar(env) {
  const [fichas, visitas] = await Promise.all([todas(env, "m/"), todas(env, "s/")]);
  const v = new Map(visitas.map((o) => [o.key.slice(2), o.customMetadata || {}]));
  let usado = 0;
  const entregas = [];
  for (const o of fichas) {
    const m = o.customMetadata || {}, id = o.key.slice(2, -5), c = v.get(id) || {};
    usado += +m.peso || 0;
    if (m.estado !== "lista" || +m.caduca <= Date.now()) continue;
    entregas.push({ id, titulo: decodeURIComponent(m.titulo || ""), n: +m.n, peso: +m.peso, creada: +m.creada, caduca: +m.caduca, vistas: +(c.v || 0), zips: +(c.z || 0), sueltas: +(c.f || 0) });
  }
  entregas.sort((x, y) => y.creada - x.creada);
  return { entregas, usado, tope: tope(env) };
}

const texto = (t, max) => String(t ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, max);
function nuevoId() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let s = "";
  while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 228 && s.length < 12) s += abc[b % 57];
  return s;
}

async function crear(req, env) {
  const d = await req.json();
  const peso = Math.round(+d.peso), n = Math.round(+d.n), titulo = texto(d.titulo, 90);
  if (!titulo) throw new Fallo(400, "Ponle un nombre a la entrega.");
  if (!DIAS.includes(d.dias)) throw new Fallo(400, "Plazo no válido.");
  if (!(peso > 0) || !(n > 0 && n <= 3000)) throw new Fallo(400, "No hay fotos que subir.");
  const { usado } = await listar(env);
  if (usado + peso > tope(env)) throw new Fallo(413, "No cabe: te pasarías del espacio gratis. Borra alguna entrega antigua.");
  const id = nuevoId();
  const subida = await env.FOTOS.createMultipartUpload(`d/${id}/zip`, { httpMetadata: { contentType: "application/zip" } });
  // Hasta que termine de subir es un borrador; si se queda a medias, se borra en 24 h.
  await guardarFicha(env, { id, estado: "subiendo", titulo, mensaje: texto(d.mensaje, 600), dias: d.dias, creada: Date.now(), caduca: Date.now() + DIA, peso, n, subida: subida.uploadId, fotos: [] });
  return json({ id, subida: subida.uploadId });
}

async function cerrar(req, env, ficha) {
  if (ficha.estado !== "subiendo") throw new Fallo(409, "Esa entrega ya estaba terminada.");
  const d = await req.json();
  if (!Array.isArray(d.fotos) || d.fotos.length !== ficha.n || !Array.isArray(d.trozos)) throw new Fallo(400, "Faltan datos de las fotos.");
  const fotos = d.fotos.map((f) => {
    const r = { n: texto(f.n, 200), s: +f.s, o: +f.o, t: /^[\w.+-]+\/[\w.+-]+$/.test(f.t) ? f.t : "application/octet-stream", w: Math.round(+f.w) || 0, h: Math.round(+f.h) || 0, m: f.m ? 1 : 0 };
    if (!(r.s >= 0 && r.o >= 0 && r.o + r.s <= ficha.peso)) throw new Fallo(400, "Datos de foto no válidos.");
    return r;
  });
  const obj = await env.FOTOS.resumeMultipartUpload(`d/${ficha.id}/zip`, ficha.subida).complete(d.trozos.map((t) => ({ partNumber: +t.partNumber, etag: String(t.etag) })));
  if (obj.size !== ficha.peso) { await borrar(env, ficha); throw new Fallo(409, "La subida ha llegado incompleta. Vuelve a crear el enlace."); }
  delete ficha.subida;
  Object.assign(ficha, { estado: "lista", fotos, creada: Date.now(), caduca: Date.now() + ficha.dias * DIA });
  await guardarFicha(env, ficha);
  return json({ id: ficha.id, caduca: ficha.caduca });
}

const leerFicha = async (env, id) => (await env.FOTOS.get(`m/${id}.json`))?.json() ?? null;
const guardarFicha = (env, f) => env.FOTOS.put(`m/${f.id}.json`, JSON.stringify(f), {
  httpMetadata: { contentType: "application/json" },
  customMetadata: { estado: f.estado, titulo: encodeURIComponent(f.titulo), n: String(f.n), peso: String(f.peso), creada: String(f.creada), caduca: String(f.caduca) },
});

async function borrar(env, ficha) {
  const { id } = ficha;
  if (ficha.subida) await env.FOTOS.resumeMultipartUpload(`d/${id}/zip`, ficha.subida).abort().catch(() => {});
  let l;
  do {
    l = await env.FOTOS.list({ prefix: `d/${id}/` });
    if (l.objects.length) await env.FOTOS.delete(l.objects.map((o) => o.key));
  } while (l.truncated);
  await env.FOTOS.delete([`s/${id}`, `m/${id}.json`]);
}

async function limpiar(env) {
  const ahora = Date.now();
  const viejas = (await todas(env, "m/")).filter((o) => +(o.customMetadata?.caduca || 0) <= ahora).slice(0, 8);
  for (const o of viejas) {
    const ficha = await leerFicha(env, o.key.slice(2, -5));
    if (ficha && ficha.caduca <= ahora) await borrar(env, ficha);
  }
  const intentos = (await env.FOTOS.list({ prefix: "a/" })).objects.filter((o) => ahora - o.uploaded.getTime() > CASTIGO);
  if (intentos.length) await env.FOTOS.delete(intentos.map((o) => o.key));
}

/* ---------- lo que abre la gente ---------- */

async function publico(req, env, ctx, url) {
  const [, , id, que, n] = url.pathname.split("/"), met = req.method;
  if (!/^[A-Za-z0-9]{12}$/.test(id || "")) return html(paginaCaducada(), 404);
  const ficha = await leerFicha(env, id);
  const viva = ficha && ficha.estado === "lista" && ficha.caduca > Date.now();

  if (!que) return viva ? html(paginaEntrega(ficha, url.origin)) : html(paginaCaducada(), 410);
  if (!viva) return new Response("Este enlace ha caducado.", { status: 410, headers: { ...CABECERAS, "Content-Type": "text/plain; charset=utf-8" } });

  if (que === "visto" && met === "POST") { if (!(await conSesion(req, env))) ctx.waitUntil(contar(env, id, "v")); return new Response(null, { status: 204 }); }
  if (met !== "GET" && met !== "HEAD") return new Response(null, { status: 405 });

  if (que === "zip") {
    if (met === "GET" && !/^bytes=[1-9]/.test(req.headers.get("Range") || "") && !(await conSesion(req, env))) ctx.waitUntil(contar(env, id, "z"));
    return servir(req, env, id, { o: 0, s: ficha.peso }, "application/zip", adjunto(`${ficha.titulo} - ramonvisions.zip`));
  }
  const f = ficha.fotos[+n];
  if (!/^\d+$/.test(n || "") || !f) return new Response("No existe.", { status: 404 });
  if (que === "f") {
    const baja = url.searchParams.has("baja");
    // Solo se muestran dentro de la página fotos y vídeos; lo demás, siempre como descarga.
    const ver = !baja && /^(image\/(jpeg|png|webp|gif|avif|heic|heif)|video\/[\w.+-]+)$/.test(f.t);
    if (baja && met === "GET" && !(await conSesion(req, env))) ctx.waitUntil(contar(env, id, "f"));
    return servir(req, env, id, f, ver ? f.t : f.t.startsWith("image/svg") ? "application/octet-stream" : f.t, ver ? "inline" : adjunto(f.n));
  }
  if (que === "t" || que === "p") {
    const o = await env.FOTOS.get(`d/${id}/${que}/${+n}`);
    if (!o) return new Response("No existe.", { status: 404 });
    return new Response(o.body, { headers: { ...CABECERAS, "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400", ETag: o.httpEtag } });
  }
  return new Response("No existe.", { status: 404 });
}

const adjunto = (nombre) => {
  const limpio = nombre.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-");
  const ascii = limpio.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "-");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(limpio).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())}`;
};

// Sirve un tramo del ZIP (entero, o una foto de dentro) y admite reanudar descargas.
async function servir(req, env, id, { o, s }, tipo, disposicion) {
  const etag = `"${id}-${o}-${s}"`;
  const cab = new Headers({ ...CABECERAS, "Content-Type": tipo, "Content-Disposition": disposicion, "Accept-Ranges": "bytes", ETag: etag, "Cache-Control": "private, max-age=3600" });
  let ini = 0, fin = s - 1, status = 200;
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("Range") || ""), si = req.headers.get("If-Range");
  if (r && (r[1] || r[2]) && (!si || si === etag)) {
    if (r[1]) { ini = +r[1]; if (r[2]) fin = Math.min(+r[2], s - 1); } else ini = Math.max(s - +r[2], 0);
    if (ini > fin) { cab.set("Content-Range", `bytes */${s}`); return new Response(null, { status: 416, headers: cab }); }
    status = 206;
    cab.set("Content-Range", `bytes ${ini}-${fin}/${s}`);
  }
  const largo = fin - ini + 1;
  cab.set("Content-Length", String(largo));
  if (req.method === "HEAD" || largo === 0) return new Response(null, { status, headers: cab });
  const obj = await env.FOTOS.get(`d/${id}/zip`, { range: { offset: o + ini, length: largo } });
  if (!obj) return new Response("No existe.", { status: 404 });
  return new Response(obj.body, { status, headers: cab });
}

async function contar(env, id, k) {
  const o = await env.FOTOS.head(`s/${id}`), c = { ...(o?.customMetadata || {}) };
  c[k] = String(+(c[k] || 0) + 1);
  await env.FOTOS.put(`s/${id}`, "", { customMetadata: c }).catch(() => {});
}
