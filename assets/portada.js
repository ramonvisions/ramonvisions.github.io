/* Portada: entrada con la foto, frase con fotos por detrás y por delante, estela de «Estelas en Flor» — se carga solo en la portada */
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

/* ---- entrada: al bajar, la foto se mete en la caja; «OTRA MIRADA» se queda a los lados, crece y cruza por detrás con el resto de textos; al final se firma ---- */
(() => {
  const intro = document.querySelector(".intro"), pin = intro && intro.querySelector(".intro__pin"); if (!pin || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const pie = pin.querySelector(".hero__q"), taj = pin.querySelector(".tajo"), sig = pin.querySelector(".intro__sig"), [c1, c2] = pin.querySelectorAll(".cinta");
  const raton = matchMedia("(hover:hover) and (pointer:fine)").matches, ancha = matchMedia("(min-aspect-ratio:23/20)");
  const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mez = (a, b, p) => a + (b - a) * p, suave = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2, blando = (p) => p * p * (3 - 2 * p);
  const pon = (el, k, v) => { const c = el._v || (el._v = {}); if (c[k] === v) return; c[k] = v; k[0] === "-" ? el.style.setProperty(k, v) : (el.style[k] = v); };
  /* firma: tres trazos que se dibujan seguidos */
  const PASO = [0, .61, .83, 1]; sig.innerHTML = `<svg viewBox="-20 -20 1040 980">${(window.rvFirma || []).map((d) => `<path d="${d}" pathLength="1" fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 1" stroke-dashoffset="1" opacity="0"/>`).join("")}</svg>`;
  const trazos = [...sig.querySelectorAll("path")];
  /* cada letra: palabra (k), distancia a la cara (n), orden (i) y sitio dentro de la palabra (x, en em) */
  const ps = [...taj.children].map((s) => ({ s, w: 0 })), ls = ps.flatMap((p, k) => [...p.s.children].map((b, i, a) => ({ b, k, n: k ? i : a.length - 1 - i, i: i + k * 4, x: 0 })));
  const letras = () => { taj.classList.remove("vivo"); ls.forEach((l) => { l.b.style.transform = l.b.style.clipPath = ""; l.b._v = {}; }); taj.style.fontSize = "200px"; ps.forEach((p) => { const r = p.s.getBoundingClientRect(); p.w = r.width / 200; p.x = r.left; }); ls.forEach((l) => { l.x = (l.b.getBoundingClientRect().left - ps[l.k].x) / 200; }); taj.classList.add("vivo"); };
  /* mayúsculas de Space Grotesk: van de .146 a .846 em dentro de su línea */
  const ALTA = .146, BASE = .846, CAJA = .56;
  let vw = 0, vh = 0, pad = 0, W = 0, fi = 0, fh = 0, ff = 0, caja = CAJA, media = 0, y0 = 0, tramo = 1, w2 = 0, libre = .3, fin = .36, A = [], Z = [];
  const mide = () => {
    vw = pin.clientWidth; vh = pin.clientHeight; pad = vw - pie.offsetLeft - pie.offsetWidth; const [o, m] = ps.map((p) => p.w);
    if (ancha.matches) {
      W = Math.max(Math.min(.66 * vw, 1.1 * vh), .92 * vh); caja = CAJA; fin = .36; media = .46 * vh * caja;
      const lado = vw - document.querySelector(".hdr__cta").getBoundingClientRect().right; /* margen del contenido: «MIRADA» acaba ahí */
      fi = Math.min(.08 * vw, (.48 * vw - W * .3) / 3.6, (vw / 2 - lado - W * .3) / m); fh = Math.min((vw / 2 - media - .035 * vh - lado) / m, fi * 1.2); ff = .255 * vh;
      [c1, c2].forEach((c) => { c.style.fontSize = ff.toFixed(1) + "px"; }); w2 = c2.scrollWidth;
    } else {
      const g = vw >= 600; caja = .6; fin = .44; fi = g ? Math.min(.146 * vw, .17 * vh) : .146 * vw; const y = Math.min(g ? 120 : .114 * vh, .184 * vh - BASE * fi); ff = Math.min((vw - 2 * pad) / (m - .05), .22 * vh);
      const x = (vw - (o + m + .24) * fi) / 2, b = (1 - caja) / 2 * vh;
      A = [[x, y], [x + (o + .24) * fi, y]]; /* momento en que el borde de la caja ya ha bajado del texto: antes, las letras no se mueven */ libre = Math.max(.3, fin * (1 - Math.pow(Math.max(0, 1 - (y + BASE * fi + 2) * 2 / vh / (1 - caja)), 1 / 2.2)) + .01); Z = [[pad - .05 * ff, b + .15 * ff - BASE * ff], [vw - pad - m * ff, vh - b - .15 * ff - ALTA * ff]];
    }
    taj.style.fontSize = ff.toFixed(2) + "px"; y0 = intro.getBoundingClientRect().top + scrollY; tramo = Math.max(1, intro.offsetHeight - vh);
  };
  /* s: avance del scroll (con un poco de inercia si hay ratón) · t0: momento en que arranca la aparición · r: ratón */
  let s = 0, meta = 0, t0 = 0, antes = 0, raf = 0, mx = 0, my = 0, dentro = false; const r = { rx: 0, ry: 0, hv: 0 }, rm = { ...r };
  const encoge = (s) => 1 - Math.pow(1 - lim(s / fin), 2.2);
  const pinta = (ahora) => {
    const k = encoge(s), f = 1 - (1 - caja) * k, an = ancha.matches; let llega = true, tras;
    pon(intro, "--sc", f.toFixed(4)); pon(intro, "--rad", (18 * lim(k * 4) / f).toFixed(1) + "px"); pon(intro, "--bw", k.toFixed(4));
    /* aparición: cada letra sube desde su línea de base */
    const sube = (l) => { const e0 = t0 ? lim((ahora - t0 - l.i * 45) / 1000) : 1; if (e0 < 1) llega = false; return e0 >= 1 ? 0 : Math.pow(2, -10 * e0) * (1 - e0); };
    const letra = (l, X, Y, F) => { const q = sube(l) * .86; pon(l.b, "clipPath", q > .001 ? `inset(-.1em -.1em ${(q + .14).toFixed(3)}em -.1em)` : "none"); pon(l.b, "transform", `translate(${X.toFixed(2)}px,${(Y + q * F).toFixed(2)}px) scale(${(F / ff).toFixed(4)})`); };
    if (an) {
      const cx = vw / 2, a = blando(lim((s - .04) / (fin * .85))), hueco = media + .035 * vh, [o, m] = ps.map((p) => p.w);
      const bi = mez(W * .316, hueco, a), bd = mez(W * .3, hueco, a), yh = vh / 2 - (ALTA + BASE) / 2 * fh, y1 = vh / 2 - (.1 + BASE) * ff;
      /* un solo movimiento de aquí al final: la línea echa a andar despacio, coge velocidad constante y crece poco a poco mientras anda */
      const u = lim((s - .42) / .58), v = (u < .4 ? u * u / .8 : u - .2) / .8, p = blando(lim(u / .8)), F = mez(mez(fi, fh, a), ff, p), S = 1.12 * vw * v, junta = mez(1, 0, blando(lim(u / .7))), gi = mez(.17 * ff, bi, junta), gd = mez(.17 * ff, bd, junta), Y = mez(mez(W * .417, yh, a), y1, p);
      ls.forEach((l) => letra(l, cx + (l.k ? gd : -gi - o * F) + l.x * F - S, Y, F));
      const e = (F / ff).toFixed(4), vis = u > 0 ? "visible" : "hidden"; pon(c1, "visibility", vis); pon(c2, "visibility", vis);
      /* al empezar, las dos esperan justo fuera de la pantalla */
      const falta = Math.max(0, vw + 12 - (cx + bd + (m + .34) * fh)) * (1 - blando(lim(u / .6)));
      pon(c1, "transform", `translate3d(${(cx + gd + (m + .34) * F - S + falta).toFixed(1)}px,${Y.toFixed(1)}px,0) scale(${e})`);
      /* segunda línea: entra por el otro lado, a la vez y a la misma velocidad */
      pon(c2, "transform", `translate3d(${(-w2 * F / ff - .06 * ff + 1.12 * vw * v).toFixed(1)}px,${(Y + (BASE + .26 - ALTA) * F).toFixed(1)}px,0) scale(${e})`);
      tras = f * (vw / 2 - Math.max(0, vw - .92 * vh) / 2 * k) < Math.min(bi, bd) - 2;
    } else {
      const u = blando(lim((s - .66) / .34)), borde = (1 - f) / 2 * vh; tras = borde > A[0][1] + BASE * fi + 1;
      ls.forEach((l) => {
        const p = suave(lim((s - libre - l.n * (l.k ? .022 : .012)) / .38)), z = Z[l.k], F = mez(fi, ff, p), va = l.k ? 0 : (vw - 2 * pad - ps[0].w * ff) * u;
        letra(l, mez(A[l.k][0] + l.x * fi, z[0] + l.x * ff, p) + va, mez(A[l.k][1], z[1], p), F);
      });
    }
    if (tras !== taj._t) { taj._t = tras; taj.classList.toggle("tras", tras); }
    const q = lim((s - .62) / .28); trazos.forEach((pa, i) => { const v = lim((q - PASO[i]) / (PASO[i + 1] - PASO[i])); pon(pa, "strokeDashoffset", (1 - v).toFixed(4)); pon(pa, "opacity", v > 0 ? 1 : 0); });
    return llega;
  };
  const paso = (ahora) => {
    const dt = Math.min(50, ahora - antes || 16); antes = ahora; let quieto = true;
    if (raton && Math.abs(meta - s) > .0004) { s += (meta - s) * (1 - Math.exp(-dt / 110)); quieto = false; } else s = meta;
    if (raton) { const c = 1 - Math.exp(-dt / 105); for (const k in r) { if (Math.abs(rm[k] - r[k]) < .002) r[k] = rm[k]; else { r[k] += (rm[k] - r[k]) * c; quieto = false; } pon(intro, "--" + k, r[k].toFixed(3)); } }
    if (!pinta(ahora)) quieto = false;
    raf = quieto ? 0 : requestAnimationFrame(paso);
  };
  const pide = () => { if (!raf) { antes = 0; raf = requestAnimationFrame(paso); } };
  const lee = () => { const y = scrollY - y0; if (y > tramo + vh && meta === 1) return; meta = lim(y / tramo); if (dentro) mira(); pide(); };
  /* la caja se inclina hacia el ratón */
  const mira = () => {
    const f = 1 - (1 - caja) * encoge(meta), x = (mx - vw / 2) / vw, y = (my - vh / 2) / vh, w = Math.min(1, .92 * vh / vw) * f, en = dentro && meta > fin * .8 && Math.abs(x) < w / 2 && Math.abs(y) < f / 2;
    rm.rx = en ? -y / f * 13 : 0; rm.ry = en ? x / w * 13 : 0; rm.hv = en ? 1 : 0; pide();
  };
  if (raton) { pin.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; const c = pin.getBoundingClientRect(); dentro = true; mx = e.clientX - c.left; my = e.clientY - c.top; mira(); }, { passive: true }); pin.addEventListener("pointerleave", () => { dentro = false; mira(); }); }
  const rehaz = () => { mide(); lee(); };
  letras(); mide(); meta = s = lim((scrollY - y0) / tramo);
  /* las letras suben al llegar (si se llega con la página ya bajada, no) */
  const arranca = () => { letras(); mide(); if (s < .02) t0 = performance.now() + (document.getElementById("rv-cortina") ? 620 : 60); pinta(performance.now()); taj.style.opacity = ""; pide(); };
  taj.style.opacity = 0; let ya = false; const una = () => { if (!ya) { ya = true; arranca(); } }; (document.fonts ? document.fonts.load('600 40px "Space Grotesk"', "OTRAMID").then(una, una) : una()); setTimeout(una, 1200);
  addEventListener("scroll", lee, { passive: true }); addEventListener("resize", rehaz); addEventListener("load", rehaz);
})();
