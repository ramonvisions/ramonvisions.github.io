/* regla del lateral: la regla entera es la página. Las partes son las secciones con data-rg="Nombre"; «Inicio» y «Contacto» (el pie) se ponen solas.
   Cada letra va suelta: en la pila está en horizontal; al acercarse su parte sube, gira y se coloca en vertical en la regla (la última letra sale primero) */
(() => {
  if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  const partes = [...document.querySelectorAll("[data-rg]")]; if (!partes.length) return;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches, html = document.documentElement, cabe = matchMedia("(min-width:1280px) and (min-height:560px)");
  const nuevo = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e; };
  const rg = nuevo("nav", "rg"); rg.setAttribute("aria-label", "Partes de esta página");
  const sombra = nuevo("div", "rg__s", rg), rayas = nuevo("div", "rg__r", rg), marca = nuevo("div", "rg__p", rg), zona = nuevo("div", "rg__z", rg); [sombra, rayas, marca, zona].forEach((e) => e.setAttribute("aria-hidden", "true"));
  const A = 84, B = 30, FOCAL = [18, 24, 35, 50, 70, 100, 135], R = [], NUM = [];
  for (let k = 0; k <= 96; k++) R.push([nuevo("i", "", rayas), k / 96]);
  FOCAL.forEach((f) => { const y = Math.log(f / 18) / Math.log(7.5), b = nuevo("b", "", rayas); b.textContent = f; NUM.push({ b, y }); R.push([nuevo("i", "m", rayas), y], [b, y]); });
  const arriba = (e) => e.getBoundingClientRect().top + scrollY;
  const N = [["Inicio", null], ...partes.map((e) => [e.dataset.rg, e]), ["Contacto", document.querySelector(".ftr")]].filter(([, e], i) => !i || e).map(([t, e], i) => {
    const a = nuevo("a", "", rg); a.setAttribute("aria-label", t); if (e && !e.id) e.id = t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W+/g, "-"); a.href = "#" + (e ? e.id : "top");
    a.addEventListener("click", (ev) => { if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); scrollTo({ top: e ? Math.min(M, arriba(e)) : 0, behavior: quieto ? "instant" : "smooth" }); if (ev.detail === 0) { const d = e || document.getElementById("main"); d.tabIndex = -1; d.style.outline = "0"; d.focus({ preventScroll: true }); } });
    const toca = nuevo("s", "", a), letras = [...t].map((c) => { const u = nuevo("u", "", a); u.textContent = c; u.setAttribute("aria-hidden", "true"); return u; });
    return { t, a, e, toca, letras, raya: i ? nuevo("i", "s", rayas) : null, y: 0, u: -1 };
  });
  document.body.append(rg); html.classList.add("con-rg");
  const cx = document.createElement("canvas").getContext("2d");
  let H = 0, L = 0, M = 1, F = 20, E = 15, X = 27, BORDE = 17, FILA = 21, cur = -1, faltan = -1, corre = 0, pv = -1;
  const lim = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), suave = (t) => t * t * (3 - 2 * t);
  function mide() {
    if (!cabe.matches) return;
    H = innerHeight; L = H - A - B; M = Math.max(1, html.scrollHeight - H);
    const grande = innerWidth >= 1600; E = grande ? 18 : 15; X = grande ? 36 : 27; BORDE = grande ? 22 : 17; FILA = grande ? 26 : 21;
    /* anchos de las letras, en em */
    cx.font = '600 100px "Space Grotesk"'; let total = 0;
    N.forEach((n) => { n.c = [...n.t].map((c, i) => (cx.measureText(n.t.slice(0, i)).width + cx.measureText(c).width / 2) / 100 - .03 * i); n.w = cx.measureText(n.t).width / 100 - .03 * n.t.length; total += n.w; });
    F = Math.min(grande ? 26 : 21, (L - 14 * (N.length - 1)) / total); rg.style.setProperty("--f", F + "px");
    /* sitio de cada nombre: desde la raya de su parte hacia abajo, sin montarse ni salirse */
    let libre = 0; N.forEach((n) => { n.y = n.e ? lim((arriba(n.e) - H * .4) / M) : 0; n.s0 = n.y - H * .58 / M; n.top = libre = Math.max(A + L * n.y + (n.e ? 5 : 0), libre); libre += n.w * F + 14; });
    let tope = A + L; for (let i = N.length - 1; i >= 0; i--) { N[i].top = Math.min(N[i].top, tope - N[i].w * F); tope = N[i].top - 14; }
    N.forEach((n, i) => { n.fila = H - 28 - (N.length - 1 - i) * FILA; n.letras.forEach((u) => { u.style.fontSize = F.toFixed(2) + "px"; }); if (n.raya) n.raya.style.top = (A + L * n.y).toFixed(1) + "px"; n.u = -1; });
    R.forEach(([e, y]) => { e.style.top = (A + L * y).toFixed(1) + "px"; });
    NUM.forEach((k) => { const y = A + L * k.y; k.py = y; k.tapa = N.some((n) => y > n.top - 12 && y < n.top + n.w * F + 12); });
    faltan = cur = -1; pv = lim(scrollY / M); pinta(pv);
  }
  /* u: 0 en la pila, 1 en la regla */
  function pon(n, u) {
    if (n.u === u) return; n.u = u; const k = n.letras.length, d = .34, x1 = -X, base = n.top + n.w * F, x0 = -BORDE - n.w * E;
    n.letras.forEach((l, i) => {
      const t = lim(u * (1 + d) - d * (1 - i / (k - 1 || 1))), g = suave(lim(t / .38)), v = suave(t);
      const x = x0 + n.c[i] * E + (x1 - x0 - n.c[i] * E) * g, y = n.fila + (base - n.c[i] * F - n.fila) * v, s = E / F + (1 - E / F) * v;
      l.style.transform = `translate(${(rgW + x).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) rotate(${(-90 * g).toFixed(1)}deg) scale(${s.toFixed(3)})`;
    });
    const z = n.toca.style; if (u > .5) { z.right = X - 14 + "px"; z.width = "28px"; z.top = n.top - 5 + "px"; z.height = n.w * F + 10 + "px"; } else { z.right = BORDE - 3 + "px"; z.width = n.w * E + 8 + "px"; z.top = n.fila - FILA / 2 + "px"; z.height = FILA + "px"; }
  }
  let rgW = 54;
  function pinta(p) {
    rgW = rg.offsetWidth; marca.style.transform = `translate3d(0,${(A + L * p).toFixed(1)}px,0)`;
    let k = 0, q = 0; N.forEach((n, i) => { if (p >= n.y - .002) k = i; const u = !n.e || quieto ? 1 : lim((p - n.s0) / (n.y - n.s0)); if (u < .5) q++; pon(n, u); });
    if (k !== cur) { cur = k; N.forEach((n, i) => (i === k ? n.a.setAttribute("aria-current", "true") : n.a.removeAttribute("aria-current"))); }
    if (q !== faltan) { faltan = q; sombra.style.opacity = q ? 1 : 0; sombra.style.transform = `scaleY(${((q * FILA + 46) / 210).toFixed(3)})`; const y0 = H - 28 - (q - .5) * FILA - 14; NUM.forEach((m) => m.b.classList.toggle("no", m.tapa || (q > 0 && m.py > y0))); }
  }
  /* sigue al scroll con un poco de inercia */
  let antes = 0;
  function paso(t) { const d = Math.min(50, t - antes || 16); antes = t; const f = lim(scrollY / M); pv += (f - pv) * (quieto ? 1 : 1 - Math.pow(.0018, d / 1000 * 1.6)); if (Math.abs(f - pv) < .00012) pv = f; pinta(pv); if (pv !== f) requestAnimationFrame(paso); else corre = 0; }
  addEventListener("scroll", () => { if (!corre && cabe.matches) { corre = 1; antes = performance.now(); requestAnimationFrame(paso); } }, { passive: true });
  let espera = 0; const otra = () => { clearTimeout(espera); espera = setTimeout(mide, 120); };
  addEventListener("resize", otra); new ResizeObserver(otra).observe(document.body); document.fonts && document.fonts.load('600 20px "Space Grotesk"').then(mide, mide);
  /* arrastrar la franja de las rayas mueve la página */
  let g = null;
  zona.addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); zona.setPointerCapture(e.pointerId); g = { y: e.clientY, s: scrollY }; });
  zona.addEventListener("pointermove", (e) => { if (g) scrollTo({ top: g.s + (e.clientY - g.y) * M / L, behavior: "instant" }); });
  ["pointerup", "pointercancel"].forEach((t) => zona.addEventListener(t, () => { g = null; }));
  mide();
})();
