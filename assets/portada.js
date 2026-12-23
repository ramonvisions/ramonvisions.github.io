/* Portada: frase con fotos por detrás y por delante, estela de «Estelas en Flor» e inclinación de la foto principal — se carga solo en la portada */
/* ---- «Cada foto cuenta algo.»: la frase cruza la pantalla al bajar; las fotos van a otra velocidad según lo cerca que estén ---- */
(() => {
  const co = document.querySelector(".co"); if (!co || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const h2 = co.querySelector("h2"), st = co.firstElementChild, movil = matchMedia("(max-width:809.98px)").matches;
  let ims = [...co.querySelectorAll(".co__fs img")];
  /* [momento en que pasa por el centro (0-1), velocidad, arriba (svh), alto (svh)]; las de velocidad > 1 van por delante de la frase */
  const P = [[-.04, .72, 9, 27], [.03, 1.32, 58, 38], [.11, .8, 66, 25], [.17, 1.45, -3, 42], [.25, .7, 12, 24], [.31, 1.28, 60, 36], [.4, .82, 5, 30], [.46, 1.5, 56, 47], [.53, .74, 13, 23], [.6, 1.34, -4, 40], [.67, .78, 67, 26], [.75, 1.42, 57, 42], [.82, .72, 8, 28], [.9, 1.3, 0, 37], [.99, .8, 64, 28], [1.05, 1.4, 55, 41]];
  co.classList.add("vivo");
  ims.forEach((im, i) => { const p = P[i % P.length]; im.style.setProperty("--y", p[2]); im.style.setProperty("--h", p[3]); im.style.setProperty("--ar", (im.getAttribute("width") / im.getAttribute("height")).toFixed(3)); im.classList.toggle("d", p[1] > 1); });
  /* en el móvil, menos fotos a la vez: cada una es una capa que hay que mover */
  const Q = ims.map((_, i) => P[i % P.length]); if (movil) { [2, 6, 8, 12, 14].forEach((i) => ims[i]?.classList.add("so")); }
  ims = ims.map((im, i) => ({ im, p: Q[i], v: null })).filter((o) => !o.im.classList.contains("so"));
  let W = 0, vw = 0, H = 0, alto = 0, y0 = 0, raf = 0;
  const mide = () => { vw = document.documentElement.clientWidth; W = h2.offsetWidth; H = st.offsetHeight; const r = co.getBoundingClientRect(); alto = r.height; y0 = r.top + scrollY; ims.forEach((o) => { o.w = o.im.offsetWidth; }); lee(); };
  const lee = () => {
    raf = 0; const top = y0 - scrollY; if (top + alto < -50 || top > H + 50) return;
    const t = -top / Math.max(1, alto - H), va = W - vw * .42;
    h2.style.transform = `translate3d(${(vw * .24 - va * t).toFixed(1)}px,0,0)`;
    ims.forEach((o) => { const x = vw / 2 + va * o.p[1] * (o.p[0] - t) - o.w / 2, v = x < vw + 80 && x > -o.w - 80; if (v) o.im.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; if (v !== o.v) { o.v = v; o.im.style.visibility = v ? "" : "hidden"; } });
  };
  const req = () => { if (!raf) raf = requestAnimationFrame(lee); };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", mide); mide(); document.fonts?.ready.then(mide); addEventListener("load", mide); new ResizeObserver(mide).observe(document.body);
})();

/* ---- Estelas en Flor: copias de la foto que siguen al ratón con retraso, como un barrido de cámara ---- */
(() => {
  const ef = document.querySelector(".ef"); if (!ef || !matchMedia("(hover:hover) and (pointer:fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const f = ef.querySelector(".ef__f"); let cs = null, tx = 0, ty = 0, raf = 0;
  const paso = () => { let q = false; cs.forEach((c, k) => { const e = .14 / (1 + k * 1.1); c.x += (tx - c.x) * e; c.y += (ty - c.y) * e; if (Math.abs(tx - c.x) + Math.abs(ty - c.y) > .02) q = true; c.i.style.transform = `translate3d(${c.x.toFixed(2)}%,${c.y.toFixed(2)}%,0)`; }); raf = q ? requestAnimationFrame(paso) : 0; };
  const mueve = (e) => {
    if (!cs) { cs = [{ i: f, x: 0, y: 0 }]; for (let k = 0; k < 3; k++) { const c = f.cloneNode(); c.alt = ""; c.setAttribute("aria-hidden", "true"); (cs[k].i).after(c); cs.push({ i: c, x: 0, y: 0 }); } }
    const r = ef.getBoundingClientRect(); tx = (.5 - (e.clientX - r.left) / r.width) * 13; ty = (.5 - (e.clientY - r.top) / r.height) * 13; if (!raf) raf = requestAnimationFrame(paso);
  };
  ef.addEventListener("pointermove", mueve); ef.addEventListener("pointerleave", () => { tx = ty = 0; if (cs && !raf) raf = requestAnimationFrame(paso); });
})();

/* ---- ventana y firma de la portada: se inclinan hacia el ratón, igual que las tarjetas de los álbumes ---- */
(() => {
  const intro = document.querySelector(".intro"), pin = intro && intro.querySelector(".intro__pin"), sig = intro && intro.querySelector(".intro__sig"), hero = intro && intro.querySelector(".hero");
  if (!pin || !sig || !hero || !matchMedia("(hover:hover) and (pointer:fine)").matches || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const v = { rx: 0, ry: 0, hv: 0 }, t = { rx: 0, ry: 0, hv: 0 }; let raf = 0, mx = 0, my = 0, dentro = false;
  const paso = () => {
    let queda = false;
    for (const k in v) { v[k] += (t[k] - v[k]) * .14; if (Math.abs(t[k] - v[k]) < .002) v[k] = t[k]; else queda = true; intro.style.setProperty("--" + k, v[k].toFixed(4)); }
    raf = queda ? requestAnimationFrame(paso) : 0;
  };
  const mira = () => {
    const sc = parseFloat(intro.style.getPropertyValue("--sc")) || 1, bw = parseFloat(intro.style.getPropertyValue("--bw")) || 0, p = pin.getBoundingClientRect();
    /* zona sensible: la ventana o la firma, lo que sea más grande */
    const w = Math.max(sig.offsetWidth, Math.min(hero.offsetWidth, hero.offsetHeight * .92) * sc), h = Math.max(sig.offsetHeight, hero.offsetHeight * sc);
    const x = (mx - p.left - p.width / 2) / w, y = (my - p.top - p.height / 2) / h;
    if (dentro && bw > .9 && Math.abs(x) < .5 && Math.abs(y) < .5) {
      t.rx = -y * 14; t.ry = x * 14; t.hv = 1;
      intro.style.setProperty("--gx", (50 + x * w / sc / hero.offsetWidth * 100).toFixed(1) + "%"); intro.style.setProperty("--gy", (50 + y * h / sc / hero.offsetHeight * 100).toFixed(1) + "%");
    } else t.rx = t.ry = t.hv = 0;
    if (!raf) raf = requestAnimationFrame(paso);
  };
  pin.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; dentro = true; mx = e.clientX; my = e.clientY; mira(); }, { passive: true });
  pin.addEventListener("pointerleave", () => { dentro = false; mira(); });
  addEventListener("scroll", () => { if (dentro) mira(); }, { passive: true });
})();
