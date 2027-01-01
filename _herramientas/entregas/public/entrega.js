import { $, avisar, copiar, caduca, ojo, apertura, peso } from "./comun.js";
const d = JSON.parse($("#d").textContent), base = `/e/${d.id}`;
const tactil = matchMedia("(pointer: coarse)").matches;

$("#plazo").textContent = caduca(d.caduca);
ojo($(".plazo .ojo"), apertura(d.creada, d.caduca));

// Una visita por navegador, para que en el panel se vea quién ha abierto el enlace.
try { if (!localStorage.getItem("v" + d.id)) { localStorage.setItem("v" + d.id, 1); fetch(base + "/visto", { method: "POST", keepalive: true }); } } catch { fetch(base + "/visto", { method: "POST", keepalive: true }); }

// El navegador que llevan dentro Instagram y Facebook no deja descargar.
if (/Instagram|FBAN|FBAV|FB_IAB/.test(navigator.userAgent)) {
  const p = $("#dentro"); p.hidden = false;
  p.append("Estás en el navegador de Instagram y aquí no se puede descargar. Abre el enlace en Safari o Chrome. ");
  const b = Object.assign(document.createElement("button"), { className: "b b--b", textContent: "Copiar enlace" });
  b.onclick = () => copiar(location.href.split("#")[0]); p.append(b);
}

/* ---- galería ---- */
const rej = $("#rejilla"), FLECHA = $("#guardar svg").outerHTML;
d.fotos.forEach((f, i) => {
  const r = f.w && f.h ? Math.min(Math.max(f.w / f.h, 0.5), 2.6) : 1.5, fig = document.createElement("figure");
  fig.style.setProperty("--r", r.toFixed(4));
  const ver = document.createElement("button"); ver.className = "ver"; ver.setAttribute("aria-label", `Ver ${f.n}`);
  if (f.m) { const im = new Image(); im.loading = i < 8 ? "eager" : "lazy"; im.decoding = "async"; im.alt = ""; im.src = `${base}/t/${i}`; ver.append(im); }
  else { const t = document.createElement("span"); t.className = "sinfoto"; t.textContent = f.n; ver.append(t); }
  if (f.t.startsWith("video/")) ver.insertAdjacentHTML("beforeend", `<svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>`);
  ver.onclick = () => f.m || f.t.startsWith("video/") ? abrir(i) : bajar(i);
  fig.append(ver);
  if (!tactil) { const a = Object.assign(document.createElement("a"), { className: "baja", href: `${base}/f/${i}?baja`, title: `Descargar (${peso(f.s)})`, innerHTML: FLECHA }); a.setAttribute("aria-label", `Descargar ${f.n}`); a.download = ""; fig.append(a); }
  rej.append(fig);
});

/* ---- descargar todo ---- */
document.querySelectorAll('a[href$="/zip"]').forEach((a) => a.addEventListener("click", () => avisar(tactil ? "Descarga en marcha. Estará en Archivos o Descargas." : "Descarga en marcha. Mírala en las descargas del navegador.")));
const fija = $("#fija");
new IntersectionObserver(([e]) => { const ver = !e.isIntersecting && e.boundingClientRect.top < 0; fija.classList.toggle("on", ver); fija.inert = !ver; }).observe($("#zip"));

/* ---- visor ---- */
const visor = $("#visor"), pista = $("#pista"), guardar = $("#guardar");
let act = 0, hechas = false;
function montar() {
  if (hechas) return; hechas = true;
  d.fotos.forEach(() => pista.append(Object.assign(document.createElement("div"), { className: "lam" })));
  let t;
  pista.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(() => { const i = Math.round(pista.scrollLeft / pista.clientWidth); if (i !== act) poner(i); }, 60); }, { passive: true });
}
function cargar(i) {
  const l = pista.children[i], f = d.fotos[i];
  if (!l || l.firstChild) return;
  if (f.t.startsWith("video/")) { const v = Object.assign(document.createElement("video"), { controls: true, playsInline: true, preload: "metadata", src: `${base}/f/${i}` }); if (f.m) v.poster = `${base}/p/${i}`; l.append(v); }
  else if (f.m) { l.style.backgroundImage = `url(${base}/t/${i})`; l.append(Object.assign(new Image(), { src: `${base}/p/${i}`, alt: f.n })); }
  else l.append(Object.assign(document.createElement("span"), { className: "sinfoto", textContent: f.n }));
}
function poner(i) {
  pista.children[act]?.querySelector("video")?.pause();
  act = i; [i, i + 1, i - 1].forEach(cargar);
  // Con muchas fotos, suelta las que quedan lejos para no llenar la memoria del móvil.
  [...pista.children].forEach((l, k) => { if (Math.abs(k - i) > 4 && l.firstChild) { l.replaceChildren(); l.style.backgroundImage = ""; } });
  const f = d.fotos[i];
  $("#cual").textContent = `${i + 1} de ${d.fotos.length}`;
  texto(f.t.startsWith("video/") ? "Guardar vídeo" : "Guardar foto"); guardar.title = `${f.n} (${peso(f.s)})`; guardar.disabled = false;
  $("#ant").disabled = i === 0; $("#sig").disabled = i === d.fotos.length - 1;
}
const texto = (t) => { $("span", guardar).textContent = t; };
function abrir(i) { montar(); visor.showModal(); document.documentElement.classList.add("quieta"); ir(i, "instant"); poner(i); pista.focus({ preventScroll: true }); }
function ir(i, modo = "smooth") { if (i >= 0 && i < d.fotos.length) pista.scrollTo({ left: i * pista.clientWidth, behavior: modo }); }
$("#ant").onclick = () => ir(act - 1); $("#sig").onclick = () => ir(act + 1);
$("#cerrar").onclick = () => visor.close();
visor.addEventListener("close", () => { document.documentElement.classList.remove("quieta"); pista.children[act]?.querySelector("video")?.pause(); rej.children[act]?.querySelector(".ver").focus({ preventScroll: false }); });
visor.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); ir(act + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); ir(act - 1); } });
addEventListener("resize", () => visor.open && ir(act, "instant"));

/* ---- guardar una foto ----
   En el móvil se abre el menú de compartir, que deja guardarla en Fotos; si no se puede, se descarga. */
function bajar(i) { const a = Object.assign(document.createElement("a"), { href: `${base}/f/${i}?baja`, download: "" }); document.body.append(a); a.click(); a.remove(); avisar("Descarga en marcha"); }
let lista = null;
guardar.onclick = async () => {
  const i = act, f = d.fotos[i];
  const puede = tactil && navigator.canShare?.({ files: [new File(["x"], "x.jpg", { type: "image/jpeg" })] }) && f.s < 150e6 && /^(image|video)\//.test(f.t);
  if (!puede) return bajar(i);
  try {
    if (lista?.i !== i) {
      guardar.disabled = true; texto("Preparando…");
      const r = await fetch(`${base}/f/${i}?baja`);
      if (!r.ok) throw new Error(r.status);
      lista = { i, archivo: new File([await r.blob()], f.n, { type: f.t }) };
      if (act === i) guardar.disabled = false;
    }
    if (act !== i) return;
    texto("Guardar foto");
    await navigator.share({ files: [lista.archivo] });
  } catch (e) {
    guardar.disabled = false;
    if (e.name === "AbortError") return;
    // Si ha tardado mucho, el móvil pide un segundo toque para abrir el menú.
    if (e.name === "NotAllowedError" && lista?.i === i) return texto("Lista, toca para guardar");
    texto("Guardar foto"); bajar(i);
  }
};
