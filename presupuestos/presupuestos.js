/* Monta las fichas y la calculadora con lo que pone en tarifas.js. Para cambiar precios no hay que tocar este archivo. */
(function () {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const T = window.TARIFAS, quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* ---------- si tarifas.js tiene un error, se dice dónde ---------- */
function fallo(titulo, lista) { $("#aviso-datos").innerHTML = `<div class="fallo" role="alert"><b>${esc(titulo)}</b><ul>${lista.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>`; }
if (!T) {
  const f = window.FALLO;
  fallo("No se pueden leer las tarifas", [f ? `Hay un error en tarifas.js, en la línea ${f.linea} o en la anterior. Suele ser una coma o unas comillas que faltan (${f.texto}).` : "No se ha podido cargar tarifas.js. Recarga la página."]);
  $("#calculadora").hidden = $("#condiciones").hidden = true; return;
}
const G = T.general, EX = T.extras, CATS = T.categorias, SV = {};
const fallos = [];
CATS.forEach((c) => c.servicios.forEach((s) => {
  if (SV[s.id]) fallos.push(`El id «${s.id}» está repetido. Ponle otro a «${s.nombre}».`);
  SV[s.id] = { s, c, op: Object.fromEntries(s.opciones.map((o) => [o.id, o])) };
  s.opciones.forEach((o) => {
    if (typeof o.precio !== "number") fallos.push(`El precio de «${s.nombre}, ${o.nombre}» no es un número.`);
    (o.packs || []).forEach((p) => { if (typeof p.total !== "number" || typeof p.n !== "number") fallos.push(`Un pack de «${s.nombre}, ${o.nombre}» no tiene bien la cantidad o el total.`); else if (p.total >= p.n * o.precio) fallos.push(`El pack de ${p.n} de «${s.nombre}, ${o.nombre}» no sale más barato que por separado.`); });
  });
  s.extras = (s.extras || []).filter((e) => EX[e] || (fallos.push(`«${s.nombre}» usa el extra «${e}», que no existe.`), false));
}));
if (fallos.length) fallo("Revisa tarifas.js", fallos);

/* ---------- formatos ---------- */
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const cifra = (n) => r2(n).toLocaleString("es-ES", { minimumFractionDigits: Number.isInteger(r2(n)) ? 0 : 2, maximumFractionDigits: 2, useGrouping: "always" });
const eur = (n) => cifra(n) + "\u00a0€";
const plural = (u) => /ón$/.test(u) ? u.replace(/ón$/, "ones") : /imagen$/.test(u) ? "imágenes" : /y$/.test(u) ? u.replace(/y$/, "ies") : /[aeiou]$/.test(u) ? u + "s" : u + "es";
const uds = (n, u) => `${cifra(n)} ${n === 1 ? u : plural(u)}`;
const fecha = (d) => d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
const reservas = Object.fromEntries(CATS.map((c) => [c.id, c.reserva]));
const llaves = (t) => t.replace(/\{([\w.]+)\}/g, (m, r) => { const v = r.split(".").reduce((o, k) => o == null ? o : o[k], { ...G, extras: EX, reserva: reservas }); return v == null ? m : typeof v === "number" ? cifra(v) : v; });

/* ---------- cálculo ---------- */
/* precio de n unidades: aplica solo el pack que mejor sale, también si falta poco para llegar a él */
function coste(o, n) {
  let total = n * o.precio, pack = null;
  for (const p of o.packs || []) { const t = n >= p.n ? n * p.total / p.n : p.total; if (t < total - .001) { total = t; pack = p; } }
  return { total: r2(total), pack };
}
const dtoMeses = (m) => G.duracion.reduce((d, x) => m >= x.meses ? x.dto : d, 0);
const minMeses = Math.min(...G.duracion.map((d) => d.meses));
const CERRADOS = ["pack", "bono", "lote"];
const viajesDe = (o, n) => o.viajes ? o.viajes * (o.mensual ? 1 : n) : ["hora", "foto", "mes"].includes(o.unidad) || /4 equipos/.test((coste(o, n).pack || {}).nombre || "") ? 1 : n;
const viaja = (sv, o) => sv.c.desplazamiento || o.viajes;
function calcula(l) {
  const sv = SV[l.serv], o = sv && sv.op[l.op]; if (!o) return null;
  const meses = l.meses || (o.mensual ? minMeses : 0), b = coste(o, l.cant), ex = [];
  let prod = b.total;
  for (const k in l.extras || {}) { const e = EX[k], n = l.extras[k]; if (!e || !n) continue; const t = e.porcentaje ? r2(b.total * e.porcentaje / 100) : r2(e.precio * n); ex.push({ e, n, t }); prod += t; }
  const u = l.urg && !sv.s.sinUrgencia && !meses ? G.urgencia[sv.c.urgencia].find((x) => x.id === l.urg) : null;
  const urg = u ? r2(prod * u.recargo / 100) : 0;
  const km = viaja(sv, o) ? Math.max(0, (l.km || 0) - G.km.incluidos) : 0, viajes = l.viajes || viajesDe(o, l.cant);
  const viaje = r2(km * 2 * G.km.precio * viajes), dto = meses ? r2(prod * dtoMeses(meses) / 100) : 0;
  return { l, sv, s: sv.s, c: sv.c, o, meses, pack: b.pack, base: b.total, ex, u, urg, viaje, viajes, dto, total: r2(prod + urg + viaje - dto), rebajable: !meses && !b.pack && !CERRADOS.includes(o.unidad) ? prod + urg : 0 };
}
function totales() {
  const L = P.lineas.map(calcula).filter(Boolean), aj = [];
  let unico = 0, mes = 0, res = 0;
  L.forEach((x) => { if (x.meses) mes += x.total; else { unico += x.total; res += x.total * x.c.reserva / 100; } });
  CATS.filter((c) => c.minimo).forEach((c) => { const t = L.filter((x) => x.c === c && !x.meses).reduce((a, x) => a + x.total, 0); if (t > 0 && t < c.minimo) { const d = r2(c.minimo - t); aj.push({ n: `Hasta el pedido mínimo de ${cifra(c.minimo)} €`, t: d }); unico += d; res += d * c.reserva / 100; } });
  const reb = P.habitual ? r2(L.reduce((a, x) => a + x.rebajable, 0) * G.clienteHabitual / 100) : 0;
  if (reb) { aj.push({ n: `Cliente habitual, −${G.clienteHabitual} %`, t: -reb }); res -= reb * (res / (unico || 1)); unico -= reb; }
  const k = P.iva ? 1 + G.iva / 100 : 1;
  return { L, aj, unico: r2(unico), mes: r2(mes), iva: P.iva ? { unico: r2(unico * (k - 1)), mes: r2(mes * (k - 1)) } : null, tUnico: r2(r2(unico) * k), tMes: r2(r2(mes) * k), reserva: Math.round(res * k) };
}

/* ---------- el presupuesto se guarda en este dispositivo ---------- */
const CLAVE = "rv-presupuesto";
let P = { lineas: [], cliente: "", habitual: false, iva: false };
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && Array.isArray(g.lineas)) P = { ...P, ...g, lineas: g.lineas.filter((l) => calcula(l)) }; } catch {}
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(P)); } catch {} };
const di = (t) => { $("#voz").textContent = ""; setTimeout(() => $("#voz").textContent = t, 40); };

