"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], P = window.panel;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nf = (n, u = "foto") => `${n} ${u}${n === 1 ? "" : "s"}`;
const fechaL = (f) => new Date(f.length === 10 ? f + "T12:00" : f).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
let S = null, V = { t: "inicio" }, A = null, sel = new Set(), ultima = null, publicando = false;

const web = (r) => `http://127.0.0.1:${S.puerto}${r}`;
const mini = (k, w = 400) => { const t = S.estado.tam[k]; const x = t ? Math.min(w, t[0]) : w; return web(`/img/w/${k.replace(/\.\w+$/, "")}-${x}.webp`.split("/").map(encodeURIComponent).join("/")); };

/* ---------- avisos ---------- */
function avisa(t, { mal, b, ms = mal ? 12000 : 5000 } = {}) {
  const d = document.createElement("div"); d.className = "av" + (mal ? " mal" : ""); d.innerHTML = `<span>${esc(t)}</span>`; if (b) { const x = document.createElement("button"); x.className = "b"; x.textContent = b[0]; x.onclick = () => { d.remove(); b[1](); }; d.append(x); }
  const dl = $$("dialog[open]").pop(); let caja = $("#avisos"); if (dl) { caja = $(".avd", dl) || dl.appendChild(Object.assign(document.createElement("div"), { className: "avd" })); caja.style.cssText = "position:fixed;right:22px;bottom:22px;display:grid;gap:8px;justify-items:end;max-width:460px"; }
  caja.append(d); setTimeout(() => d.remove(), ms);
}
let oc = 0; const ocupa = (t) => { const o = $("#ocupado"); oc++; $("span", o).textContent = t; o.classList.add("on"); }, libra = () => { if (--oc <= 0) { oc = 0; $("#ocupado").classList.remove("on"); } };
P.al("avance", (d) => { if (!$("#intro").hidden) { $("#intro-t").textContent = d.que + (d.n ? ` · ${d.n} %` : "…"); $(".prog").style.setProperty("--v", d.n / 100); } else $("#ocupado span").textContent = d.de ? `${d.que}: ${d.de[0]} de ${d.de[1]}` : d.que; });

function toma(r) { if (r.estado) { const { ok, datos, publicado, ...e } = r; S = { ...S, ...e }; } }
async function haz(orden, datos, texto = "Guardando…") {
  ocupa(texto); let r; try { r = await P.hace(orden, datos); } finally { libra(); }
  if (!r.ok) { avisa(r.error, { mal: true }); return null; } toma(r); return r.datos ?? {};
}

/* ---------- lateral ---------- */
function lateral() {
  const n = (p, t, c, sub, nv) => `<button type="button" data-ir="${esc(p)}" ${V.p === p ? 'aria-current="page"' : ""} class="${sub ? "sub" : ""}"><span>${esc(t)}</span><small class="${nv ? "nv" : ""}">${nv || c}</small></button>`;
  $("#nav").innerHTML = `<button type="button" data-ir="" ${V.t === "inicio" ? 'aria-current="page"' : ""}><span>Todos los álbumes</span></button>` + S.estado.categorias.filter((c) => c.albumes.some((a) => a.tipo !== "fijo")).map((c) => `<h2>${esc(c.nombre)}</h2>` + c.albumes.filter((a) => a.tipo !== "fijo").map((a) => n(a.pagina, a.nombre, a.n) + (a.tipo === "futbol" ? S.estado.partidos.map((q) => n(q.pagina, nombreP(q), q.n, 1, q.n ? "" : "sin fotos")).join("") : "")).join("")).join("");
  const c = S.cambios, h = $("#pub");
  h.innerHTML = publicando ? `<strong>Publicando…</strong><p>Puedes seguir mirando, sin cambiar nada.</p>` : c.length
    ? `<strong>${nf(c.length, "cambio")} sin publicar</strong><p>${esc(c[0].t)}${c.length > 1 ? ` y ${c.length - 1} más` : ""}</p><button class="b b--li" data-x="publica">Publicar</button><div class="fila"><button class="b" data-x="deshace" ${S.deshacer ? "" : "disabled"} title="Ctrl+Z">Deshacer</button><button class="b" data-x="previa">Ver</button></div>`
    : `<strong>Todo publicado</strong><p>${S.sinRed ? "Sin conexión: puedes preparar cambios." : "La web y el Panel van a la par."}</p><div class="fila"><button class="b" data-x="previa">Ver la web</button><button class="b" data-x="historial">Historial</button></div>`;
}
const nombreP = (q) => { const e = S.estado.equipos; return `${e[q.local].titulo} ${q.goles[0]}–${q.goles[1]} ${e[q.visitante].titulo}`; };
$("aside").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if ("ir" in b.dataset) ve(b.dataset.ir); if (b.dataset.x) X[b.dataset.x](); });
$("#nuevo").onclick = () => nuevo();

/* ---------- vistas ---------- */
async function ve(p) {
  sel.clear(); ultima = null; barraSel(); if (!p) { V = { t: "inicio" }; A = null; } else {
    const f = S.estado.categorias.flatMap((c) => c.albumes).find((a) => a.pagina === p && a.tipo === "futbol");
    if (f) { V = { t: "futbol", p }; A = null; } else { const r = await P.hace("album", { pagina: p }); if (!r.ok) { avisa(r.error, { mal: true }); return ve(""); } V = { t: "album", p }; A = r.datos; }
  }
  pinta(); $("#main").scrollTop = 0;
}
function pinta() { lateral(); ({ inicio, futbol, album })[V.t](); }
async function repinta() { if (V.t === "album") { const r = await P.hace("album", { pagina: V.p }); if (!r.ok) return ve(""); A = r.datos; for (const k of sel) if (!A.fotos.some((f) => f.k === k)) sel.delete(k); } pinta(); barraSel(); }

