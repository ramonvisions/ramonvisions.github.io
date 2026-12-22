/* Portada: mosaico de fotos y grano del bloque «Sobre mí» — se carga solo en la portada; usa las utilidades de efectos.js (window.RV) */
window.RV && window.RV.tras(() => {
(() => {
  if (!window.RV) return;
  const { $, $$, root, reduce, fine, io, clamp } = window.RV;
  /* mosaico (como "Scroll Images" de Framer): 9 columnas de 2 fotos que suben, se desplazan en horizontal,
     se atenúan y llevan encima un texto que se escribe con el scroll */
  const mos = $(".mosaic");
  if (mos) {
    const imgs = $$("img", mos), h2 = $(".mosaic__t", mos);
    const mask = document.createElement("div"); mask.className = "mos__mask";
    const strip = document.createElement("div"); strip.className = "mos__strip";
    for (let c = 0; c < imgs.length; c += 2) {
      const col = document.createElement("div"); col.className = "mos__col";
      imgs.slice(c, c + 2).forEach((im) => col.append(im)); strip.append(col);
    }
    mask.append(strip); mos.insertBefore(mask, mos.firstChild);
    mask.setAttribute("role", "region"); mask.setAttribute("aria-label", "Fotos destacadas (desliza en horizontal)");
    const fo = () => { if (mask.scrollWidth > mask.clientWidth + 1) mask.tabIndex = 0; else mask.removeAttribute("tabindex"); };
    fo(); addEventListener("resize", fo, { passive: true }); addEventListener("load", fo);
    const ys = [2000, 1400, 700, 1400, 2000, 700, 1400, 2000, 700];
    imgs.forEach((im, i) => { const c = Math.floor(i / 2); im.style.setProperty("--y", Math.round(ys[c % ys.length] * Math.min(1, innerHeight / 900 + .2)) + "px"); im.style.setProperty("--d", (c * .04) + "s"); });
    if (!reduce) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); mos.classList.add("rv-on"); }, { threshold: .1 }).observe(mos);
    else mos.classList.add("rv-on");

    /* texto que se escribe */
    let full = "", tA, tB, tC, count = -1, size = 0;
    if (h2) {
      full = h2.dataset.type || h2.textContent.trim(); h2.removeAttribute("data-type");
      h2.setAttribute("aria-label", full); h2.textContent = "";
      const wrap = document.createElement("span"); wrap.setAttribute("aria-hidden", "true"); wrap.className = "tw";
      tA = document.createTextNode(""); tB = document.createElement("span"); tB.className = "tw__b"; tC = document.createElement("span"); tC.className = "tw__r";
      wrap.append(tA, tB, tC); h2.append(wrap);
    }
    const setText = (n) => {
      if (n === count || !h2) return; count = n;
      const s = full.slice(0, n), cur = document.createElement("i"); cur.className = "tw__c";
      tA.nodeValue = s.slice(0, -1); tB.textContent = s.slice(-1); tB.append(cur); tC.textContent = full.slice(n);
    };
    const mob = matchMedia("(max-width:809.98px)");
    let ia = 0, ib = 0, x = 0, ticking = false;
    const medir = () => {
      const r = strip.getBoundingClientRect(), vw = document.documentElement.clientWidth || innerWidth;
      const l = r.left - x, rr = r.right - x;
      ia = -l; ib = vw - rr; if (ib > ia) ia = ib = 0;
      if (h2) { size = Math.max(28, Math.min(104, h2.clientWidth * .08)); h2.style.fontSize = size + "px"; }
      frame();
    };
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const frame = () => {
      ticking = false; const vh = innerHeight;
      if (mob.matches) { setText(full.length); strip.style.transform = ""; mask.style.opacity = ""; return; }
      if (reduce) { setText(full.length); return; }
      const r = strip.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh + r.height)), m = clamp(p);
      x = ia + (ib - ia) * m; strip.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      const mr = mask.getBoundingClientRect(), pc = clamp((vh * .95 - (mr.top + mr.height / 2)) / (vh * .55));
      mask.style.opacity = (1 - .72 * pc).toFixed(3);
      if (h2) { const t = h2.getBoundingClientRect(); setText(Math.round(clamp((vh * .9 - t.top) / (vh * .55)) * full.length)); }
    };
    const tick = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    addEventListener("scroll", tick, { passive: true }); addEventListener("resize", medir);
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(medir).observe(mask);
    setText(reduce ? full.length : 0); medir(); addEventListener("load", medir);
  }

})();

