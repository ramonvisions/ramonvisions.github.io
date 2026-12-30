/* mi equipo: la frase de la portada y los dibujos del software */
/* la frase de la portada se retira al empezar a bajar */
(() => { const l = document.querySelector(".me__le"); if (!l) return; let ya = null; const lee = () => { const n = scrollY > 40; if (n !== ya) { ya = n; l.classList.toggle("ya", n); } }; addEventListener("scroll", lee, { passive: true }); lee(); })();
/* software: el dibujo de cada ficha se traza al verla y otra vez al pasar el ratón. Sin JS o con «reducir movimiento» salen ya hechos */
(() => {
  const s = document.querySelector(".sof"); if (!s || !window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const fichas = [...s.querySelectorAll(".sof__c")]; s.classList.add("viva");
  const o = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; o.unobserve(e.target); setTimeout(() => e.target.classList.add("on"), 110 * (fichas.indexOf(e.target) % (innerWidth < 900 ? 2 : 4))); }), { threshold: .3 });
  fichas.forEach((f) => { o.observe(f); f.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse" || !f.classList.contains("on")) return; f.classList.remove("on"); f.getBoundingClientRect(); f.classList.add("on"); }); });
})();
