/* sobre mí: el desplazamiento cambia de luz a movimiento y a encuadre; el puntero juega con cada foto */
(() => {
  const yo = document.querySelector(".yo"); if (!yo) return;
  const $$ = (s) => [...yo.querySelectorAll(s)], ws = $$(".yo__w"), ts = $$(".yo__t"), cs = $$(".yo__c"), bs = $$(".yo__na button"), am = $$(".yo__am i"), na = yo.querySelector(".yo__na");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = -1;
  const pon = (i) => {
    if (i === cur) return; cur = i; yo.dataset.s = i;
    ws.forEach((w, k) => { w.classList.toggle("on", k === i); w.classList.toggle("an", k < i); });
    ts.forEach((t, k) => t.classList.toggle("on", k === i));
    cs.forEach((c, k) => { c.classList.toggle("fr", k === i - 1); c.classList.toggle("iz", i > 0 && k < i - 1); c.classList.toggle("de", i > 0 && k > i - 1); });
    am.forEach((a, k) => a.classList.toggle("on", k === i - 1));
    bs.forEach((b, k) => b.setAttribute("aria-pressed", k === i - 1));
    na.style.setProperty("--e", i ? 1 : 0); if (i) na.style.setProperty("--s", i - 1);
    arranca();
  };
  const paso = () => (yo.offsetHeight - yo.firstElementChild.offsetHeight) / 3, y0 = () => yo.getBoundingClientRect().top + scrollY;
  let tick = 0;
  const lee = () => { tick = 0; pon(Math.max(0, Math.min(3, Math.round((scrollY - y0()) / paso())))); curvas(); arranca(); };
  const req = () => { if (!tick) tick = requestAnimationFrame(lee); };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req); addEventListener("pageshow", req);
  bs.forEach((b, k) => b.addEventListener("click", () => { scrollTo({ top: y0() + (k + 1) * paso(), behavior: "instant" }); req(); }));

  /* puntero sobre la foto de delante; si nadie la toca, se mueve sola muy despacio */
  let tx = .5, ty = .5, x = .5, y = .5, mano = 0, raf = 0;
  const cola = $$(".c2 img").map(() => ({ x: 0, y: 0 })), copias = $$(".c2 img");
  cs.forEach((c) => {
    const m = (e) => { const r = c.getBoundingClientRect(); tx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); ty = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); mano = performance.now(); arranca(); };
    c.addEventListener("pointermove", m); c.addEventListener("pointerdown", m);
  });
  const enVista = () => yo.getBoundingClientRect().bottom > innerHeight * .3;
  const pinta = (t) => {
    raf = 0; if (!cur || !enVista() || document.hidden) return;
    if (t - mano > 1800 && !reduce) { const s = t / 1000; tx = .5 + Math.sin(s * .9) * .27; ty = .44 + Math.sin(s * 1.37 + 1) * .2; }
    x += (tx - x) * .13; y += (ty - y) * .13;
    const c = cs[cur - 1], lim = cur === 3 ? [.27, .73, .2, .8] : [0, 1, 0, 1], q = (v, a, b) => (Math.max(a, Math.min(b, v)) * 100).toFixed(2) + "%";
    c.style.setProperty("--x", q(x, lim[0], lim[1])); c.style.setProperty("--y", q(y, lim[2], lim[3]));
    if (cur === 2) copias.forEach((im, k) => { const o = cola[k], f = .16 / (1 + k * 1.1); o.x += ((.5 - tx) * 18 - o.x) * f; o.y += ((.5 - ty) * 16 - o.y) * f; im.style.transform = `translate3d(${o.x.toFixed(2)}%,${o.y.toFixed(2)}%,0)`; });
    if (!reduce || t - mano < 1500) raf = requestAnimationFrame(pinta);
  };
  function arranca() { if (!raf && cur) raf = requestAnimationFrame(pinta); }
  document.addEventListener("visibilitychange", arranca);

  /* las curvas de los programas se dibujan al llegar a ellas */
  const so = [...document.querySelectorAll(".so")];
  function curvas() { if (!reduce) so.forEach((s) => { const r = s.getBoundingClientRect(); s.style.setProperty("--t", Math.max(0, Math.min(1, (innerHeight * .95 - r.top) / (innerHeight * .55))).toFixed(3)); }); }
  lee();
})();
