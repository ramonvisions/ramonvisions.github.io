/* trabajos: el desplazamiento elige el proyecto. También los tipos, las flechas de la pantalla y las del teclado. La primera pantalla es el índice */
(() => {
  const tr = document.querySelector(".tr"); if (!tr) return;
  const $$ = (s) => [...tr.querySelectorAll(s)], ps = $$(".tr__p"), bs = $$(".tr__na button"), na = tr.querySelector(".tr__na"), fl = $$(".tr__fl button"), nu = tr.querySelector(".tr__nu"), vi = tr.querySelector(".tr__vi"), am = $$(".tr__am i");
  let cur = -1, t = 0, cara = 0, vt = 0;
  const fondo = (p) => {
    const im = p.querySelector(".a"), u = (im.srcset.match(/\S+-400\.webp/) || [""])[0].replace("/img/w/", "/img/amb/").replace("-400.webp", ".webp");
    const x = am[cara ^= 1]; x.style.backgroundImage = `url("${u}")`; x.classList.add("on"); am[cara ^ 1].classList.remove("on");
  };
  /* la pastilla verde se coloca bajo el tipo elegido (cada uno mide lo suyo) */
  const marca = (g) => { na.style.setProperty("--e", g < 0 ? 0 : 1); if (g >= 0) { na.style.setProperty("--x", bs[g].offsetLeft + "px"); na.style.setProperty("--wd", bs[g].offsetWidth + "px"); } };
  const pon = (i) => {
    if (i === cur) return; const vieja = cur; cur = i;
    ps.forEach((p, k) => { p.classList.toggle("an", k < i); if (Math.abs(k - i) < 2) p.classList.add("cerca"); });
    void tr.offsetWidth;
    ps.forEach((p, k) => p.classList.toggle("on", k === i));
    /* las lejanas se quitan del todo (sus fotos no se descargan hasta acercarse) */
    clearTimeout(t); t = setTimeout(() => ps.forEach((p, k) => p.classList.toggle("cerca", Math.abs(k - cur) < 2)), 700);
    const g = +ps[i].dataset.g;
    if (i) fondo(ps[i]); else am.forEach((x) => x.classList.remove("on"));
    tr.dataset.i = i; nu.textContent = i ? `${i} / ${ps.length - 1}` : `${ps.length - 1} proyectos`;
    fl[0].setAttribute("aria-disabled", !i); fl[1].setAttribute("aria-disabled", i === ps.length - 1);
    bs.forEach((b, k) => b.setAttribute("aria-pressed", k === g));
    marca(g);
  };
  const paso = () => (tr.offsetHeight - tr.firstElementChild.offsetHeight) / (ps.length - 1);
  const y0 = () => tr.getBoundingClientRect().top + scrollY;
  let tick = 0;
  const lee = () => { tick = 0; pon(Math.max(0, Math.min(ps.length - 1, Math.round((scrollY - y0()) / paso())))); };
  const req = () => { if (!tick) tick = requestAnimationFrame(lee); };
  const ve = (i) => { scrollTo({ top: y0() + i * paso(), behavior: "instant" }); req(); };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", () => { req(); if (cur >= 0) marca(+ps[cur].dataset.g); }); addEventListener("pageshow", req);
  const pasa = (d) => { const i = cur + d; if (i < 0 || i >= ps.length) return; ve(i); pon(i); vi.textContent = i ? `${i} de ${ps.length - 1}: ${ps[i].querySelector("h2").textContent}` : "Todos los proyectos"; clearTimeout(vt); vt = setTimeout(() => { vi.textContent = ""; }, 3000); };
  fl.forEach((b) => b.addEventListener("click", () => pasa(+b.dataset.ir)));
  addEventListener("keydown", (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.body.classList.contains("nav-open")) return;
    const c = tr.getBoundingClientRect(), m = innerHeight / 2; if (c.top > m || c.bottom < m) return; e.preventDefault(); pasa(d);
  });
  /* índice: al pasar el ratón por un nombre, su foto sale en el abanico y tiñe el fondo */
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
    const f0 = ps[0].querySelector(".tr__f"), v = {};
    const ense = (k) => { Object.values(v).forEach((x) => x.classList.remove("ve")); if (k < 0) { if (!cur) am.forEach((x) => x.classList.remove("on")); return; } if (!v[k]) { const o = ps[k + 1].querySelector(".a"), im = v[k] = document.createElement("img"); im.alt = ""; im.className = "pv"; im.sizes = "30vw"; im.srcset = o.srcset; im.src = o.src; f0.append(im); void im.offsetWidth; } v[k].classList.add("ve"); if (!cur) fondo(ps[k + 1]); };
    const ul = tr.querySelector(".tr__in"); ul.querySelectorAll("a").forEach((a, k) => { a.addEventListener("pointerenter", () => ense(k)); a.addEventListener("focus", () => ense(k)); }); ul.addEventListener("pointerleave", () => ense(-1)); ul.addEventListener("focusout", () => ense(-1));
  }
  bs.forEach((b, g) => b.addEventListener("click", () => ve(ps.findIndex((p) => +p.dataset.g === g))));
  lee();
})();
