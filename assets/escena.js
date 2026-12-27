/* escena.js — categorías (la palabra y el fondo siguen al álbum que se mira) y álbumes (el fondo toma el color de la foto del centro) */
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  /* fondo ya desenfocado de esa foto (img/amb/, lo crea _herramientas/ambientes.py) */
  const mini = (im) => ((im.getAttribute("srcset") || "").match(/\S+-400\.webp/) || [""])[0].replace("/img/w/", "/img/amb/").replace("-400.webp", ".webp");
  const fondo = (caja) => { const c = $$("i", caja); let k = 0, u = ""; return (n) => { if (n === u) return; u = n; if (!n) return c.forEach((x) => x.classList.remove("on")); const x = c[k ^= 1]; x.style.backgroundImage = `url("${n}")`; x.classList.add("on"); c[k ^ 1].classList.remove("on"); }; };

  /* ---- categorías y tira de la portada ---- */
  $$(".ca").forEach((ca) => {
    const ti = ca.querySelector(".ca__ti"), ms = $$(".ca__m", ca), ws = $$(".ca__w", ca), am = fondo(ca.querySelector(".es-am")); let cur = -2;
    const pon = (i, sinPalabra) => {
      if (i === cur) return; cur = i;
      ms.forEach((m, k) => m.classList.toggle("on", k === i));
      const hay = !sinPalabra && ws.some((w) => +w.dataset.w === i); ws.forEach((w) => w.classList.toggle("on", hay ? +w.dataset.w === i : !w.dataset.w));
      am(i < 0 ? "" : mini(ms[i].querySelector(".a")));
    };
    const tira = () => ti.scrollWidth > ti.clientWidth + 4;
    const centro = () => { const c = ti.getBoundingClientRect(), x = c.left + c.width * Math.min(1, Math.max(0, ti.scrollLeft / Math.max(1, ti.scrollWidth - ti.clientWidth))); let b = 0, d = 1e9; ms.forEach((m, k) => { const r = m.getBoundingClientRect(), q = Math.abs(r.left + r.width / 2 - x); if (q < d) { d = q; b = k; } }); return b; };
    let raf = 0, dentro = false; const sigue = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (tira() && !dentro) pon(centro()); }); };
    ti.addEventListener("scroll", () => { ca.classList.add("movida"); sigue(); }, { passive: true });
    let sale = 0;
    ms.forEach((m, k) => {
      m.addEventListener("pointerenter", (e) => { if (e.pointerType === "touch") return; clearTimeout(sale); dentro = true; pon(k); });
      m.addEventListener("pointerleave", (e) => { if (e.pointerType === "touch") return; sale = setTimeout(() => { dentro = false; pon(tira() && ca.classList.contains("movida") ? centro() : -1); }, 140); });
      m.addEventListener("focus", () => m.matches(":focus-visible") && pon(k)); m.addEventListener("blur", () => !dentro && pon(-1));
    });
    /* con el ratón, la tira se arrastra */
    let g = null;
    ti.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button || !tira()) return; g = { x: e.clientX, s: ti.scrollLeft, m: 0 }; });
    addEventListener("pointermove", (e) => { if (!g) return; const d = e.clientX - g.x; g.m = Math.max(g.m, Math.abs(d)); if (g.m > 5) { ti.classList.add("arr"); ti.scrollLeft = g.s - d; } });
    addEventListener("pointerup", () => { if (!g) return; const m = g.m; g = null; if (m > 5) { ti.dataset.no = 1; setTimeout(() => { delete ti.dataset.no; ti.classList.remove("arr"); }, 60); } });
    ti.addEventListener("dragstart", (e) => e.preventDefault());
    addEventListener("click", (e) => { if (ti.dataset.no && ti.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    $$("[data-ir]", ca).forEach((b) => b.addEventListener("click", () => { dentro = false; ti.scrollBy({ left: +b.dataset.ir * (ms[1] ? ms[1].offsetLeft - ms[0].offsetLeft : ti.clientWidth) * (innerWidth > 1099 ? 2 : 1), behavior: "smooth" }); }));
    pon(-1);
    /* en el móvil, el álbum centrado se abre y tiñe el fondo; el título de la página no cambia hasta que se desliza la tira */
    if (tira() && matchMedia("(max-width:809.98px)").matches) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); setTimeout(() => { if (cur < 0) pon(centro(), true); }, 900); }, { threshold: .5 }).observe(ti);
  });

  /* marcador de cada partido: los goles suben de 0 al resultado al verlo. El índice salta a su partido */
  const pas = $$(".pa"); if (pas.length) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add("ve"); } }), { threshold: .5 }); pas.forEach((p) => io.observe(p)); }
  $$(".pa-i a").forEach((a) => a.addEventListener("click", (e) => { const d = document.getElementById(a.hash.slice(1)); if (!d || !window.rvIr) return; e.preventDefault(); window.rvIr(d.getBoundingClientRect().top + scrollY - 28); d.tabIndex = -1; d.focus({ preventScroll: true }); history.replaceState(null, "", a.hash); }));

  /* ---- álbumes ---- */
  const al = document.querySelector(".al");
  if (al) {
    const caja = al.querySelector(".al__fo .es-am"), am = caja && fondo(caja), figs = $$(".masonry figure, .expo figure, .strip figure, .strip img", al); let t = 0;
    if (am && figs.length) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const im = e.target.matches("img") ? e.target : e.target.querySelector("img"); if (!im) return; clearTimeout(t); t = setTimeout(() => am(mini(im)), 120); }), { rootMargin: "-48% 0px -48% 0px" });
      figs.forEach((f) => io.observe(f)); const p = figs[0].matches("img") ? figs[0] : figs[0].querySelector("img"); if (p) am(mini(p));
    }
    const pal = al.querySelector(":scope>.es-w"); let raf = 0, b0 = ""; const lee = () => { raf = 0; const b = (1 - .86 * Math.min(1, Math.max(0, (scrollY - innerHeight * .12) / (innerHeight * .5)))).toFixed(2); if (pal && b !== b0) { b0 = b; pal.style.setProperty("--b", b); } };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(lee); }, { passive: true }); lee();
  }
})();

