/* sobre mí: la foto de la calle se enfoca al llegar, las curvas de los programas se dibujan al llegar a ellas, las tiras del móvil empiezan un poco movidas para que se vea que se deslizan, y las fotos del premio se turnan */
(() => {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* premio: las dos fotos se turnan mientras la ficha está a la vista; al elegir una con las barras se queda fija */
  const pr = document.querySelector(".pr");
  if (pr) {
    const fo = [...pr.querySelectorAll(".pr__f img")], bo = [...pr.querySelectorAll(".pr__s button")]; let n = 0, reloj = 0, fija = quieto, vista = false, encima = false;
    const pon = (k) => { n = k; const im = fo[k]; im.loading = "eager"; im.decode().catch(() => {}).then(() => { if (n !== k) return; fo.forEach((f, i) => f.classList.toggle("on", i === k)); bo.forEach((b, i) => b.setAttribute("aria-pressed", i === k)); }); };
    const marcha = () => { clearInterval(reloj); if (vista && !fija && !encima) reloj = setInterval(() => document.hidden || pon(1 - n), 5000); };
    bo.forEach((b, i) => b.addEventListener("click", () => { fija = true; marcha(); pon(i); }));
    pr.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { encima = true; marcha(); } }); pr.addEventListener("pointerleave", () => { encima = false; marcha(); });
    new IntersectionObserver(([e]) => { vista = e.isIntersecting; marcha(); }, { threshold: .45 }).observe(pr);
  }
  if (quieto) return;
  /* la foto de la calle se enfoca cuando ya se ve buena parte (y está descargada) */
  const ca = document.querySelector(".rt__m");
  if (ca) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); const f = ca.querySelector(".rt__f"); f.loading = "eager"; f.decode().catch(() => {}).then(() => setTimeout(() => ca.classList.add("en"), 260)); }, { threshold: .38 }).observe(ca);
  const so = [...document.querySelectorAll(".so")]; let tick = 0, ver = false;
  const lee = () => { tick = 0; so.forEach((s) => { const r = s.getBoundingClientRect(), t = Math.max(0, Math.min(1, (innerHeight * .95 - r.top) / (innerHeight * .55))).toFixed(2); if (s._t !== t) { s._t = t; s.style.setProperty("--t", t); } }); };
  const req = () => { if (ver && !tick) tick = requestAnimationFrame(lee); };
  if (so[0]) new IntersectionObserver((es) => { ver = es.some((e) => e.isIntersecting) || so.some((s) => { const r = s.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }); lee(); }).observe(so[0]);
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req);
  document.querySelectorAll(".hj__t").forEach((b, i) => { if (b.scrollWidth > b.clientWidth + 4) b.scrollLeft = [70, 150, 20][i]; });
})();