function inicio() {
  $("#main").innerHTML = `<h1>Álbumes</h1>` + S.estado.categorias.map((c) => { const l = c.albumes; if (!l.length) return ""; return `<section class="sec"><header><h2>${esc(c.nombre)}</h2></header><div class="rej">` + l.map((a) => `<button type="button" class="tar" ${a.tipo === "fijo" ? `data-fijo="${esc(a.pagina)}"` : `data-ir="${esc(a.pagina)}"`}><span class="im">${a.portada[0] ? `<img src="${mini(a.portada[0])}" alt="" loading="lazy">` : ""}</span><span class="tx"><strong>${esc(a.nombre)}</strong><small>${a.tipo === "fijo" ? "Vídeo" : a.tipo === "futbol" ? nf(S.estado.partidos.length, "partido") : a.n ? nf(a.n) : "Sin fotos"}</small></span></button>`).join("") + (c.nuevo ? `<button type="button" class="tar tar--n" data-nuevo="${c.pagina}"><span class="im">${ic("M12 5v14M5 12h14")}</span><span class="tx"><strong>Nuevo álbum</strong></span></button>` : "") + "</div></section>"; }).join("");
}
const escudo = (k) => { const e = S.estado.equipos[k]; return e?.escudo ? `<img class="esc" src="${web(e.escudo)}?${S.v || 0}" alt="">` : `<i class="esc esc--n" style="font-style:normal">${esc(e?.corto || "?")}</i>`; };
const signo = (a, b) => (a > b ? "ga" : "");
function futbol() {
  const e = S.estado.equipos;
  $("#main").innerHTML = `<div class="cab"><h1>Fútbol</h1><div class="acc"><button class="b" data-x="previa">Ver en la web</button><button class="b b--li" data-x="partido">Nuevo partido</button></div></div><div class="pts">` + S.estado.partidos.map((q) => `<button type="button" class="pt" data-ir="${esc(q.pagina)}"><span class="pt__d"><span>${fechaL(q.fecha)}</span><span class="mar"><span>${escudo(q.local)}${esc(e[q.local].nombre)}</span><b><span class="${signo(q.goles[0], q.goles[1])}">${q.goles[0]}</span><i>–</i><span class="${signo(q.goles[1], q.goles[0])}">${q.goles[1]}</span></b><span>${escudo(q.visitante)}${esc(e[q.visitante].nombre)}</span></span><span>${esc(q.campo)} · ${q.n ? nf(q.n) : "sin fotos"}</span></span>${q.foto ? `<img src="${mini(q.foto)}" alt="">` : ""}</button>`).join("") + "</div>";
}
function album() {
  const q = A.partido;
  $("#main").innerHTML = `<div class="cab">${A.propio && !q ? `<input class="ed ed--h" data-ed="titulo" maxlength="28" value="${esc(A.titulo)}" aria-label="Título">` : `<h1>${esc(q ? nombreP(q) : A.titulo)}</h1>`}<div class="acc">${q ? `<button class="b" data-x="datos">Datos del partido</button>` : ""}<button class="b" data-x="previa">Ver en la web</button><button class="b b--li" data-x="anade">Añadir fotos</button></div>${q ? `<p class="ed--p">${fechaL(q.fecha)} · ${esc(q.campo)} · ${esc(q.competicion)}</p>` : `<textarea class="ed ed--p" data-ed="texto" rows="1" maxlength="320" aria-label="Descripción">${esc(A.texto)}</textarea>`}</div>`
    + (A.fotos.length ? `<div class="pie"><span>${nf(A.fotos.length)}. Arrastra para ordenar, doble clic para verla en grande.</span><button class="b b--t b--ro" data-x="quitaAlbum">Quitar ${q ? "partido" : "álbum"}</button></div><div class="fotos" role="listbox" aria-multiselectable="true" aria-label="Fotos">${A.fotos.map(ficha).join("")}</div>`
      : `<div class="vac"><h2>Suelta aquí las fotos</h2><p>JPG, PNG, WebP o TIFF. Exporta los RAW desde Lightroom.</p><button class="b b--li" data-x="anade">Elegir fotos</button><button class="b b--t b--ro" data-x="quitaAlbum">Quitar ${q ? "partido" : "álbum"}</button></div>`);
}
const ficha = (f, i) => `<div class="fo${sel.has(f.k) ? " sel" : ""}" tabindex="0" role="option" aria-selected="${sel.has(f.k)}" data-k="${esc(f.k)}" aria-label="${esc(f.alt)}"><img src="${mini(f.k)}" alt="" loading="lazy">${A.portada[0] === f.k ? '<span class="po">Portada</span>' : ""}<span class="n">${i + 1}</span><button class="ck" tabindex="-1" aria-label="Seleccionar">${ic("M5 12.500l4.500 4.500L19 7.500").replace("<path", '<path stroke-width="3"')}</button></div>`;

