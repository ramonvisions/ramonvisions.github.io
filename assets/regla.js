/* regla del lateral: va de 18 a 135 mm según se baja. Las partes son las secciones con data-rg="Nombre"; «Inicio» y «Contacto» (el pie) se ponen solas */
(() => {
  if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  const partes = [...document.querySelectorAll("[data-rg]")]; if (!partes.length) return;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches, html = document.documentElement;
  const nuevo = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e; };
  const rg = nuevo("nav", "rg"); rg.setAttribute("aria-label", "Partes de esta página");
  const cinta = nuevo("div", "rg__c", rg), zona = nuevo("div", "rg__z", rg), marca = nuevo("div", "rg__p", rg), mm = nuevo("span", "", marca); marca.setAttribute("aria-hidden", "true"); zona.setAttribute("aria-hidden", "true");
  const A = 84, B = 34, FOCAL = [18, 24, 35, 50, 70, 100, 135], sitio = (f) => Math.log(f / 18) / Math.log(7.5);
  /* rayas y focales */
  const rayas = nuevo("div", "", cinta), R = []; rayas.setAttribute("aria-hidden", "true");
  for (let k = 0; k <= 96; k++) R.push([nuevo("i", "", rayas), k / 96]);
  FOCAL.forEach((f) => { const b = nuevo("b", "", rayas); b.textContent = f; R.push([nuevo("i", "m", rayas), sitio(f)], [b, sitio(f)]); });
  /* nombres */
  const N = [["Inicio", null], ...partes.map((e) => [e.dataset.rg, e]), ["Contacto", document.querySelector(".ftr")]].filter(([, e], i) => !i || e).map(([t, e]) => {
    const a = nuevo("a", "", cinta); a.textContent = t; if (e && !e.id) e.id = t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W+/g, "-"); a.href = "#" + (e ? e.id : "top");
    a.addEventListener("click", (ev) => { if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); scrollTo({ top: e ? Math.min(M, arriba(e)) : 0, behavior: quieto ? "instant" : "smooth" }); if (ev.detail === 0) { const d = e || document.getElementById("main"); d.tabIndex = -1; d.style.outline = "0"; d.focus({ preventScroll: true }); } });
    return { a, e, y: 0 };
  });
  document.body.append(rg); html.classList.add("con-rg");
  let H = 0, T = 0, L = 0, M = 1, tick = 0, cur = -1, texto = "";
  const arriba = (e) => e.getBoundingClientRect().top + scrollY;
  function mide() {
    H = innerHeight; T = H * 2.5; L = T - A - B; M = Math.max(1, html.scrollHeight - H); cinta.style.height = T + "px";
    R.forEach(([e, y]) => { e.style.top = (A + L * y).toFixed(1) + "px"; });
    const alto = N.map((n) => n.a.offsetHeight);
    /* cada nombre, justo debajo de su punto; sin montarse unos con otros ni salirse por el final */
    let libre = 0; N.forEach((n, i) => { n.y = n.e ? Math.max(0, Math.min(1, (arriba(n.e) - H * .4) / M)) : 0; n.t = libre = Math.max(A + L * n.y + 16, libre); libre += alto[i] + 10; });
    let tope = A + L - 14; for (let i = N.length - 1; i >= 0; i--) { N[i].t = Math.min(N[i].t, tope - alto[i]); tope = N[i].t - 10; }
    N.forEach((n) => { n.a.style.top = n.t.toFixed(1) + "px"; });
    pinta();
  }
  function pinta() {
    tick = 0; const p = Math.max(0, Math.min(1, scrollY / M)), d = (T - H) * p;
    cinta.style.transform = `translate3d(0,${-d.toFixed(1)}px,0)`; marca.style.transform = `translate3d(0,${(A + L * p - d).toFixed(1)}px,0)`;
    const t = Math.round(18 * Math.pow(7.5, p)) + " mm"; if (t !== texto) mm.textContent = texto = t;
    let k = 0; N.forEach((n, i) => { if (p >= n.y - .002) k = i; });
    if (k !== cur) { cur = k; N.forEach((n, i) => (i === k ? n.a.setAttribute("aria-current", "true") : n.a.removeAttribute("aria-current"))); }
  }
  const pide = () => { if (!tick) tick = requestAnimationFrame(pinta); };
  addEventListener("scroll", pide, { passive: true });
  let espera = 0; const otra = () => { clearTimeout(espera); espera = setTimeout(mide, 120); };
  addEventListener("resize", otra); new ResizeObserver(otra).observe(document.body); document.fonts && document.fonts.ready.then(mide);
  /* arrastrar la franja de las rayas mueve la página */
  let g = null;
  zona.addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); zona.setPointerCapture(e.pointerId); g = { y: e.clientY, s: scrollY }; });
  zona.addEventListener("pointermove", (e) => { if (g) scrollTo({ top: g.s + (e.clientY - g.y) * M / (H - A - B), behavior: "instant" }); });
  ["pointerup", "pointercancel"].forEach((t) => zona.addEventListener(t, () => { g = null; }));
  mide();
})();