/* ---------- iconos ---------- */
const IC = {
  balon: '<circle cx="12" cy="12" r="9"/><path d="m12 8.200 3.600 2.600-1.400 4.200H9.800l-1.400-4.200zM12 3v5.200M20.500 9.500l-4.900 1.300M17.300 19l-3.100-4M6.700 19l3.100-4M3.500 9.500l4.900 1.300"/>',
  cono: '<path d="M10 4h4l4.500 15.500h-13zM8.400 9.500h7.200M6.900 14.500h10.200M3 19.500h18"/>',
  equipo: '<circle cx="9" cy="8" r="3.300"/><path d="M3 19.500c0-3.400 2.700-5.700 6-5.700s6 2.300 6 5.700M15.500 5a3.300 3.300 0 0 1 0 6M17.600 14.200c2 .8 3.400 2.700 3.400 5.300"/>',
  evento: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M8.500 21h7"/>',
  persona: '<circle cx="12" cy="8" r="3.800"/><path d="M5 20c0-3.900 3.100-6.500 7-6.500s7 2.600 7 6.500"/>',
  trofeo: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H4c0 3 1.200 4.700 3.300 5M17 5.500h3c0 3-1.200 4.700-3.300 5M12 14v6M8 20.500h8"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  gota: '<path d="M12 3.500c3.500 4 6 7 6 10.700a6 6 0 0 1-12 0c0-3.700 2.500-6.700 6-10.700z"/>',
  varita: '<path d="M4.500 19.500 14 10M15 3.500v4M13 5.500h4M19.500 11v3.500M17.800 12.800h3.500"/>',
  capas: '<path d="m12 3.500 9 4.500-9 4.500L3 8zM3.500 12.300 12 16.500l8.500-4.200M3.500 16.300l8.500 4.200 8.500-4.200"/>',
  silbato: '<circle cx="15" cy="14" r="5.500"/><path d="M15 8.500H3V13h6.600M18 4.500 17 7"/>',
  paleta: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1.100 1.600-2.300-.5-1.500.4-2.700 2-2.700h1.900c1.800 0 3-1.300 3-3.200 0-4.900-3.800-8.800-8.500-8.800z"/><path d="M8 11.500v.01M11 7.800v.01M15.500 8.500v.01" stroke-width="2.400"/>',
  cartel: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.500 7h7v5.500h-7zM8.500 16h7M8.500 18.300h4"/>',
  fichaje: '<circle cx="10" cy="8" r="3.600"/><path d="M3.500 20c0-3.700 2.900-6.200 6.500-6.200 1.200 0 2.300.3 3.200.7M18 14v6M15 17h6"/>',
  marcador: '<rect x="3" y="5.500" width="18" height="13" rx="2"/><path d="M12 5.500v13M6.500 9.500h1.300v5M15.300 9.500h2.400v5h-2.400z"/>',
  megafono: '<path d="M4 10v4h3l9 4.500v-13L7 10zM19 9.500c1 1.400 1 3.600 0 5M7.500 14.300 9 20h2.500l-1.200-4"/>',
  entrada: '<path d="M3.500 7h17v3.300a1.700 1.700 0 0 0 0 3.400V17h-17v-3.300a1.700 1.700 0 0 0 0-3.400zM14.500 7.500v1.300M14.500 11.300v1.400M14.500 15.200v1.300"/>',
  escudo: '<path d="M12 3 19.500 5.500v6c0 4.500-3.200 7.700-7.500 9.500-4.300-1.800-7.500-5-7.500-9.500v-6zM12 3v18"/>',
  calendario: '<rect x="3.500" y="5" width="17" height="15.500" rx="2"/><path d="M3.500 9.800h17M8 3v4M16 3v4"/>',
  imagen: '<rect x="3.500" y="3.500" width="17" height="17" rx="3"/><circle cx="9" cy="9" r="1.700"/><path d="m4 17.500 4.800-4.500 3.700 3.300 3-2.600 4.500 4"/>',
  movil: '<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M10.500 18.500h3"/>',
  carrusel: '<rect x="3" y="5.500" width="11" height="13" rx="2"/><path d="M17.300 7v10M20.700 8.500v7"/>',
  play: '<rect x="2.500" y="5" width="19" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  nota: '<path d="M14 3v11.500a3.500 3.500 0 1 1-3.500-3.500M14 3c.4 2.600 2 4.400 5 4.700"/>',
  marca: '<path d="m12 3 5 8.500-3 6.500h-4l-3-6.500zM12 3v7.500M9.500 21h5"/><circle cx="12" cy="12" r="1.400"/>',
  formatos: '<rect x="3.500" y="4" width="9.500" height="7" rx="1.500"/><rect x="3.500" y="14" width="7" height="6.500" rx="1.500"/><rect x="16" y="8" width="5" height="12.500" rx="1.500"/>',
  mas: '<path d="M12 5.500v13M5.500 12h13"/>', menos: '<path d="M5.500 12h13"/>', si: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', abre: '<path d="m6 9.500 6 6 6-6"/>',
  copiar: '<rect x="8" y="8" width="12.500" height="12.500" rx="2.500"/><path d="M16 8V6a2.500 2.500 0 0 0-2.500-2.500H6A2.500 2.500 0 0 0 3.500 6v7.500A2.500 2.500 0 0 0 6 16h2"/>',
  compartir: '<circle cx="17.500" cy="5.500" r="2.700"/><circle cx="6.500" cy="12" r="2.700"/><circle cx="17.500" cy="18.500" r="2.700"/><path d="m8.900 10.600 6.200-3.700M8.900 13.400l6.200 3.700"/>',
  enviar: '<path d="M21 3 10.500 13.500M21 3l-6.500 18-4-7.500L3 9.500z"/>', pdf: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M12.500 11.500v6M10 15l2.500 2.500L15 15"/>',
};
const ico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.imagen}</svg>`;

/* ---------- fichas ---------- */
const may = (t) => t[0].toUpperCase() + t.slice(1);
const nPack = (o, p) => p.nombre || `${cifra(p.n)} ${plural(o.unidad)}`;
const fila = (s, o) => {
  const min = o.minimo || 1, u = o.unidad === "mes" ? "al mes" : ["pack", "bono", "proyecto", "torneo", "reportaje"].includes(o.unidad) ? "precio cerrado" : "por " + o.unidad;
  return `<li><p class="pr__n">${esc(o.nombre)}<small>${[o.tiempo, o.entrega].filter(Boolean).map((t) => esc(may(t))).join(". ")}</small></p><p class="pr__p">${eur(o.precio)}<small>${esc(u)}</small></p>${mas(s, o, min, o.nombre)}</li>` +
    (o.packs || []).map((p) => `<li class="pk"><p class="pr__n">${esc(nPack(o, p))}<small>${eur(p.total / p.n)} por ${esc(o.unidad)}${p.entrega ? ". " + esc(p.entrega) : ""}</small></p><p class="pr__p">${eur(p.total)}</p>${mas(s, o, p.n, nPack(o, p))}</li>`).join("");
};
const mas = (s, o, n, t) => `<button class="mas" type="button" data-mas="${s.id}|${o.id}|${n}" aria-label="Añadir al presupuesto: ${esc(s.nombre)}, ${esc(t)}">${ico("mas")}</button>`;
const ficha = (s, c) => `<article class="fi" id="s-${s.id}" data-t="${esc(llano([s.nombre, s.texto, c.nombre, ...s.opciones.map((o) => o.nombre + " " + o.entrega)].join(" ")))}">
<div class="fi__c"><h3>${esc(s.nombre)}</h3>${ico(s.icono)}<p>${esc(s.texto)}</p></div>
<ul class="pr">${s.opciones.map((o) => fila(s, o)).join("")}</ul>
<ul class="inc" aria-label="Incluye">${s.incluye.map((i) => `<li>${ico("si")}${esc(i)}</li>`).join("")}</ul>
<details><summary><span>Extras y condiciones</span><span>${/^\d/.test(s.plazo) ? "Entrega en " + esc(s.plazo) : esc(s.plazo[0].toUpperCase() + s.plazo.slice(1))}</span>${ico("abre")}</summary><div class="det">
${s.extras.length ? `<div><h4>Extras</h4><ul>${s.extras.map((k) => { const e = EX[k]; return `<li class="ex"><span>${esc(e.nombre)}</span><b>${e.porcentaje ? `+${e.porcentaje}\u00a0%` : "+" + eur(e.precio)}</b></li>`; }).join("")}</ul></div>` : ""}
<div><h4>Condiciones</h4><ul>${(s.condiciones || []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div></div></details></article>`;
const llano = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

$("#fichas").innerHTML = CATS.map((c) => `<section class="sec" id="${c.id}" aria-labelledby="t-${c.id}"><div class="sec__t"><h2 id="t-${c.id}">${esc(c.nombre)}.</h2><p>${esc(c.texto)}</p></div><div class="fichas">${c.servicios.map((s) => ficha(s, c)).join("")}</div></section>`).join("");
$(".nav").innerHTML = CATS.map((c) => `<a href="#${c.id}">${esc(c.corto || c.nombre)}</a>`).join("") + '<a href="#condiciones">Condiciones</a><a href="#calculadora">Calculadora</a>';
$("#lista-cond").innerHTML = T.condiciones.map((c) => `<div><dt>${esc(c.nombre)}</dt><dd class="va">${esc(llaves(c.valor))}</dd><dd class="te">${esc(llaves(c.texto))}<small>${esc(llaves(c.porque))}</small></dd></div>`).join("");
$("#revisado").textContent = "Precios revisados el " + fecha(new Date(G.actualizado + "T12:00")) + ", sin impuestos.";

/* en dos columnas, cada ficha ocupa su alto real y no quedan huecos dentro */
const dos = matchMedia("(min-width:861px)");
const mide = (f) => { f.style.gridRowEnd = dos.matches ? "span " + Math.ceil(f.offsetHeight + parseFloat(getComputedStyle(f.parentNode).columnGap)) : ""; };
const RO = new ResizeObserver((es) => es.forEach((e) => mide(e.target)));
const coloca = () => { $$(".fichas").forEach((g) => g.classList.toggle("mu", dos.matches)); $$(".fi").forEach(mide); };
$$(".fi").forEach((f) => RO.observe(f)); dos.addEventListener("change", coloca); coloca();

/* buscador */
$("#busca").addEventListener("input", (e) => {
  const q = llano(e.target.value.trim()).split(/\s+/).filter(Boolean).map((w) => w.length > 4 ? w.replace(/(es|s)$/, "") : w); let n = 0;
  $$(".sec").forEach((sec) => { let v = 0; $$(".fi", sec).forEach((f) => { const si = q.every((w) => f.dataset.t.includes(w)); f.hidden = !si; v += si; }); sec.hidden = !v; n += v; });
  const na = $(".nada"); na.hidden = !!n; if (!n) na.innerHTML = `Ningún servicio coincide con «${esc(e.target.value.trim())}». <button type="button" id="todos">Ver todos</button>`;
});
$("#busca").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); const f = $(".fi:not([hidden])"); e.target.blur(); f && f.scrollIntoView({ block: "center" }); } });

/* ---------- calculadora: el formulario ---------- */
const nueva = (serv, op, cant) => { const sv = SV[serv], o = op ? sv.op[op] : sv.s.opciones[0]; return { serv, op: o.id, cant: cant || o.minimo || 1, km: 0, viajes: 0, extras: {}, urg: "", meses: o.mensual ? minMeses : 0 }; };
const REDES = CATS.find((c) => c.servicios.some((s) => s.opciones.some((o) => o.mensual)));
const PACKS = REDES ? REDES.servicios.flatMap((s) => s.opciones.filter((o) => o.mensual).map((o) => ({ s, o }))).reverse() : [];
const PIEZAS = REDES ? REDES.servicios.flatMap((s) => s.opciones.filter((o) => !o.mensual).map((o) => ({ s, o, k: s.id + "|" + o.id }))) : [];
let cat = CATS[0].id, F = nueva(CATS[0].servicios[0].id), edita = -1;
let M = { modo: "puntual", pack: PACKS[0] ? PACKS[0].s.id + "|" + PACKS[0].o.id : "libre", n: {}, meses: minMeses, urg: "", km: 0 };

const paso = (k, v, min, max, t) => `<div class="st"><button type="button" data-p="${k}" data-d="-1" ${v <= min ? "disabled" : ""} aria-label="Quitar uno: ${esc(t)}">${ico("menos")}</button><input id="i-${k.replace(/\W/g, "_")}" data-n="${k}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${v}"><button type="button" data-p="${k}" data-d="1" ${v >= max ? "disabled" : ""} aria-label="Añadir uno: ${esc(t)}">${ico("mas")}</button></div>`;
const cuenta = (k, v, min, max, t, d) => `<div class="cu"><label for="i-${k.replace(/\W/g, "_")}">${esc(t)}${d ? `<small>${d}</small>` : ""}</label>${paso(k, v, min, max, t)}</div>`;
const inter = (k, v, t, d) => `<div class="cu"><span class="cu__i" id="l-${k}">${esc(t)}${d ? `<small>${d}</small>` : ""}</span><button class="sw" type="button" role="switch" aria-checked="${!!v}" aria-labelledby="l-${k}" data-sw="${k}"></button></div>`;
const segm = (k, v, ops) => `<div class="seg">${ops.map(([id, t]) => `<button type="button" data-v="${k}" data-x="${id}" aria-pressed="${v === id}">${esc(t)}</button>`).join("")}</div>`;
const urgencia = (c, v) => { const u = G.urgencia[c.urgencia]; return `<div class="gr"><h3>Plazo</h3>${segm("urg", v, [["", "Normal"], ...u.map((x) => [x.id, `${x.nombre} +${x.recargo} %`])])}</div>`; };
const meses = (v) => cuenta("meses", v, minMeses, 24, "Meses", G.duracion.filter((d) => d.dto).map((d) => `−${d.dto} % desde ${d.meses} meses`).join(", "));
const kms = (sv, o, l) => !viaja(sv, o) ? "" : `<div class="gr"><h3>Desplazamiento</h3><div>${cuenta("km", l.km || 0, 0, 900, `Kilómetros de ida desde ${G.salida}`, `Los primeros ${G.km.incluidos} no se cobran`)}${l.km > G.km.incluidos ? cuenta("viajes", l.viajes || viajesDe(o, l.cant), 1, 60, "Viajes", o.mensual ? "al mes, ida y vuelta" : "ida y vuelta") : ""}</div></div>`;

function pinta() {
  const foco = document.activeElement && $("#mesa").contains(document.activeElement) ? document.activeElement : null;
  const clave = foco && ["p", "d", "n", "v", "x", "sw", "s", "o", "c", "add"].filter((k) => foco.dataset[k] != null).map((k) => `[data-${k}="${CSS.escape(foco.dataset[k])}"]`).join("");
  const c = CATS.find((x) => x.id === cat), compon = c === REDES && edita < 0; let h = "";
  if (edita < 0) h += `<div class="seg" role="group" aria-label="Tipo de trabajo">${CATS.map((x) => `<button type="button" data-c="${x.id}" aria-pressed="${x.id === cat}">${esc(x.corto || x.nombre)}</button>`).join("")}</div>`;
  if (compon) {
    h += `<div class="gr"><h3>Contratación</h3>${segm("modo", M.modo, [["puntual", "Puntual"], ["mensual", "Todos los meses"]])}</div>`;
    const libre = M.modo === "puntual" || M.pack === "libre";
    if (M.modo === "mensual") h += `<div class="gr"><h3>Cuota</h3><div class="fil">${PACKS.map(({ s, o }) => `<button type="button" data-v="pack" data-x="${s.id}|${o.id}" aria-pressed="${M.pack === s.id + "|" + o.id}"><b>${esc(o.nombre)}</b><small>${esc(may(o.entrega))}</small><i>${eur(o.precio)}</i></button>`).join("")}<button type="button" data-v="pack" data-x="libre" aria-pressed="${libre}"><b>A medida</b><small>Elige cuántas piezas al mes</small></button></div></div>`;
    if (libre) h += `<div class="gr"><h3>${M.modo === "mensual" ? "Piezas al mes" : "Piezas"}</h3><div>${PIEZAS.filter(({ o }) => M.modo === "puntual" || o.unidad !== "proyecto").map(({ s, o, k }) => cuenta("z:" + k, M.n[k] || 0, 0, 99, s.opciones.length > 1 ? `${s.nombre}: ${o.nombre.toLowerCase()}` : s.nombre, `${eur(o.precio)} por ${esc(o.unidad)}${o.packs ? `, desde ${cifra(o.packs[0].n)} a ${eur(o.packs[0].total / o.packs[0].n)}` : ""}`)).join("")}</div></div>`;
    if (M.modo === "mensual") { h += `<div>${meses(M.meses)}</div>`; if (!libre) { const [s, o] = M.pack.split("|"); h += kms(SV[s], SV[s].op[o], M); } else h += pista(); }
    else h += urgencia(c, M.urg);
  } else {
    const sv = SV[F.serv], s = sv.s, o = sv.op[F.op];
    h += `<div class="gr"><h3>Trabajo</h3><div class="ops">${c.servicios.map((x) => `<button class="op" type="button" data-s="${x.id}" aria-pressed="${x.id === F.serv}">${ico(x.icono)}${esc(x.nombre)}</button>`).join("")}</div></div>`;
    h += `<div class="gr"><h3>Modalidad</h3><div class="fil">${s.opciones.map((x) => `<button type="button" data-o="${x.id}" aria-pressed="${x.id === F.op}"><b>${esc(x.nombre)}</b><small>${esc(may(x.tiempo))}</small><i>${eur(x.precio)}</i></button>`).join("")}</div></div>`;
    const u = o.unidad, tc = { hora: "Duración, en horas", foto: "Número de fotos" }[u] || (u === "pack" || u === "bono" || u === "proyecto" ? "Cantidad" : "Número de " + plural(u));
    h += "<div>" + (F.meses || o.mensual ? (o.mensual ? "" : cuenta("cant", F.cant, 1, 99, tc + " al mes")) + meses(F.meses) : cuenta("cant", F.cant, o.minimo || 1, 5000, tc, pistaPack(o, F.cant))) + "</div>";
    if (s.extras.length) h += `<div class="gr"><h3>Extras, en total</h3><div>${s.extras.map((k) => { const e = EX[k]; return e.porcentaje ? inter("x:" + k, F.extras[k], e.nombre, `${esc(e.detalle)}, +${e.porcentaje} %`) : cuenta("x:" + k, F.extras[k] || 0, 0, 200, e.nombre, `${esc(e.detalle)}, ${eur(e.precio)}`); }).join("")}</div></div>`;
    h += kms(sv, o, F);
    if (!s.sinUrgencia && !F.meses) h += urgencia(sv.c, F.urg);
  }
  const t = previo();
  h += `<div class="da">${edita >= 0 ? '<button class="b" type="button" data-add="no">Cancelar</button>' : ""}<button class="b b--li" type="button" data-add="si" ${t.n ? "" : "disabled"}><span>${edita >= 0 ? "Guardar cambios" : "Añadir al presupuesto"}</span><b>${t.texto}</b></button></div>`;
  $("#mesa").innerHTML = h;
  if (clave) { const f = $(clave, $("#mesa")); if (f) { if (f.disabled) { const i = $("input", f.parentNode); i ? i.focus({ preventScroll: true }) : 0; } else f.focus({ preventScroll: true }); } }
}
/* avisa cuando una unidad más, o el pack siguiente, sale mejor */
function pistaPack(o, n) {
  const b = coste(o, n);
  if (b.pack) return n >= b.pack.n ? `Precio de pack: ${eur(b.total / n)} por ${esc(o.unidad)}` : `Sale mejor cobrar ${esc(nPack(o, b.pack))}: ${eur(b.pack.total)}`;
  const p = (o.packs || []).find((x) => x.n > n); return p ? `Con ${cifra(p.n)}, ${eur(p.total / p.n)} por ${esc(o.unidad)}` : "";
}
const piezas = () => PIEZAS.filter(({ o, k }) => M.n[k] && (M.modo === "puntual" || o.unidad !== "proyecto"));
function lineasForm() {
  if (edita >= 0 || cat !== (REDES && REDES.id)) return [F];
  if (M.modo === "mensual" && M.pack !== "libre") { const [s, o] = M.pack.split("|"); return [{ ...nueva(s, o), meses: M.meses, km: M.km, viajes: M.viajes || 0 }]; }
  return piezas().map(({ s, o, k }) => ({ ...nueva(s.id, o.id, Math.max(M.n[k], o.minimo || 1)), meses: M.modo === "mensual" ? M.meses : 0, urg: M.modo === "puntual" ? M.urg : "" }));
}
function previo() { const L = lineasForm().map(calcula), t = L.reduce((a, x) => a + x.total, 0); return { n: L.length, t, texto: L.length ? eur(t) + (L[0].meses ? "/mes" : "") : "0\u00a0€" }; }
function pista() {
  const Z = piezas(); if (!Z.length) return "";
  const suma = previo().t, q = {}; Z.forEach(({ s, k }) => q[s.id] = (q[s.id] || 0) + M.n[k]); if (M.n["carrusel|largo"]) return "";
  const m = PACKS.filter(({ o }) => o.contiene && Object.keys(q).every((k) => (o.contiene[k] || 0) >= q[k]) && o.precio * (1 - dtoMeses(M.meses) / 100) <= suma).sort((a, b) => a.o.precio - b.o.precio)[0];
  return m ? `<p class="pista"><span>La cuota ${esc(m.o.nombre)} ya incluye todo esto por ${eur(m.o.precio)} al mes.</span><button type="button" data-v="pack" data-x="${m.s.id}|${m.o.id}">Usar ${esc(m.o.nombre)}</button></p>` : "";
}
function pon(k, v) {
  const D = cat === (REDES && REDES.id) && edita < 0 ? M : F;
  if (k[0] === "z") v ? M.n[k.slice(2)] = v : delete M.n[k.slice(2)];
  else if (k[0] === "x") v ? F.extras[k.slice(2)] = v : delete F.extras[k.slice(2)];
  else { D[k] = v; if (k === "cant" || k === "km") D.viajes = 0; }
}
const mesa = $("#mesa");
mesa.addEventListener("submit", (e) => e.preventDefault());
mesa.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.add) return d.add === "si" ? mete() : (edita = -1, cat = SV[F.serv].c.id, F = nueva(SV[F.serv].c.servicios[0].id), pinta(), hoja());
  if (d.c) { cat = d.c; if (SV[F.serv].c.id !== cat) F = nueva(CATS.find((c) => c.id === cat).servicios[0].id); }
  else if (d.s) { const km = F.km; F = nueva(d.s); F.km = km; }
  else if (d.o) { const a = F; F = { ...nueva(a.serv, d.o), km: a.km, extras: a.extras, urg: a.urg }; }
  else if (d.sw) pon(d.sw, $(`[data-sw="${CSS.escape(d.sw)}"]`).getAttribute("aria-checked") !== "true" ? 1 : 0);
  else if (d.v) { (cat === (REDES && REDES.id) && edita < 0 ? M : F)[d.v] = d.x; }
  else if (d.p) { const i = $(`[data-n="${CSS.escape(d.p)}"]`), sube = d.p === "km" ? 5 : 1; pon(d.p, Math.min(+i.max, Math.max(+i.min, (+i.value || 0) + d.d * sube))); }
  else return;
  pinta();
});
/* al escribir una cantidad solo cambia el precio; al salir del campo se repasa el formulario entero */
mesa.addEventListener("input", (e) => { const i = e.target; if (!i.dataset.n) return; pon(i.dataset.n, Math.min(+i.max, Math.max(+i.min, Math.floor(+i.value || 0)))); const t = previo(), b = $(".da .b--li", mesa); $("b", b).textContent = t.texto; b.disabled = !t.n; });
mesa.addEventListener("change", (e) => { if (e.target.dataset.n) setTimeout(pinta); });
mesa.addEventListener("focusin", (e) => { if (e.target.dataset.n) e.target.select(); });
mesa.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.dataset.n) { e.preventDefault(); e.target.blur(); } });

function mete() {
  const L = lineasForm().map((l) => JSON.parse(JSON.stringify(l))); if (!L.length) return;
  if (edita >= 0) { P.lineas[edita] = L[0]; edita = -1; cat = SV[L[0].serv].c.id; } else P.lineas.push(...L);
  F = nueva(SV[F.serv].s.id); M.n = {}; M.urg = ""; guarda(); pinta(); hoja();
  di("Presupuesto actualizado: " + resumen());
  if (innerWidth < 1021) $("#hoja").scrollIntoView({ block: "start", behavior: quieto ? "auto" : "smooth" });
}
$("#fichas").addEventListener("click", (e) => {
  const b = e.target.closest("[data-mas]"); if (!b) return; const [s, o, n] = b.dataset.mas.split("|");
  const ya = P.lineas.find((l) => l.serv === s && l.op === o && !l.urg && !l.km && !Object.keys(l.extras || {}).length);
  if (ya && !SV[s].op[o].mensual) ya.cant += +n; else if (!ya) P.lineas.push(nueva(s, o, +n));
  guarda(); hoja(); di("Añadido. " + resumen());
  b.classList.add("ok"); b.innerHTML = ico("si"); clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("ok"); b.innerHTML = ico("mas"); }, 1300);
});

/* ---------- la hoja ---------- */
const titulo = (x) => x.s.nombre + (x.s.opciones.length > 1 || x.o.nombre !== x.s.nombre ? ": " + x.o.nombre[0].toLowerCase() + x.o.nombre.slice(1) : "");
function detalle(x) {
  const { l, o, pack } = x, d = [], cerrado = ["pack", "bono", "proyecto"].includes(o.unidad);
  if (o.mensual) d.push(`Cada mes: ${o.entrega}`);
  else {
    const exacto = pack && pack.n === l.cant && pack.entrega;
    d.push((cerrado && l.cant === 1 ? "" : uds(l.cant, o.unidad) + (x.meses ? " al mes" : "") + ", ") + (exacto || o.entrega.replace(/^1 /, "") + (l.cant > 1 && !/^(JPG|hasta|según|1 )|por hora/.test(o.entrega) ? ` por ${o.unidad}` : "")));
    if (pack) d.push(l.cant >= pack.n ? `Precio de pack: ${eur(x.base / l.cant)} por ${o.unidad}` : `Precio cerrado de ${nPack(o, pack)}`);
  }
  if (x.meses) d.push(`Durante ${x.meses} meses${x.dto ? `, con un ${dtoMeses(x.meses)} % menos` : ""}`);
  x.ex.forEach(({ e, n, t }) => d.push(`${e.nombre}${n > 1 ? ` × ${n}` : ""}: ${eur(t)}`));
  if (x.viaje) d.push(`Desplazamiento, ${cifra(l.km)} km${x.viajes > 1 ? ` × ${x.viajes} viajes` : ""}${x.meses ? " al mes" : ""}: ${eur(x.viaje)}`);
  if (x.u) d.push(`Entrega ${x.u.nombre[0].toLowerCase() + x.u.nombre.slice(1)}: ${eur(x.urg)}`);
  else if (/^entrega/.test(x.s.plazo)) d.push(x.s.plazo); else d.push(`Entrega: ${x.s.plazo}${/^(de )?\d.*días?$/.test(x.s.plazo) ? " laborables" : ""}`);
  return d.map(may);
}
const resumen = () => { const t = totales(), n = t.L.length; return `${n} ${n === 1 ? "trabajo" : "trabajos"}, ` + [t.unico ? eur(t.tUnico) : "", t.mes ? eur(t.tMes) + " al mes" : ""].filter(Boolean).join(" y "); };
function letra(t) {
  const d = [P.iva ? `IVA del ${G.iva} % incluido.` : "Impuestos no incluidos."];
  if (t.unico) d.push(`Para reservar: ${eur(t.reserva)}. El resto, ${eur(t.tUnico - t.reserva)}, ${t.L.every((x) => x.meses || x.c.urgencia === "diseno") ? "antes de recibir los archivos finales" : "al entregar"}.`);
  if (t.mes) d.push("La cuota se paga por adelantado, los 5 primeros días de cada mes.");
  const fo = t.L.some((x) => x.c.urgencia === "foto"), di = t.L.some((x) => x.c.urgencia === "diseno");
  d.push(fo && di ? "Incluye una ronda de ajustes en las fotos y dos de cambios en los diseños." : di ? "Incluye dos rondas de cambios." : "Incluye una ronda de ajustes.");
  d.push(`Válido hasta el ${fecha(new Date(Date.now() + G.validez * 864e5))}.`);
  return d;
}
let antes = [0, 0];
function hoja() {
  const t = totales(), H = $("#hoja"), foco = document.activeElement === $("#cliente");
  const cab = `<div class="hoja__c"><img src="/assets/logo-negro-720.webp" alt="ramonvisions" width="180" height="55"><p>Presupuesto<br>${fecha(new Date())}</p></div>`;
  if (!t.L.length) H.innerHTML = cab + `<p class="vacia">Aquí aparecerá el presupuesto.<small>Añade un trabajo desde la calculadora, o con el botón + de cualquier ficha.</small></p>`;
  else {
    if (!foco) H.innerHTML = cab + `<p class="para"><label for="cliente">Para</label><input id="cliente" type="text" placeholder="nombre del cliente" autocomplete="off" maxlength="80" value="${esc(P.cliente)}"></p><ul class="lin"></ul><dl class="sub"></dl><div class="tots"></div><ul class="letra"></ul><p class="hoja__f"><span>${esc(G.web)}</span><span>${esc(G.correo)}</span></p>`;
    $(".lin", H).innerHTML = t.L.map((x, i) => `<li${i === edita ? ' class="edi"' : ""}><h3>${esc(titulo(x))}</h3><p class="lin__p">${eur(x.total)}${x.meses ? "<small>al mes</small>" : ""}</p><p class="lin__d">${detalle(x).map(esc).join("<br>")}</p><div class="lin__a"><button type="button" data-e="${i}" aria-label="Cambiar ${esc(titulo(x))}">Cambiar</button><button type="button" data-q="${i}" aria-label="Quitar ${esc(titulo(x))}">Quitar</button></div></li>`).join("");
    const s = [...t.aj.map((a) => [a.n, a.t])]; if (t.iva) { if (t.iva.unico) s.push([`IVA (${G.iva} %)`, t.iva.unico]); if (t.iva.mes) s.push([`IVA de la cuota (${G.iva} %)`, t.iva.mes]); }
    $(".sub", H).innerHTML = s.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${b < 0 ? "−" : ""}${eur(Math.abs(b))}</dd></div>`).join(""); $(".sub", H).hidden = !s.length;
    $(".tots", H).innerHTML = (t.unico ? `<p class="tot"><span>${t.mes ? "Pago único" : "Total"}</span><b data-t="0">${eur(t.tUnico)}</b></p>` : "") + (t.mes ? `<p class="tot"><span>${t.unico ? "Y cada mes" : "Cada mes"}</span><b data-t="1">${eur(t.tMes)}</b></p>` : "");
    $(".letra", H).innerHTML = letra(t).map((x) => `<li>${esc(x)}</li>`).join("");
    const ahora = [t.tUnico, t.tMes]; $$("[data-t]", H).forEach((b) => sube(b, antes[b.dataset.t], ahora[b.dataset.t])); antes = ahora;
  }
  $("#tras").innerHTML = !t.L.length ? "" : `<div class="tras__o">${inter("habitual", P.habitual, "Cliente habitual", `−${G.clienteHabitual} % en lo que no lleve ya descuento`)}${inter("iva", P.iva, "Añadir IVA", `${G.iva} % sobre el total`)}</div>
<div class="tras__b">${G.whatsapp ? `<a class="b b--li" data-h="ramon" target="_blank" rel="noopener noreferrer" href="${esc(enlace(1))}">${ico("enviar")}Enviar a Ramón</a>` : ""}<a class="b" data-h="comparte" target="_blank" rel="noopener noreferrer" href="${esc(enlace())}">${ico("compartir")}Compartir</a><button class="b" type="button" data-h="copia">${ico("copiar")}Copiar</button><button class="b" type="button" data-h="pdf">${ico("pdf")}PDF</button><button class="b" type="button" data-h="vacia">Vaciar</button></div>`;
  $(".barra span").textContent = resumen(); barra();
}
/* el total sube o baja hasta la cifra nueva */
function sube(b, de, a) {
  if (quieto || de === a || !Number.isFinite(de)) return; const t0 = performance.now(), ent = Number.isInteger(a);
  const f = (t) => { const k = Math.min((t - t0) / 420, 1), v = de + (a - de) * (1 - (1 - k) ** 4); if (!b.isConnected) return; b.textContent = k < 1 ? eur(ent ? Math.round(v) : v) : eur(a); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}
/* el texto para el cliente; con negritas de WhatsApp si va allí */
function texto(wa) {
  const t = totales(), n = (s) => wa ? `*${s}*` : s, L = [n("Presupuesto de ramonvisions")];
  L.push(...[P.cliente.trim() && "Para: " + P.cliente.trim(), "Fecha: " + fecha(new Date())].filter(Boolean), "");
  t.L.forEach((x) => L.push(n(titulo(x)), ...detalle(x), n(eur(x.total) + (x.meses ? " al mes" : "")), ""));
  t.aj.forEach((a) => L.push(`${a.n}: ${a.t < 0 ? "−" : ""}${eur(Math.abs(a.t))}`));
  if (t.iva) { if (t.iva.unico) L.push(`IVA (${G.iva} %): ${eur(t.iva.unico)}`); if (t.iva.mes) L.push(`IVA de la cuota (${G.iva} %): ${eur(t.iva.mes)}`); }
  if (t.aj.length || t.iva) L.push("");
  if (t.unico) L.push(n(`${t.mes ? "PAGO ÚNICO" : "TOTAL"}: ${eur(t.tUnico)}`)); if (t.mes) L.push(n(`CADA MES: ${eur(t.tMes)}`));
  L.push("", ...letra(t), "", G.web, G.correo);
  return L.join("\n").replace(/\u00a0/g, " ");
}
/* «Enviar a Ramón» abre su WhatsApp con el presupuesto escrito; «Compartir» deja elegir a quién mandarlo */
const enlace = (ramon) => `https://wa.me/${ramon ? G.whatsapp : ""}?text=` + encodeURIComponent(ramon ? `Hola, Ramón. Me interesa este presupuesto.\n\n${texto(true)}\n\nDía y lugar: ` : texto(true));
$("#hoja").addEventListener("input", (e) => { if (e.target.id === "cliente") { P.cliente = e.target.value; guarda(); $$('#tras a[data-h]').forEach((a) => a.href = enlace(a.dataset.h === "ramon")); } });
$("#hoja").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.q) { const i = +b.dataset.q; P.lineas.splice(i, 1); if (edita === i) edita = -1; else if (edita > i) edita--; guarda(); pinta(); hoja(); di("Quitado. " + (P.lineas.length ? resumen() : "El presupuesto está vacío")); }
  else if (b.dataset.e) { edita = +b.dataset.e; F = { extras: {}, ...JSON.parse(JSON.stringify(P.lineas[edita])) }; cat = SV[F.serv].c.id; pinta(); hoja(); $("#mesa").scrollIntoView({ block: innerWidth < 1021 ? "start" : "nearest", behavior: quieto ? "auto" : "smooth" }); }
});
$("#tras").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-h],[data-sw]"); if (!b) return;
  if (b.dataset.sw) { const k = b.dataset.sw; P[k] = !P[k]; guarda(); hoja(); $(`#tras [data-sw="${k}"]`).focus({ preventScroll: true }); return; }
  const h = b.dataset.h;
  /* en el móvil sale el menú de compartir del teléfono (para elegir entre WhatsApp y WhatsApp Business); si no lo hay, WhatsApp */
  if (h === "comparte" && navigator.share && matchMedia("(pointer:coarse)").matches) { e.preventDefault(); try { await navigator.share({ text: texto(true) }); } catch (x) { if (x.name !== "AbortError") location.href = b.href; } return; }
  if (h === "pdf") { const a = document.title; document.title = "Presupuesto ramonvisions" + (P.cliente.trim() ? " " + P.cliente.trim().replace(/[^\p{L}\d ._-]/gu, "") : ""); print(); document.title = a; }
  if (h === "vacia") { if (b.dataset.seguro) { P = { lineas: [], cliente: "", habitual: false, iva: P.iva }; edita = -1; guarda(); pinta(); hoja(); di("Presupuesto vacío"); } else { b.dataset.seguro = 1; b.textContent = "¿Seguro?"; setTimeout(() => { if (b.isConnected) { delete b.dataset.seguro; b.textContent = "Vaciar"; } }, 3000); } }
  if (h === "copia") {
    let ok = true; const x = texto();
    try { await navigator.clipboard.writeText(x); } catch { const a = Object.assign(document.createElement("textarea"), { value: x }); a.style.position = "fixed"; document.body.append(a); a.select(); ok = document.execCommand("copy"); a.remove(); }
    b.innerHTML = ico(ok ? "si" : "copiar") + (ok ? "Copiado" : "No se pudo"); di(ok ? "Presupuesto copiado" : "No se ha podido copiar"); setTimeout(() => { if (b.isConnected) b.innerHTML = ico("copiar") + "Copiar"; }, 1800);
  }
});