$("#main").addEventListener("click", (e) => {
  const b = e.target.closest("[data-ir],[data-x],[data-nuevo],[data-fijo]"); if (!b) return;
  if (b.dataset.ir) ve(b.dataset.ir); else if (b.dataset.nuevo) nuevoAlbum(b.dataset.nuevo); else if (b.dataset.fijo) avisa("Las páginas de vídeo tienen diseño propio. Pídele los cambios a Claude."); else X[b.dataset.x]?.();
});
/* título y descripción: se guardan al salir */
$("#main").addEventListener("focusout", async (e) => { const t = e.target.dataset?.ed; if (!t || !A) return; const v = e.target.value.trim(); if (v === A[t] || (t === "titulo" && !v)) { e.target.value = A[t]; return; } const p = A.pagina, r = await haz("edita_album", { pagina: p, [t]: v }); if (r) { if (V.p === p) A[t] = v; lateral(); } else e.target.value = A[t]; });
$("#main").addEventListener("keydown", (e) => { if (e.target.dataset?.ed) { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } if (e.key === "Escape") { e.target.value = A[e.target.dataset.ed]; e.target.blur(); } } });

/* ---------- seleccionar ---------- */
const orden = () => A.fotos.map((f) => f.k);
function marca(k, { mas, hasta } = {}) {
  const ks = orden(); if (hasta && ultima) { const [a, b] = [ks.indexOf(ultima), ks.indexOf(k)].sort((x, y) => x - y); if (!mas) sel.clear(); ks.slice(a, b + 1).forEach((x) => sel.add(x)); }
  else if (mas) { sel.has(k) ? sel.delete(k) : sel.add(k); ultima = k; } else { const solo = sel.size === 1 && sel.has(k); sel.clear(); if (!solo) sel.add(k); ultima = k; } pintaSel();
}
function pintaSel() { $$(".fo").forEach((f) => { const s = sel.has(f.dataset.k); f.classList.toggle("sel", s); f.setAttribute("aria-selected", s); }); barraSel(); }
function barraSel() {
  $(".selb")?.remove(); if (!sel.size || V.t !== "album") return; const d = document.createElement("div"); d.className = "selb"; const u = sel.size === 1;
  d.innerHTML = `<strong>${nf(sel.size)}</strong>${u ? `<button class="b" data-s="grande">Descripción</button><button class="b" data-s="portada">Portada</button>` : ""}<button class="b" data-s="inicio">Al principio</button><button class="b" data-s="fin">Al final</button><button class="b b--ro" data-s="quita">Quitar</button><button class="b b--t" data-s="nada">Cancelar</button>`;
  d.onclick = (e) => { const s = e.target.dataset.s; if (!s) return; const k = [...sel][0]; ({ grande: () => grande(k), portada: () => portada(k), inicio: () => mueve(0), fin: () => mueve(A.fotos.length), quita, nada: () => { sel.clear(); pintaSel(); } })[s](); }; $("#app").append(d);
}
async function guardaOrden(ks, texto) {
  const antes = A.fotos, m = new Map(antes.map((f) => [f.k, f])), p = A.pagina; A.fotos = ks.map((k) => m.get(k)); const y = $("#main").scrollTop; album(); $("#main").scrollTop = y;
  const r = await haz("ordena", { pagina: p, fotos: ks }, texto); if (!r) { if (V.p === p) { A.fotos = antes; album(); } return null; } if (V.p === p) { const s = $("#main").scrollTop; await repinta(); $("#main").scrollTop = s; } return r;
}
function mueve(i) { const ks = orden(), v = ks.filter((k) => sel.has(k)), n = ks.slice(0, i).filter((k) => !sel.has(k)), r = [...n, ...v, ...ks.slice(i).filter((k) => !sel.has(k))]; if (r.join() !== ks.join()) guardaOrden(r); }
async function quita() { const n = sel.size; if (n === A.fotos.length) return avisa("Un álbum no puede quedarse sin fotos. Para eso, quita el álbum.", { mal: true }); const ks = orden().filter((k) => !sel.has(k)); sel.clear(); barraSel(); if (await guardaOrden(ks, "Quitando…")) avisa(n === 1 ? "Foto quitada." : `${n} fotos quitadas.`, { b: ["Deshacer", () => X.deshace()] }); }
async function portada(k) { if (await haz("pon_portada", { pagina: A.pagina, foto: k })) { await repinta(); avisa("Portada cambiada."); } }

