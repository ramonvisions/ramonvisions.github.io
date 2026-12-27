/* sobre mí: las tres fotos del principio se turnan, las curvas de los programas se dibujan al llegar a ellas y las fotos del premio también se turnan */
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
  /* principio: una foto abierta y dos en franja; se turnan solas, se abre la que se señala y al tocar una (o deslizar) se queda fija */
  const ft = document.querySelector(".ft");
  if (ft) {
    const bo = [...ft.children]; let n = 0, reloj = 0, fija = quieto, vista = false, encima = false, x0 = 0, y0 = 0, desliza = false;
    const pon = (k) => { n = k; ft.dataset.n = k; bo.forEach((b, i) => b.setAttribute("aria-pressed", i === k)); };
    const marcha = () => { clearInterval(reloj); if (vista && !fija && !encima) reloj = setInterval(() => document.hidden || pon((n + 1) % 3), 4600); };
    const elige = (k) => { fija = true; marcha(); pon(k); };
    bo.forEach((b, i) => { b.addEventListener("click", () => { if (!desliza) elige(i); }); b.addEventListener("focus", () => { if (b.matches(":focus-visible")) elige(i); }); b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { encima = true; marcha(); pon(i); } }); });
    ft.addEventListener("pointerleave", () => { encima = false; marcha(); });
    ft.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; desliza = false; }, { passive: true });
    ft.addEventListener("touchend", (e) => { const t = e.changedTouches[0], d = t.clientX - x0; if (Math.abs(d) > 36 && Math.abs(d) > Math.abs(t.clientY - y0)) { desliza = true; elige(Math.max(0, Math.min(2, n + (d < 0 ? 1 : -1)))); setTimeout(() => { desliza = false; }, 400); } }, { passive: true });
    new IntersectionObserver(([e]) => { vista = e.isIntersecting; marcha(); }, { threshold: .4 }).observe(ft);
  }
  if (quieto) return;
  /* formación: la línea sigue el punto de lectura (62 % de la pantalla) */
  const fm = document.querySelector(".fm");
  if (fm) {
    const et = [...fm.children]; let pide = 0, a0 = ""; fm.classList.add("viva");
    const linea = () => { pide = 0; const r = fm.getBoundingClientRect(), y = innerHeight * .62; if (r.top > innerHeight + 80 || r.bottom < -80) { if (r.bottom >= 0) return; } const p = Math.max(0, Math.min(1, (y - r.top) / r.height)).toFixed(3); if (p !== a0) { a0 = p; fm.style.setProperty("--p", p); et.forEach((e) => e.classList.toggle("ya", e.getBoundingClientRect().top + 8 < y)); } };
    const pl = () => { if (!pide) pide = requestAnimationFrame(linea); }; addEventListener("scroll", pl, { passive: true }); addEventListener("resize", pl); linea();
  }
  const so = [...document.querySelectorAll(".so")]; let tick = 0, ver = false;
  const lee = () => { tick = 0; so.forEach((s) => { const r = s.getBoundingClientRect(), t = Math.max(0, Math.min(1, (innerHeight * .95 - r.top) / (innerHeight * .55))).toFixed(2); if (s._t !== t) { s._t = t; s.style.setProperty("--t", t); } }); };
  const req = () => { if (ver && !tick) tick = requestAnimationFrame(lee); };
  if (so[0]) new IntersectionObserver((es) => { ver = es.some((e) => e.isIntersecting) || so.some((s) => { const r = s.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }); lee(); }).observe(so[0]);
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req);
})();
