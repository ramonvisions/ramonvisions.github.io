/* sobre mí: las curvas de los programas se dibujan al llegar a ellas, y las tiras del móvil empiezan un poco movidas para que se vea que se deslizan */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const so = [...document.querySelectorAll(".so")]; let tick = 0, ver = false;
  const lee = () => { tick = 0; so.forEach((s) => { const r = s.getBoundingClientRect(), t = Math.max(0, Math.min(1, (innerHeight * .95 - r.top) / (innerHeight * .55))).toFixed(2); if (s._t !== t) { s._t = t; s.style.setProperty("--t", t); } }); };
  const req = () => { if (ver && !tick) tick = requestAnimationFrame(lee); };
  if (so[0]) new IntersectionObserver((es) => { ver = es.some((e) => e.isIntersecting) || so.some((s) => { const r = s.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }); lee(); }).observe(so[0]);
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req);
  document.querySelectorAll(".hj__t").forEach((b, i) => { if (b.scrollWidth > b.clientWidth + 4) b.scrollLeft = [70, 150, 20][i]; });
})();