/* ---------- arrastrar para ordenar ---------- */
let g = null;
$("#main").addEventListener("pointerdown", (e) => { const f = e.target.closest(".fo"); if (!f || e.button || e.target.closest(".ck") || publicando) return; g = { f, x: e.clientX, y: e.clientY, on: false }; });
addEventListener("pointermove", (e) => {
  if (!g) return; if (!g.on) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 7) return; g.on = true; const k = g.f.dataset.k; if (!sel.has(k)) { sel.clear(); sel.add(k); ultima = k; pintaSel(); } $$(".fo.sel").forEach((x) => x.classList.add("va")); g.fa = document.createElement("div"); g.fa.className = "fant"; g.fa.innerHTML = `<img src="${mini(k)}" alt="">${sel.size > 1 ? `<b>${sel.size}</b>` : ""}`; g.ra = document.createElement("div"); g.ra.className = "raya"; document.body.append(g.fa); $(".fotos").append(g.ra); document.body.style.cursor = "grabbing"; g.t = setInterval(corre, 16); }
  g.cx = e.clientX; g.cy = e.clientY; g.fa.style.left = e.clientX + "px"; g.fa.style.top = e.clientY + "px"; donde();
});
function corre() { const m = $("#main"), r = m.getBoundingClientRect(), v = g.cy < r.top + 90 ? g.cy - r.top - 90 : g.cy > r.bottom - 90 ? g.cy - r.bottom + 90 : 0; if (v) { m.scrollTop += v / 6; donde(); } }
function donde() {
  const fs = $$(".fo"), c = $(".fotos").getBoundingClientRect(); let b = null, d = 1e9; fs.forEach((f, i) => { const r = f.getBoundingClientRect(), dy = g.cy < r.top ? r.top - g.cy : g.cy > r.bottom ? g.cy - r.bottom : 0, dx = Math.abs(g.cx - (r.left + r.width / 2)), q = dy * 6 + dx; if (q < d) { d = q; b = [i, r]; } });
  const des = g.cx > b[1].left + b[1].width / 2; g.i = b[0] + (des ? 1 : 0); Object.assign(g.ra.style, { left: (des ? b[1].right + 3 : b[1].left - 7) - c.left + "px", top: b[1].top - c.top + "px", height: b[1].height + "px" });
}
addEventListener("pointerup", (e) => {
  if (!g) return; const q = g; g = null; if (!q.on) { const k = q.f.dataset.k; if (e.target.closest(".fo") === q.f) marca(k, { mas: e.ctrlKey || e.metaKey, hasta: e.shiftKey }); return; }
  clearInterval(q.t); q.fa.remove(); q.ra.remove(); document.body.style.cursor = ""; $$(".fo.va").forEach((x) => x.classList.remove("va")); mueve(q.i);
});
addEventListener("pointercancel", () => { if (g?.on) { clearInterval(g.t); g.fa.remove(); g.ra.remove(); $$(".fo.va").forEach((x) => x.classList.remove("va")); } g = null; });
$("#main").addEventListener("click", (e) => { const c = e.target.closest(".ck"); if (c) marca(c.parentNode.dataset.k, { mas: true, hasta: e.shiftKey }); });
$("#main").addEventListener("dblclick", (e) => { const f = e.target.closest(".fo"); if (f && !e.target.closest(".ck")) grande(f.dataset.k); });

/* ---------- diálogos ---------- */
function dialogo(h, cl = "") { const d = document.createElement("dialog"); d.className = cl; d.innerHTML = h; document.body.append(d); d.addEventListener("close", () => d.remove()); d.addEventListener("click", (e) => { if (e.target.closest("[data-cierra]")) d.close(); }); d.showModal(); return d; }
const pregunta = (t, x, si, mal) => new Promise((r) => { const d = dialogo(`<div class="dl"><h2>${esc(t)}</h2><p class="nota">${esc(x)}</p><div class="fin"><button class="b" data-cierra autofocus>Cancelar</button><button class="b ${mal ? "b--ro" : "b--li"}" data-si>${esc(si)}</button></div></div>`); $("[data-si]", d).onclick = () => { d.returnValue = "si"; d.close("si"); }; d.addEventListener("close", () => r(d.returnValue === "si")); });

function grande(k) {
  let i = orden().indexOf(k); const d = dialogo(`<div class="dl"><div class="ve"><img alt=""></div><div class="la"><h2></h2><p class="nota da"></p><label>Qué se ve en la foto<textarea maxlength="180"></textarea><small>Lo leen Google y los lectores de pantalla.</small></label><button class="b" data-po>Usar de portada</button><div class="fin"><button class="b" data-d="-1">Anterior</button><button class="b" data-d="1">Siguiente</button></div><button class="b b--li" data-cierra>Hecho</button></div></div>`, "gr"), t = $("textarea", d);
  const pon = () => { const f = A.fotos[i]; $(".ve img", d).src = mini(f.k, 1280); $("h2", d).textContent = `Foto ${i + 1} de ${A.fotos.length}`; $(".da", d).textContent = f.datos; t.value = f.alt; $("[data-po]", d).disabled = A.portada[0] === f.k; $('[data-d="-1"]', d).disabled = !i; $('[data-d="1"]', d).disabled = i === A.fotos.length - 1; };
  const guarda = async () => { const f = A.fotos[i], v = t.value.trim(); if (!v || v === f.alt) return; f.alt = v; if (await haz("pon_alt", { pagina: A.pagina, foto: f.k, alt: v })) lateral(); };
  const pasa = async (n) => { if (i + n < 0 || i + n >= A.fotos.length) return; const g0 = guarda(); i += n; pon(); await g0; };
  $$("[data-d]", d).forEach((b) => (b.onclick = () => pasa(+b.dataset.d))); $("[data-po]", d).onclick = async () => { await portada(A.fotos[i].k); pon(); };
  d.addEventListener("keydown", (e) => { if (e.target === t) return; if (e.key === "ArrowRight") pasa(1); if (e.key === "ArrowLeft") pasa(-1); }); d.addEventListener("close", async () => { await guarda(); const s = $("#main").scrollTop; await repinta(); $("#main").scrollTop = s; }, { once: true }); pon(); t.focus();
}