/* ---------- menú y barra inferior ---------- */
let enCalc = false; const B = $(".barra");
function barra() { B.hidden = false; B.classList.toggle("on", P.lineas.length > 0 && !enCalc); B.tabIndex = P.lineas.length && !enCalc ? 0 : -1; }
B.addEventListener("click", (e) => { e.preventDefault(); $(innerWidth < 1021 ? "#hoja" : "#calculadora").scrollIntoView({ block: "start", behavior: quieto ? "auto" : "smooth" }); });
new IntersectionObserver(([e]) => { enCalc = e.isIntersecting; barra(); }, { rootMargin: "-20% 0px -20% 0px" }).observe($("#calculadora"));
const marca = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; $$(".nav a").forEach((a) => { const si = a.hash === "#" + e.target.id; a.classList.toggle("on", si); if (si) { a.setAttribute("aria-current", "true"); const n = $(".nav"); n.scrollTo({ left: a.offsetLeft - n.clientWidth / 2 + a.offsetWidth / 2, behavior: quieto ? "auto" : "smooth" }); } else a.removeAttribute("aria-current"); }); }), { rootMargin: "-30% 0px -65% 0px" });
$$("main>section,#fichas>section").forEach((s) => marca.observe(s));
document.addEventListener("click", (e) => { if (e.target.id === "todos") { const b = $("#busca"); b.value = ""; b.dispatchEvent(new Event("input")); b.focus(); } });
$(".nav").addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a) return; const b = $("#busca"); if (b.value) { b.value = ""; b.dispatchEvent(new Event("input")); } });