/* páginas legales: el índice marca el apartado que se está leyendo */
(() => {
  const as = [...document.querySelectorAll(".lg nav a")]; if (!as.length) return;
  const hs = as.map((a) => document.getElementById(a.hash.slice(1))); let raf = 0;
  const lee = () => { raf = 0; let k = 0; hs.forEach((h, i) => { if (h && h.getBoundingClientRect().top < innerHeight * .32) k = i; }); if (innerHeight + scrollY > document.documentElement.scrollHeight - 4) k = Math.max(k, 0); as.forEach((a, i) => a.classList.toggle("on", i === k)); };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(lee); }, { passive: true }); lee();
})();

/* 404: el visor busca foco solo hasta que lo coge el ratón o el dedo */
(() => {
  const nf = document.querySelector(".nf4"); if (!nf) return;
  let x = .5, y = .46, tx = x, ty = y, mano = -1e9; const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const m = (e) => { const r = nf.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; mano = performance.now(); if (quieto) { x = tx; y = ty; pon(); } };
  const pon = () => { nf.style.setProperty("--x", (x * 100).toFixed(2) + "%"); nf.style.setProperty("--y", (y * 100).toFixed(2) + "%"); };
  nf.addEventListener("pointermove", m); nf.addEventListener("pointerdown", m); if (quieto) return;
  const paso = (t) => { requestAnimationFrame(paso); if (document.hidden) return; if (t - mano > 2200) { const s = t / 1000; tx = .5 + Math.sin(s * .55) * .27; ty = .45 + Math.sin(s * .83 + 1) * .12; } x += (tx - x) * .09; y += (ty - y) * .09; pon(); };
  requestAnimationFrame(paso);
})();