function nuevo() { const d = dialogo(`<div class="dl"><h2>¿Qué quieres crear?</h2><div class="elige"><button data-q="p"><strong>Partido de fútbol</strong><span>Ficha con escudos, resultado y fecha.</span></button><button data-q="a"><strong>Álbum</strong><span>Deporte, evento o diseño.</span></button></div><div class="fin"><button class="b" data-cierra>Cancelar</button></div></div>`); $$("[data-q]", d).forEach((b) => (b.onclick = () => { d.close(); b.dataset.q === "p" ? partido() : nuevoAlbum(); })); }
const lista = (id, l) => `<datalist id="${id}">${l.map((x) => `<option value="${esc(x)}">`).join("")}</datalist>`;
const hoy = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

function nuevoAlbum(cat = "fotografia-deportiva") {
  const cs = S.estado.categorias.filter((c) => c.nuevo), d = dialogo(`<form><h2>Nuevo álbum</h2><div class="seg" role="radiogroup" aria-label="Sección">${cs.map((c) => `<label><input type="radio" name="categoria" value="${c.pagina}" ${c.pagina === cat ? "checked" : ""}><span>${({ "fotografia-deportiva": "Deportiva", "fotografia-de-eventos": "Eventos" })[c.pagina] || "Diseño"}</span></label>`).join("")}</div>
<label>Título<input name="titulo" required maxlength="28" autofocus placeholder="Corto: sale en letras enormes"></label><div class="dos fo-s"><label>Lugar<input name="lugar" maxlength="60" list="lu" placeholder="Sala, estadio, playa…"></label><label>Localidad<input name="localidad" maxlength="60" placeholder="Gijón (Asturias)"></label></div><label class="fo-s">Fecha<input type="date" name="fecha" value="${hoy()}"></label><label>Descripción<textarea name="texto" maxlength="160" placeholder="Opcional"></textarea><small class="fo-s">Vacía: salen la fecha y la localidad.</small></label>${lista("lu", S.estado.lugares.map((l) => l[0]))}<p class="err" hidden></p><div class="fin"><button type="button" class="b" data-cierra>Cancelar</button><button class="b b--li">Crear álbum</button></div></form>`), f = $("form", d);
  const cambia = () => { const di = f.categoria.value === "diseno-grafico"; $$(".fo-s", d).forEach((x) => (x.hidden = di)); f.lugar.required = !di; }; f.addEventListener("change", (e) => { cambia(); if (e.target.name === "lugar") { const l = S.estado.lugares.find((x) => x[0] === f.lugar.value); if (l && !f.localidad.value) f.localidad.value = l[1]; } }); cambia();
  f.onsubmit = async (e) => { e.preventDefault(); const q = Object.fromEntries(new FormData(f)); if (q.categoria === "diseno-grafico") q.lugar = q.localidad = q.fecha = ""; envia(d, "nuevo_album", q, "Creando el álbum…"); };
}
async function envia(d, o, q, t) { const b = $(".b--li", d), er = $(".err", d); b.disabled = true; ocupa(t); const r = await P.hace(o, q); libra(); b.disabled = false; if (!r.ok) { er.textContent = r.error; er.hidden = false; return null; } toma(r); S.v = Date.now(); d.close(); if (r.datos.pagina) ve(r.datos.pagina); return r.datos; }