pinta(); hoja();
if (location.hash) { const d = document.getElementById(location.hash.slice(1)); d && d.scrollIntoView({ behavior: "auto" }); }

/* ---------- curvas de nivel de la cabecera (las mismas que en Entregas) ---------- */
function topo(cv) {
  const { width: w, height: h } = cv.getBoundingClientRect(); if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = w * dpr; cv.height = h * dpr;
  const c = cv.getContext("2d"); c.scale(dpr, dpr); const s = 20270101;
  const azar = (x, y) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ s; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const suave = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = suave(x - i), v = suave(y - j); return (azar(i, j) * (1 - u) + azar(i + 1, j) * u) * (1 - v) + (azar(i, j + 1) * (1 - u) + azar(i + 1, j + 1) * u) * v; };
  const Q = 7, nx = Math.ceil(w / Q) + 1, ny = Math.ceil(h / Q) + 1, z = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i * Q / 300, y = j * Q / 240; z[j * nx + i] = ruido(x, y) * .78 + ruido(x * 2.3 + 9, y * 2.3 + 4) * .22; }
  for (let n = 1; n < 20; n++) {
    const q = n / 20, gorda = n % 4 === 0; c.beginPath();
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = z[j * nx + i], b = z[j * nx + i + 1], d = z[(j + 1) * nx + i + 1], e = z[(j + 1) * nx + i], k = (a > q) | ((b > q) << 1) | ((d > q) << 2) | ((e > q) << 3); if (!k || k === 15) continue;
      const x = i * Q, y = j * Q, f = (m, o) => (q - m) / (o - m) * Q, N = [x + f(a, b), y], E = [x + Q, y + f(b, d)], S = [x + f(e, d), y + Q], O = [x, y + f(a, e)], r = (m, o) => { c.moveTo(...m); c.lineTo(...o); };
      if (k === 1 || k === 14) r(O, N); else if (k === 2 || k === 13) r(N, E); else if (k === 3 || k === 12) r(O, E); else if (k === 4 || k === 11) r(E, S); else if (k === 6 || k === 9) r(N, S); else if (k === 7 || k === 8) r(O, S); else if (k === 5) { r(O, N); r(E, S); } else { r(N, E); r(O, S); }
    }
    c.lineWidth = gorda ? 1.7 : .8; c.strokeStyle = gorda ? "rgba(255,255,255,.3)" : "rgba(255,255,255,.17)"; c.lineCap = "round"; c.stroke();
  }
}
const cv = $(".topo"); let ancho = 0; new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w !== ancho) { ancho = w; topo(cv); } }).observe(cv);
})();
