import { $, avisar, copiar, caduca, ojo, apertura, peso, plural } from "./comun.js";
import { planear, trozo, nombresUnicos, MAX_ARCHIVO } from "./zip.js";

if (location.search) history.replaceState(null, "", "/");
const sec = $("#nueva"), err = $("#datos .error"), TROZO = 16 * 1024 * 1024;
const paso = (p) => { sec.dataset.paso = p; };
let fotos = [], espacio = { usado: 0, tope: 9.5e9 }, corte = null;

async function api(ruta, op = {}) {
  const r = await fetch("/api/" + ruta, { ...op, headers: op.body ? { "Content-Type": "application/json" } : {} });
  if (r.status === 401) { location.reload(); throw new Error("Sesión caducada"); }
  const j = await r.json().catch(() => ({ error: "El servidor no responde. Prueba otra vez." }));
  if (!r.ok) throw Object.assign(new Error(j.error), { final: r.status < 500 });
  return j;
}

/* ---- preparar: miniatura, vista previa y CRC de cada foto, en cuanto se elige ---- */
const obreros = Array.from({ length: 2 }, () => new Worker("/crc-worker.js", { type: "module" })), pend = new Map();
let sig = 0;
obreros.forEach((o) => { o.onmessage = ({ data }) => { const p = pend.get(data.id); pend.delete(data.id); data.error ? p.no(new Error(data.error)) : p.si(data.crc); }; });
const crcDe = (archivo) => new Promise((si, no) => { const id = ++sig; pend.set(id, { si, no }); obreros[id % obreros.length].postMessage({ id, archivo }); });