function partido(q) {
  const e = S.estado, [campo, loc] = q ? [q.campo.split(", ")[0], q.campo.split(", ").slice(1).join(", ")] : ["", ""], [comp, jor] = q ? [q.competicion.split(", jornada")[0], (q.competicion.match(/jornada\s*(\d+)/) || [])[1] || ""] : [e.competiciones[0] || "", ""];
  const dom = () => { const t = new Date(hoy() + "T12:00"); t.setDate(t.getDate() - t.getDay()); return t.toISOString().slice(0, 10); };
  const ops = (v) => `<option value="" disabled ${v ? "" : "selected"}>Equipo</option>` + Object.entries(S.estado.equipos).sort((a, b) => a[1].nombre.localeCompare(b[1].nombre)).map(([k, x]) => `<option value="${k}" ${k === v ? "selected" : ""}>${esc(x.nombre)}</option>`).join("") + `<option value="+">Equipo nuevo…</option>`;
  const d = dialogo(`<form><h2>${q ? "Datos del partido" : "Nuevo partido"}</h2><div class="pdm"><div class="eq"><span data-e="local"></span><label>Local<select name="local" required>${ops(q?.local)}</select></label></div><label aria-label="Goles del local"><input type="number" name="g0" min="0" max="99" required value="${q ? q.goles[0] : ""}"></label><label aria-label="Goles del visitante"><input type="number" name="g1" min="0" max="99" required value="${q ? q.goles[1] : ""}"></label><div class="eq"><span data-e="visitante"></span><label>Visitante<select name="visitante" required>${ops(q?.visitante)}</select></label></div></div>
<div class="dos"><label>Fecha<input type="date" name="fecha" required value="${q ? q.fecha : dom()}"></label><label>Jornada<input type="number" name="jornada" min="1" max="99" value="${jor}" placeholder="Opcional"></label></div><label>Competición<input name="competicion" maxlength="44" list="co" value="${esc(comp)}"></label><div class="dos"><label>Campo<input name="campo" required maxlength="40" list="ca" value="${esc(campo)}" placeholder="El Candín"></label><label>Localidad<input name="localidad" maxlength="40" value="${esc(loc)}" placeholder="Tuilla"></label></div>${lista("co", e.competiciones)}${lista("ca", [...new Set(e.campos.map((c) => c.split(", ")[0]))])}<p class="err" hidden></p><div class="fin"><button type="button" class="b" data-cierra>Cancelar</button><button class="b b--li">${q ? "Guardar" : "Crear partido"}</button></div></form>`), f = $("form", d);
  const pon = () => ["local", "visitante"].forEach((l) => ($(`[data-e=${l}]`, d).innerHTML = f[l].value && f[l].value !== "+" ? escudo(f[l].value) : `<i class="esc esc--n"></i>`)); pon();
  f.addEventListener("change", async (ev) => {
    const n = ev.target.name; if (n === "campo") { const c = S.estado.campos.find((x) => x.split(", ")[0] === f.campo.value); if (c && !f.localidad.value) f.localidad.value = c.split(", ").slice(1).join(", "); }
    if ((n === "local" || n === "visitante") && f[n].value === "+") { const k = await equipo(); const v = Object.fromEntries(["local", "visitante"].map((l) => [l, f[l].value === "+" ? k || "" : f[l].value])); for (const l of ["local", "visitante"]) f[l].innerHTML = ops(v[l]).replace(/<option value="" disabled >/, '<option value="" disabled>'); } pon();
  });
  f.onsubmit = (ev) => { ev.preventDefault(); const v = Object.fromEntries(new FormData(f)); envia(d, "partido", { pagina: q?.pagina, local: v.local, visitante: v.visitante, goles: [v.g0, v.g1], fecha: v.fecha, campo: v.campo, localidad: v.localidad, competicion: [v.competicion.trim(), v.jornada && `jornada ${v.jornada}`].filter(Boolean).join(", ") }, q ? "Guardando…" : "Creando el partido…"); };
}
function equipo() {
  return new Promise((listo) => {
    let ruta = "", clave = null; const d = dialogo(`<form><h2>Equipo nuevo</h2><label>Nombre<input name="nombre" required maxlength="30" autofocus placeholder="CD Tuilla"></label><label>Nombre corto<input name="titulo" maxlength="14" placeholder="Tuilla"><small>Sale en el título enorme del partido.</small></label><div class="sue"><i class="esc esc--n"></i><span>Suelta aquí el escudo o <button type="button" class="b" data-e>Elegir archivo</button><br>Mejor PNG con fondo transparente.</span></div><p class="err" hidden></p><div class="fin"><button type="button" class="b" data-cierra>Cancelar</button><button class="b b--li">Guardar equipo</button></div></form>`), f = $("form", d);
    const coge = (r, archivo) => { ruta = r; const s = $(".sue .esc", d), i = document.createElement("img"); i.className = "esc"; if (archivo) { i.src = URL.createObjectURL(archivo); s.replaceWith(i); } else { s.className = "esc esc--n"; s.textContent = "Listo"; } };
    $("[data-e]", d).onclick = async () => { const [r] = await P.elige(true); if (r) coge(r); }; d.suelta = (fs) => coge(P.ruta(fs[0]), fs[0]);
    f.nombre.onchange = () => { if (!f.titulo.value) f.titulo.placeholder = f.nombre.value; };
    f.onsubmit = async (e) => { e.preventDefault(); const r = await envia(d, "equipo", { nombre: f.nombre.value, titulo: f.titulo.value, archivo: ruta }, "Guardando el equipo…"); if (r) { clave = r.clave; if (r.aviso) avisa(r.aviso, { ms: 9000 }); listo(clave); } };
    d.addEventListener("close", () => setTimeout(() => listo(clave), 50));
  });
}