/* ---- grano de película animado sobre el fondo negro de "Sobre mí" (sin vídeo: se dibujan en un canvas) ---- */
(() => {
  const wrap = document.querySelector(".intro-wrap"), ab = wrap && wrap.querySelector(".about--c");
  if (!wrap || !ab) return;
  const cv = document.createElement("canvas"); cv.className = "about-fx"; cv.setAttribute("aria-hidden", "true");
  wrap.insertBefore(cv, wrap.firstChild);
  const cx = cv.getContext("2d"); if (!cx) { cv.remove(); return; }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, mob = matchMedia("(max-width:809.98px)");
  const S = .6; let W = 0, H = 0, vis = false, raf = 0, last = 0, lines = [], grain = null;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ra = (a, b) => a + (b - a) * rnd();
  const build = () => {
    seed = 7; const n = 0; lines = [];
    for (let k = 0; k < n; k++) lines.push({
      x: ra(.04, .96), y: ra(.05, .95), r: ra(26, 105) * S, ax: ra(.02, .06), ay: ra(.02, .07),
      sx: ra(.04, .1), sy: ra(.05, .12), px: ra(0, 6.28), py: ra(0, 6.28), pp: ra(0, 6.28), sp: ra(.15, .4),
      al: ra(.05, .11), lime: k % 5 === 2
    });
    const g = document.createElement("canvas"); g.width = g.height = 128; const gx = g.getContext("2d"), im = gx.createImageData(128, 128);
    for (let i = 0; i < im.data.length; i += 4) { const v = rnd() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    gx.putImageData(im, 0, 0); grain = cx.createPattern(g, "repeat");
  };
  const draw = (t) => {
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = "lighter";
    for (const l of lines) {
      const x = (l.x + l.ax * Math.sin(t * l.sx + l.px)) * W, y = (l.y + l.ay * Math.sin(t * l.sy + l.py)) * H;
      const a = l.al * (.7 + .3 * Math.sin(t * l.sp + l.pp)), c = l.lime ? "210,255,2" : "255,255,255";
      const g = cx.createRadialGradient(x, y, 0, x, y, l.r);
      g.addColorStop(0, "rgba(" + c + "," + a * .55 + ")"); g.addColorStop(.7, "rgba(" + c + "," + a * .8 + ")");
      g.addColorStop(.92, "rgba(" + c + "," + a + ")"); g.addColorStop(1, "rgba(" + c + ",0)");
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, l.r, 0, 6.283); cx.fill();
    }
    if (grain) {
      const k = Math.floor(t * 12); cx.globalCompositeOperation = "source-over"; cx.globalAlpha = .05;
      cx.setTransform(1, 0, 0, 1, (k * 53) % 128, (k * 97) % 128); cx.fillStyle = grain;
      cx.fillRect(-128, -128, W + 256, H + 256); cx.globalAlpha = 1; cx.setTransform(1, 0, 0, 1, 0, 0);
    }
  };
  const size = () => {
    const top = ab.offsetTop, h = Math.max(0, wrap.offsetHeight - top);
    cv.style.top = top + "px"; cv.style.height = h + "px";
    W = cv.width = Math.round(wrap.clientWidth * S); H = cv.height = Math.round(h * S);
    build(); draw(reduce ? 0 : performance.now() / 1000);
  };
  const loop = (ms) => {
    raf = vis ? requestAnimationFrame(loop) : 0;
    if (ms - last < 33) return; last = ms; draw(ms / 1000);
  };
  if (!reduce) new IntersectionObserver(([e]) => {
    vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(loop);
  }, { rootMargin: "100px" }).observe(cv);
  addEventListener("resize", size); addEventListener("load", size);
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(size).observe(wrap);
  size();
})();
});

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
