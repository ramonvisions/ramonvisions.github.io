/* trabajos: el desplazamiento elige el proyecto; las miniaturas y los botones saltan a él */
(() => {
  const tr = document.querySelector(".tr"); if (!tr) return;
  const $$ = (s) => [...tr.querySelectorAll(s)], ps = $$(".tr__p"), mi = $$(".tr__mi button"), bs = $$(".tr__na button"), na = tr.querySelector(".tr__na"), am = $$(".tr__am i");
  let cur = -1, t = 0, cara = 0;
  const fondo = (p) => {
    const im = p.querySelector(".a"), u = (im.srcset.match(/\S+-400\.webp/) || [""])[0].replace("/img/w/", "/img/amb/").replace("-400.webp", ".webp");
    const x = am[cara ^= 1]; x.style.backgroundImage = `url("${u}")`; x.classList.add("on"); am[cara ^ 1].classList.remove("on");
  };
  const pon = (i) => {
    if (i === cur) return; const vieja = cur; cur = i;
    ps.forEach((p, k) => { p.classList.toggle("an", k < i); if (Math.abs(k - i) < 2) p.classList.add("cerca"); });
    void tr.offsetWidth;
    ps.forEach((p, k) => p.classList.toggle("on", k === i));
    /* las lejanas se quitan del todo (sus fotos no se descargan hasta acercarse) */
    clearTimeout(t); t = setTimeout(() => ps.forEach((p, k) => p.classList.toggle("cerca", Math.abs(k - cur) < 2)), 700);
    const g = +ps[i].dataset.g; tr.classList.toggle("mo", i > 0);
    if (i) fondo(ps[i]); else am.forEach((x) => x.classList.remove("on"));
    mi.forEach((b, k) => { b.classList.toggle("ve", +b.dataset.g === g); k === i - 1 ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"); });
    bs.forEach((b, k) => b.setAttribute("aria-pressed", k === g));
    na.style.setProperty("--e", g < 0 ? 0 : 1); if (g >= 0) na.style.setProperty("--s", g);
  };
  const paso = () => (tr.offsetHeight - tr.firstElementChild.offsetHeight) / (ps.length - 1);
  const y0 = () => tr.getBoundingClientRect().top + scrollY;
  let tick = 0;
  const lee = () => { tick = 0; pon(Math.max(0, Math.min(ps.length - 1, Math.round((scrollY - y0()) / paso())))); };
  const req = () => { if (!tick) tick = requestAnimationFrame(lee); };
  const ve = (i) => { scrollTo({ top: y0() + i * paso(), behavior: "instant" }); req(); };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req); addEventListener("pageshow", req);
  mi.forEach((b, k) => b.addEventListener("click", () => ve(k + 1)));
  bs.forEach((b, g) => b.addEventListener("click", () => ve(ps.findIndex((p) => +p.dataset.g === g))));
  lee();
})();