/* ---------- acciones ---------- */
const X = {
  partido: () => partido(), datos: () => partido(A.partido),
  anade: async () => { const r = await P.elige(false); if (r.length) mete(r); },
  quitaAlbum: async () => { const q = A.partido, n = q ? nombreP(q) : A.titulo; if (!(await pregunta(`¿Quitar «${n}»?`, "Se quita de la web al publicar, con sus fotos. Quien tenga la dirección llegará a la sección. Tus originales no se tocan.", "Quitar", true))) return; if (await haz("quita_album", { pagina: A.pagina }, "Quitando…")) { await ve(q ? "fotografia-deportiva/futbol" : ""); avisa("Quitado.", { b: ["Deshacer", () => X.deshace()] }); } },
  deshace: async () => { if (publicando) return; ocupa("Deshaciendo…"); const r = await P.deshace(); libra(); if (!r.ok) return avisa(r.error, { mal: true }); toma(r); S.v = Date.now(); repinta(); },
  previa: () => previa(V.t === "inicio" ? "/" : `/${V.p}/`), publica: () => publicar(), historial: () => historial(),
};
async function mete(rutas) {
  if (publicando) return; if (V.t !== "album") return avisa("Abre primero el álbum donde van las fotos.", { mal: true });
  const p = V.p, r = await haz("anade_fotos", { pagina: p, rutas }, "Preparando fotos…"); if (!r) return; if (V.p === p) { await repinta(); if (r.nuevas) $("#main").scrollTo({ top: 1e6, behavior: "smooth" }); }
  if (r.nuevas) avisa(`${nf(r.nuevas)} ${r.nuevas === 1 ? "añadida" : "añadidas"}${r.repetidas ? `. ${r.repetidas} ya ${r.repetidas === 1 ? "estaba" : "estaban"}` : ""}.`); else if (r.repetidas) avisa("Esas fotos ya están en el álbum."); if (r.fallos.length) avisa(`No se ${r.fallos.length === 1 ? "ha añadido" : "han añadido"}: ${r.fallos.slice(0, 4).join("; ")}${r.fallos.length > 4 ? "…" : ""}`, { mal: true });
}
/* soltar archivos */
let den = 0; const conArchivos = (e) => e.dataTransfer?.types.includes("Files");
addEventListener("dragenter", (e) => { if (!conArchivos(e)) return; e.preventDefault(); den++; const d = $$("dialog[open]").pop(); $("#suelta p").textContent = V.t === "album" ? `Soltar en «${A.partido ? nombreP(A.partido) : A.titulo}»` : "Abre primero un álbum"; $("#suelta").classList.toggle("on", !d); });
addEventListener("dragleave", (e) => { if (conArchivos(e) && --den <= 0) { den = 0; $("#suelta").classList.remove("on"); } });
addEventListener("dragover", (e) => { if (conArchivos(e)) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } });
addEventListener("drop", (e) => { e.preventDefault(); den = 0; $("#suelta").classList.remove("on"); const fs = [...(e.dataTransfer?.files || [])]; if (!fs.length) return; const d = $$("dialog[open]").pop(); if (d) return d.suelta?.(fs); mete(fs.map((f) => P.ruta(f)).filter(Boolean)); });
addEventListener("keydown", (e) => {
  if ($("dialog[open]") || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (S?.deshacer) X.deshace(); return; } if ($("#prev")) { if (e.key === "Escape") $("#prev").remove(); return; } if (V.t !== "album") return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") { e.preventDefault(); orden().forEach((k) => sel.add(k)); pintaSel(); } if (e.key === "Delete" && sel.size) quita(); if (e.key === "Escape" && sel.size) { sel.clear(); pintaSel(); }
  const f = document.activeElement.closest?.(".fo"); if (!f) return; if (e.key === " ") { e.preventDefault(); marca(f.dataset.k, { mas: true }); } if (e.key === "Enter") grande(f.dataset.k);
  const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (m) { const l = $$(".fo"), n = l[l.indexOf(f) + m]; if (n) { e.preventDefault(); n.focus(); } }
});

/* ---------- vista previa ---------- */
function previa(r) {
  $("#prev")?.remove(); const d = document.createElement("div"); d.id = "prev"; d.innerHTML = `<header><button class="b" data-c>Volver al Panel</button><div class="seg"><label><input type="radio" name="tam" value="o" checked><span>Ordenador</span></label><label><input type="radio" name="tam" value="m"><span>Móvil</span></label></div><p class="nota">${S.cambios.length ? "Así quedará al publicar." : "Así está publicada."}</p></header><div class="caja"><iframe title="Vista previa de la web" src="${web(r)}"></iframe></div>`; document.body.append(d);
  const i = $("iframe", d), c = $(".caja", d), mide = () => { const m = $("[name=tam]:checked", d).value === "m", w = m ? 405 : Math.max(1280, c.clientWidth), k = m ? Math.min(1, (c.clientHeight - 24) / 800) : c.clientWidth / w, h = m ? 800 : c.clientHeight / k; Object.assign(i.style, { width: w + "px", height: h + "px", transform: `scale(${k})`, left: (c.clientWidth - w * k) / 2 + "px", top: (c.clientHeight - h * k) / 2 + "px", clipPath: m ? "inset(0 15px 0 0 round 28px)" : "none" }); };
  mide(); const o = new ResizeObserver(mide); o.observe(c); d.addEventListener("change", () => { mide(); i.src = i.src; }); $("[data-c]", d).onclick = () => { o.disconnect(); d.remove(); };
}