const lienzo = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const jpg = (c, q) => new Promise((ok) => c.toBlob(ok, "image/jpeg", q));
function reducir(src, w, h, max) {
  const k = Math.min(1, max / Math.max(w, h)), c = lienzo(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), x = c.getContext("2d");
  x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
function fotogramaDe(archivo) {
  return new Promise((ok, no) => {
    const v = Object.assign(document.createElement("video"), { muted: true, playsInline: true, preload: "auto", src: URL.createObjectURL(archivo) });
    const t = setTimeout(() => no(new Error("lento")), 8000);
    v.onerror = () => { clearTimeout(t); no(new Error("vídeo")); };
    v.onloadeddata = () => { v.currentTime = Math.min(0.5, v.duration / 2 || 0); };
    v.onseeked = () => { clearTimeout(t); ok(v); };
  });
}
async function imagenes(f) {
  let src, w, h;
  try {
    if (f.archivo.type.startsWith("image/") && f.archivo.type !== "image/svg+xml") { src = await createImageBitmap(f.archivo); w = src.width; h = src.height; }
    else if (f.archivo.type.startsWith("video/")) { src = await fotogramaDe(f.archivo); w = src.videoWidth; h = src.videoHeight; }
    else return;
    const p = reducir(src, w, h, 1920), t = reducir(p, p.width, p.height, 720);
    src.close?.(); if (src.src) URL.revokeObjectURL(src.src);
    [f.p, f.t] = await Promise.all([jpg(p, 0.84), jpg(t, 0.8)]);
    f.w = w; f.h = h;
  } catch { /* RAW u otro formato que el navegador no abre: irá sin miniatura */ }
}
const cola = []; let libres = matchMedia("(pointer: coarse)").matches ? 1 : 3;
function turno() {
  while (libres && cola.length) {
    const f = cola.shift();
    if (f.fuera) { f.ok(); continue; }
    libres--;
    imagenes(f).finally(() => { libres++; if (!f.fuera) mini(f); f.ok(); turno(); });
  }
}
function meter(lista) {
  err.hidden = true;
  const grandes = [];
  for (const archivo of lista) {
    if (!archivo.size) continue;
    if (archivo.size > MAX_ARCHIVO) { grandes.push(archivo.name); continue; }
    if (fotos.some((f) => f.archivo.name === archivo.name && f.archivo.size === archivo.size && f.archivo.lastModified === archivo.lastModified)) continue;
    const f = { archivo, el: document.createElement("li") };
    f.lista = new Promise((ok) => { f.ok = ok; });
    f.crc = crcDe(archivo); f.crc.catch(() => {});
    f.el.innerHTML = `<button type="button" class="b--i quita" aria-label="Quitar"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
    f.el.title = archivo.name;
    f.el.firstChild.onclick = () => { quitar(f); resumen(); };
    fotos.push(f); cola.push(f);
  }
  fotos.sort((a, b) => a.archivo.name.localeCompare(b.archivo.name, "es", { numeric: true }));
  $("#minis").replaceChildren(...fotos.map((f) => f.el));
  turno(); resumen();
  if (grandes.length) fallo(`No se puede subir un archivo de más de 4 GB: ${grandes.join(", ")}`);
}
function mini(f) {
  if (f.t) { f.url = URL.createObjectURL(f.t); const i = new Image(); i.src = f.url; i.alt = ""; f.el.prepend(i); f.el.style.setProperty("--r", (f.w / f.h).toFixed(3)); }
  else { const s = document.createElement("span"); s.className = "sinfoto"; s.textContent = f.archivo.name; f.el.prepend(s); }
  f.el.classList.add("ok");
}
function quitar(f) { f.fuera = true; f.el.remove(); if (f.url) URL.revokeObjectURL(f.url); fotos = fotos.filter((x) => x !== f); }
const bruto = () => fotos.reduce((s, f) => s + f.archivo.size, 0);
function resumen() {
  if (!fotos.length) return paso("vacio");
  if (sec.dataset.paso === "vacio" || sec.dataset.paso === "hecho") paso("datos");
  $("#resumen").textContent = `${plural(fotos.length, "archivo", "archivos")}, ${peso(bruto())}`;
}
const fallo = (t) => { err.textContent = t; err.hidden = false; err.scrollIntoView({ block: "nearest" }); };

/* ---- elegir y soltar ---- */
for (const id of ["#archivos", "#mas"]) $(id).addEventListener("change", (e) => { meter([...e.target.files]); e.target.value = ""; });
$("#vaciar").onclick = () => { [...fotos].forEach(quitar); resumen(); };
async function deCarpeta(items) {
  const r = [], leer = async (en) => {
    if (en.isFile) r.push(await new Promise((a, b) => en.file(a, b)));
    else { const l = en.createReader(); let t; do { t = await new Promise((a, b) => l.readEntries(a, b)); for (const x of t) await leer(x); } while (t.length); }
  };
  for (const en of items) await leer(en);
  return r.filter((f) => !/^(\.|Thumbs\.db$|desktop\.ini$)/i.test(f.name));
}
const abierta = () => ["vacio", "datos"].includes(sec.dataset.paso);
addEventListener("dragover", (e) => { if (![...e.dataTransfer.types].includes("Files")) return; e.preventDefault(); e.dataTransfer.dropEffect = abierta() ? "copy" : "none"; document.body.classList.toggle("encima", abierta()); });
addEventListener("dragleave", (e) => { if (!e.relatedTarget) document.body.classList.remove("encima"); });
addEventListener("drop", async (e) => {
  if (![...e.dataTransfer.types].includes("Files")) return;
  e.preventDefault(); document.body.classList.remove("encima");
  if (!abierta()) return;
  const en = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
  meter(en.length ? await deCarpeta(en) : [...e.dataTransfer.files]);
});

/* ---- subir ---- */
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
function enviar(ruta, cuerpo, alAvanzar, señal) {
  return new Promise((si, no) => {
    const x = new XMLHttpRequest(), parar = () => x.abort();
    x.open("PUT", "/api/" + ruta); x.timeout = 10 * 60e3;
    x.upload.onprogress = (e) => alAvanzar?.(e.loaded);
    x.onload = () => { señal.removeEventListener("abort", parar); let j = {}; try { j = JSON.parse(x.responseText); } catch {} x.status < 300 ? si(j) : no(Object.assign(new Error(j.error || "Error " + x.status), { final: x.status < 500 && x.status !== 429 && x.status !== 408 })); };
    x.onerror = x.ontimeout = () => { señal.removeEventListener("abort", parar); no(new Error("Sin conexión")); };
    x.onabort = () => no(Object.assign(new Error("cancelado"), { final: true }));
    if (señal.aborted) return no(Object.assign(new Error("cancelado"), { final: true }));
    señal.addEventListener("abort", parar); x.send(cuerpo);
  });
}
async function insistir(hacer, señal) {
  for (let i = 0; ; i++) try { return await hacer(); } catch (e) {
    if (e.final || señal.aborted || i >= 7) throw e;
    $("#estado").textContent = "Se ha cortado la conexión. Reintentando…";
    await espera(Math.min(1000 * 2 ** i, 20000));
  }
}
async function enParalelo(tareas, n) { let k = 0; await Promise.all(Array.from({ length: Math.min(n, tareas.length) }, async () => { while (k < tareas.length) await tareas[k++](); })); }

$("#datos").addEventListener("submit", async (ev) => {
  ev.preventDefault(); err.hidden = true;
  const titulo = $("#titulo").value.trim(), dias = +$("[name=dias]:checked").value, mensaje = $("#mensaje").value;
  const lote = [...fotos], nombres = nombresUnicos(lote.map((f) => f.archivo.name));
  const plan = planear(lote.map((f, i) => ({ nombre: nombres[i], tam: f.archivo.size, fecha: f.archivo.lastModified })));
  if (espacio.usado + plan.total > espacio.tope) return fallo(`No cabe: quedan ${peso(Math.max(espacio.tope - espacio.usado, 0))} libres y esto ocupa ${peso(plan.total)}. Borra alguna entrega antigua o quita fotos.`);
  corte = new AbortController();
  const señal = corte.signal; let id, bloqueo;
  paso("subiendo"); progreso(0, plan.total, performance.now()); $("#estado").textContent = "Empezando…"; scrollTo({ top: 0, behavior: "smooth" });
  addEventListener("beforeunload", aviso);
  try {
    bloqueo = await navigator.wakeLock?.request("screen").catch(() => null);
    const c = await api("entregas", { method: "POST", body: JSON.stringify({ titulo, mensaje, dias, peso: plan.total, n: lote.length }) });
    id = c.id;
    const t0 = performance.now(), van = [], trozos = [];
    const suma = () => progreso(van.reduce((a, b) => a + (b || 0), 0), plan.total, t0);
    const partes = [];
    for (let p = 0, n = 1; p < plan.total; p += TROZO, n++) partes.push(async () => {
      const b = await trozo(plan, p, Math.min(p + TROZO, plan.total), lote.map((f) => f.archivo), (i) => lote[i].crc);
      trozos[n - 1] = await insistir(() => enviar(`entregas/${id}/trozo/${n}?s=${encodeURIComponent(c.subida)}`, b, (v) => { van[n] = Math.min(v, b.size); suma(); }, señal), señal);
      van[n] = b.size; suma();
    });
    const minis = lote.flatMap((f, i) => ["t", "p"].map((k) => async () => { await f.lista; if (f[k]) await insistir(() => enviar(`entregas/${id}/img/${k}/${i}`, f[k], null, señal), señal); }));
    await Promise.all([enParalelo(partes, 3), enParalelo(minis, 2)]);
    $("#estado").textContent = "Terminando…";
    const fin = await insistir(() => api(`entregas/${id}/cerrar`, { method: "POST", body: JSON.stringify({ trozos, fotos: lote.map((f, i) => ({ n: nombres[i], s: f.archivo.size, o: plan.entradas[i].datos, t: f.archivo.type, w: f.w, h: f.h, m: !!f.t })) }) }), señal);
    listo(id, titulo, fin.caduca);
    [...fotos].forEach(quitar); $("#datos").reset(); $("#minis").replaceChildren();
  } catch (e) {
    corte.abort();
    if (id) api("entregas/" + id, { method: "DELETE" }).catch(() => {});
    paso("datos");
    if (e.message !== "cancelado") fallo(/read|NotReadable|found/i.test(e.name + e.message) ? "No se puede leer alguna foto. Comprueba que siguen en su carpeta y vuelve a elegirlas." : `No se ha podido subir: ${e.message}`);
  } finally { removeEventListener("beforeunload", aviso); bloqueo?.release?.(); cargar(); }
});
const aviso = (e) => e.preventDefault();
$("#cancelar").onclick = () => corte?.abort();
let ultimo = 0;
function progreso(va, total, t0) {
  const k = Math.min(va / total, 1), s = (performance.now() - t0) / 1000;
  $("#pct").textContent = Math.floor(k * 100); $("#hilo").style.transform = `scaleX(${k})`;
  document.title = k < 1 && k > 0 ? `${Math.floor(k * 100)} % subido` : "Entregas de ramonvisions";
  if (performance.now() - ultimo < 700 || !va) return; ultimo = performance.now();
  const q = s > 4 ? (s * (1 - k)) / k : 0;
  $("#estado").textContent = `${peso(va)} de ${peso(total)}` + (q ? q < 60 ? ", queda menos de un minuto" : `, quedan unos ${plural(Math.round(q / 60), "minuto", "minutos")}` : "");
}

/* ---- enlace listo ---- */
const enlace = (id) => `${location.origin}/e/${id}`;
const mensajeDe = (t, id) => `${t}: aquí tienes las fotos.\n${enlace(id)}`;
function listo(id, titulo, fin) {
  paso("hecho"); document.title = "Enlace listo";
  const u = enlace(id);
  Object.assign($("#url"), { href: u, textContent: u.replace(/^https?:\/\//, "") });
  $("#copiar").onclick = () => copiar(u);
  $("#wa").href = "https://wa.me/?text=" + encodeURIComponent(mensajeDe(titulo, id));
  const c = $("#compartir"); c.hidden = !navigator.share; c.onclick = () => navigator.share({ title: titulo, url: u }).catch(() => {});
  $("#hasta").textContent = caduca(fin) + ".";
}
$("#otra").onclick = () => { paso("vacio"); document.title = "Entregas de ramonvisions"; };

/* ---- entregas activas ---- */
async function cargar() {
  let r; try { r = await api("entregas"); } catch { return; }
  espacio = r;
  $("#lista").hidden = !r.entregas.length;
  $("#espacio").textContent = `${peso(r.usado)} ocupados de ${peso(r.tope)}`;
  $("#entregas").replaceChildren(...r.entregas.map((e) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="ojo"></span><div class="e__t"><a target="_blank"></a><p></p></div><p class="e__c"></p><div class="e__b"><button class="b b--o" data-a="copiar">Copiar enlace</button><button class="b b--b" data-a="mas">Dar 7 días más</button><button class="b b--b" data-a="borrar">Borrar</button></div>`;
    ojo($(".ojo", li), apertura(e.creada, e.caduca), false);
    Object.assign($("a", li), { href: enlace(e.id), textContent: e.titulo });
    $(".e__t p", li).textContent = `${caduca(e.caduca)}. ${plural(e.n, "archivo", "archivos")}, ${peso(e.peso)}.`;
    const bajadas = [e.zips && `todo ${plural(e.zips, "vez", "veces")}`, e.sueltas && plural(e.sueltas, "foto suelta", "fotos sueltas")].filter(Boolean).join(" y ");
    $(".e__c", li).textContent = !e.vistas && !bajadas ? "Sin abrir todavía" : (e.vistas ? `Abierto en ${plural(e.vistas, "dispositivo", "dispositivos")}. ` : "") + (bajadas ? `Descargado: ${bajadas}.` : "Sin descargar.");
    li.addEventListener("click", async (ev) => {
      const b = ev.target.closest("[data-a]"); if (!b) return;
      if (b.dataset.a === "copiar") return copiar(enlace(e.id));
      if (b.dataset.a === "borrar" && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = "Sí, borrar las fotos"; b.classList.add("b--mal"); setTimeout(() => { if (b.isConnected) { delete b.dataset.seguro; b.textContent = "Borrar"; b.classList.remove("b--mal"); } }, 4000); return; }
      b.disabled = true;
      try {
        if (b.dataset.a === "mas") { const x = await api("entregas/" + e.id, { method: "PATCH", body: JSON.stringify({ dias: 7 }) }); avisar(caduca(x.caduca)); }
        else { await api("entregas/" + e.id, { method: "DELETE" }); avisar("Entrega borrada"); }
      } catch (x) { avisar(x.message); }
      cargar();
    });
    return li;
  }));
}
$("#salir").onclick = async () => { await api("salir", { method: "POST" }); location.reload(); };
cargar();
addEventListener("focus", () => abierta() && cargar());
