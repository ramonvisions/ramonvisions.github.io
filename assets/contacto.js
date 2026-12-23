/* contacto: al elegir qué necesitas cambian la palabra, la foto y el fondo */
(() => {
  const ct = document.querySelector(".ct"); if (!ct) return;
  const $ = (s) => ct.querySelector(s), form = $(".form"), op = $(".ct__op"), radios = [...op.querySelectorAll("input")], msg = $("textarea");
  const mano = $(".mn"), esc = $(".ct__es"), pal = $(".ct__pal"), base = msg.placeholder, capas = {}, cosa = {};
  const url = (r, w) => `/img/w/${r.dataset.foto}-${w}.webp`;
  const capa = (r) => {
    if (!r.dataset.foto) return null;
    if (capas[r.value]) return capas[r.value];
    const a = document.createElement("div"), p = document.createElement("div"), im = new Image();
    a.className = "ct__amb"; a.style.backgroundImage = `url(/img/amb/${r.dataset.foto}.webp)`; p.className = "ct__ph";
    im.alt = ""; im.sizes = "(max-width:1099px) 60vw, 32vw"; im.srcset = [400, 800].map((w) => `${url(r, w)} ${w}w`).join(", "); im.src = url(r, 800);
    p.append(im); pal.before(a); esc.append(p); void p.offsetWidth;
    return capas[r.value] = { a, p };
  };
  const pon = (palabra, r) => {
    pal.querySelectorAll("span").forEach((s) => s.classList.toggle("on", s.dataset.p === palabra));
    const c = r && capa(r); Object.values(cosa).forEach((x) => x.classList.remove("on"));
    Object.values(capas).forEach((x) => { x.a.classList.toggle("on", x === c); x.p.classList.toggle("on", x === c); });
    if (mano.classList.toggle("no", !!c) === false && palabra === "Hola") saluda(.35);
  };
  /* la mano saluda al llegar, al pasar por encima y al tocarla */
  const saluda = (d = 0) => { if (mano.classList.contains("sa")) return; mano.style.setProperty("--d", d + "s"); mano.classList.add("sa"); };
  mano.addEventListener("animationend", (e) => { if (e.animationName === "mnMa") mano.classList.remove("sa"); });
  mano.addEventListener("pointerenter", () => saluda()); mano.addEventListener("click", () => saluda());
  /* objetos que solo se cargan si hacen falta: el pulgar de «Gracias» y la cámara de «Otra cosa» */
  const saca = (cl, src) => { mano.classList.add("no"); let x = cosa[cl]; if (!x) { x = cosa[cl] = new Image(); x.className = cl; x.alt = ""; x.src = src; esc.append(x); void x.offsetWidth; } x.classList.add("on"); };
  const elige = () => {
    const i = radios.findIndex((r) => r.checked), r = radios[i];
    op.style.setProperty("--ce", r ? 1 : 0); op.classList.toggle("fin", i === radios.length - 1);
    if (r) { op.style.setProperty("--cx", i % 2); op.style.setProperty("--cy", Math.floor(i / 2)); }
    msg.placeholder = r?.dataset.ayuda || base;
    pon(r?.dataset.palabra || "Hola", r); if (r && !r.dataset.foto) saca("ct__cm", "/img/a6700-18-135.webp");
  };
  op.addEventListener("change", elige);
  op.addEventListener("pointerover", (e) => { const r = e.target.closest("label")?.querySelector("input"); if (r) capa(r); });
  /* al enviarse (app.js), la escena da las gracias */
  form.addEventListener("rv:enviado", () => {
    elige(); pon("Gracias"); saca("ct__ok", "/img/3d/bien-841.webp");
  });
  /* los álbumes enlazan con la opción ya elegida: /contacto#foto-deportiva */
  const nombre = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "-"), pide = nombre(decodeURIComponent(location.hash.slice(1)));
  if (pide) radios.forEach((r) => { if (nombre(r.value) === pide) r.checked = true; });
  addEventListener("pageshow", elige);
})();