/* ---------- publicar ---------- */
async function publicar() {
  if (S.vacios.length) { const p = S.vacios[0]; avisa("Este álbum no tiene fotos. Añádelas o quítalo antes de publicar.", { mal: true }); return ve(p); }
  const n = S.cambios, fotos = n.some((c) => /Nuevo:|\+\d/.test(c.t));
  const d = dialogo(`<div class="dl"><h2>Publicar en la web</h2><ul class="cam">${n.map((c) => `<li>${esc(c.t)}</li>`).join("")}</ul>${fotos ? `<p class="nota">Si se reconoce a alguien, necesitas su permiso. Si es menor, el de sus padres o tutores.</p>` : ""}<div class="fin"><button class="b b--t b--ro" data-de style="margin-right:auto">Descartar todo</button><button class="b" data-cierra>Todavía no</button><button class="b b--li" data-si autofocus>Publicar</button></div></div>`);
  $("[data-de]", d).onclick = async () => { d.close(); if (await pregunta("¿Descartar todos los cambios?", "El Panel vuelve a lo que hay publicado. Esto no se puede deshacer.", "Descartar", true)) { ocupa("Descartando…"); const r = await P.descarta(); libra(); if (!r.ok) return avisa(r.error, { mal: true }); toma(r); ve(""); } };
  $("[data-si]", d).onclick = () => correPub(d, () => P.publica());
}
let pasoF = null; P.al("paso", (x) => pasoF?.(x));
async function correPub(d, f) {
  const ps = [["comprueba", "Comprobar la web"], ["prepara", "Preparar imágenes para compartir"], ["sube", "Subir a GitHub"], ["espera", "Esperar a que la web se actualice"]]; publicando = true; lateral(); sel.clear(); barraSel();
  $(".dl", d).innerHTML = `<h2>Publicando</h2><ul class="pas">${ps.map(([k, t]) => `<li data-k="${k}">${t}</li>`).join("")}</ul><p class="nota">Si se abre una ventana de GitHub, entra con tu cuenta. Solo la primera vez.</p><div class="fin"><button class="b" data-cierra hidden>Seguir trabajando</button></div>`;
  const pon = (k, n) => { const i = ps.findIndex((x) => x[0] === k); $$(".pas li", d).forEach((l, j) => { l.className = j < i ? "ya" : j === i ? "ah" : ""; }); if (k === "sube" && n) $('[data-k="sube"]', d).textContent = `Subir a GitHub · ${n} %`; }; pasoF = (x) => pon(x.k, x.n); d.addEventListener("cancel", (e) => { if (publicando) e.preventDefault(); });
  pon("comprueba"); const r = await f(); pasoF = null; publicando = false;
  if (!r.ok) { lateral(); $(".dl", d).innerHTML = `<h2>No se ha publicado</h2><p>${esc(r.error)}</p><div class="fin">${r.otra ? `<button class="b" data-o>Entrar con otra cuenta</button>` : ""}<button class="b" data-cierra>Cerrar</button>${r.enlace ? `<button class="b b--li" data-en>Dar permiso</button>` : `<button class="b b--li" data-re>Reintentar</button>`}</div>`; $("[data-re]", d)?.addEventListener("click", () => correPub(d, f)); $("[data-en]", d)?.addEventListener("click", () => P.abre(r.enlace)); $("[data-o]", d)?.addEventListener("click", async () => { await P.otraCuenta(); correPub(d, f); }); return; }
  toma(r); if (r.choque) { d.close(); await ve(""); return avisa("La web ha cambiado justo donde tú estabas cambiando. Tu borrador está guardado aparte: pídele a Claude que lo recupere.", { mal: true, ms: 30000 }); }
  if (r.nada) { d.close(); await repinta(); return avisa("No había nada que publicar: la web ya está así."); }
  if (V.p && !S.estado.partidos.some((q) => q.pagina === V.p) && !S.estado.categorias.some((c) => c.albumes.some((a) => a.pagina === V.p))) await ve(""); else await repinta(); pon("espera"); const c = $(".fin [data-cierra]", d); if (c) c.hidden = false; const e = await P.espera(r.publicado.mira), u = e.url;
  if (d.isConnected && d.open) { $(".dl", d).innerHTML = `<h2>${e.tarda ? "Subido" : "Publicado"}</h2><p class="nota">${e.tarda ? "GitHub está tardando más de lo normal. La web se actualizará sola." : "Ya se ve en ramonvisions.github.io. Si alguien la tenía abierta, puede tardar unos 10 minutos en ver lo nuevo."}</p><div class="fin"><button class="b" data-cierra>Cerrar</button><button class="b b--li" data-ab>Abrir la web</button></div>`; $("[data-ab]", d).onclick = () => P.abre(u); } else avisa(e.tarda ? "Subido. GitHub está tardando en actualizar la web." : "Publicado: ya se ve en la web.", { b: ["Abrir", () => P.abre(u)], ms: 15000 });
}
async function historial() {
  const r = await P.historial(); if (!r.ok) return avisa(r.error, { mal: true });
  const d = dialogo(`<div class="dl"><h2>Lo último publicado</h2><ul class="cam">${r.lista.map((x) => `<li><span>${esc(x.texto)}</span><small>${new Date(x.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</small></li>`).join("")}</ul><div class="fin"><button class="b b--ro" data-de style="margin-right:auto">Deshacer la última</button><button class="b" data-cierra>Cerrar</button></div></div>`);
  $("[data-de]", d).onclick = async () => { d.close(); if (await pregunta("¿Deshacer la última publicación?", `«${r.lista[0].texto}». La web vuelve a como estaba antes y se publica.`, "Deshacer y publicar", true)) correPub(dialogo('<div class="dl"></div>'), () => P.revierte()); };
}

/* ---------- arranque ---------- */
async function arranca() {
  $("#intro-t").textContent = "Abriendo…"; $("#intro-b").innerHTML = ""; const r = await P.arranca(); if (!r.ok) { $("#intro-t").textContent = r.error; $("#intro-b").innerHTML = `<button class="b b--li">Reintentar</button> <button class="b">Ver el registro</button>`; const [a, b] = $$("#intro-b .b"); a.onclick = arranca; b.onclick = () => P.registro(); return; }
  toma(r); if (S.estado.app > 1) avisa("Hay una versión más nueva del Panel. Pídesela a Claude.", { ms: 20000 }); $("#intro").hidden = true; $("#app").hidden = false; pinta(); if (r.choque) avisa("La web ha cambiado justo donde tú estabas cambiando. Tu borrador está guardado aparte: pídele a Claude que lo recupere.", { mal: true, ms: 30000 });
}
let uf = Date.now(); P.al("foco", async () => { if (!S || publicando || Date.now() - uf < 12e4 || $("dialog[open]") || $("#prev") || document.activeElement?.dataset?.ed) return; uf = Date.now(); const r = await P.refresca(); if (r.ok) { toma(r); repinta(); } });
arranca();
