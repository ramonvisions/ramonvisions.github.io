/* mi cámara: arranque del 3D y dibujos del software */
/* el 3D (piezas-3d.js) se carga cuando el navegador está libre; sin WebGL 2, con ahorro de datos o si falla, se quedan las imágenes */
(() => {
  const s = document.querySelector(".tri"), c = navigator.connection; if (!s || !window.WebGL2RenderingContext || (c && c.saveData)) return;
  const q = (m) => matchMedia(m).matches, tactil = !q("(hover:hover) and (pointer:fine)");
  const ve = () => import(s.dataset.mod).then((m) => m.iniciar(s, { glb: tactil || innerWidth < 810 ? s.dataset.glbMovil : s.dataset.glb, reducido: q("(prefers-reduced-motion: reduce)"), tactil })).catch((e) => console.warn("3D:", e));
  const libre = () => ("requestIdleCallback" in window ? requestIdleCallback(ve, { timeout: 800 }) : setTimeout(ve, 200));
  document.readyState === "complete" ? libre() : addEventListener("load", libre, { once: true });
})();
/* software: el dibujo de cada ficha se traza al verla y otra vez al pasar el ratón. Sin JS o con «reducir movimiento» salen ya hechos */
(() => {
  const s = document.querySelector(".sof"); if (!s || !window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const fichas = [...s.querySelectorAll(".sof__c")]; s.classList.add("viva");
  const o = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; o.unobserve(e.target); setTimeout(() => e.target.classList.add("on"), 110 * (fichas.indexOf(e.target) % (innerWidth < 900 ? 2 : 4))); }), { threshold: .3 });
  fichas.forEach((f) => { o.observe(f); f.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse" || !f.classList.contains("on")) return; f.classList.remove("on"); f.getBoundingClientRect(); f.classList.add("on"); }); });
})();
