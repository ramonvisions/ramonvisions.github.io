/* Portada: entrada con la foto, frase con fotos por detrás y por delante, estela de «Estelas en Flor» — se carga solo en la portada */
/* ---- «Cada foto cuenta algo.»: la frase cruza la pantalla al bajar; las fotos van a otra velocidad según lo cerca que estén ---- */
(() => {
  const co = document.querySelector(".co"); if (!co || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const h2 = co.querySelector("h2"), st = co.firstElementChild, movil = matchMedia("(max-width:809.98px)").matches;
  let ims = [...co.querySelectorAll(".co__fs img")];
  /* [momento en que pasa por el centro (0-1), velocidad, arriba (svh), alto (svh)]; las de velocidad > 1 van por delante de la frase */
  const P = [[-.04, .72, 9, 27], [.03, 1.32, 58, 38], [.11, .8, 66, 25], [.17, 1.45, -3, 42], [.25, .7, 12, 24], [.31, 1.28, 60, 36], [.4, .82, 5, 30], [.46, 1.5, 56, 47], [.53, .74, 13, 23], [.6, 1.34, -4, 40], [.67, .78, 67, 26], [.75, 1.42, 57, 42], [.82, .72, 8, 28], [.9, 1.3, 0, 37], [.99, .8, 64, 28], [1.05, 1.4, 55, 41]];
  /* en el móvil, dos filas: la de arriba por detrás de la frase y la de abajo por delante, con las alturas un poco descolocadas */
  const M = ims.map((_, i) => { const k = i >> 1, y = [0, 3, -2, 2][k % 4]; return i % 2 ? [.035 + k * .132, 1.3, 59 + y, [36, 31, 38, 33][k % 4]] : [-.04 + k * .145, .78, 13 + y, [27, 23, 25, 29][k % 4]]; });
  const Q = ims.map((_, i) => (movil ? M : P)[i % P.length]);
  co.classList.add("vivo");
  ims.forEach((im, i) => { const p = Q[i]; im.style.setProperty("--y", p[2]); im.style.setProperty("--h", p[3]); im.style.setProperty("--ar", (im.getAttribute("width") / im.getAttribute("height")).toFixed(3)); im.classList.toggle("d", p[1] > 1); });
  ims = ims.map((im, i) => ({ im, p: Q[i], v: null }));
  let W = 0, vw = 0, H = 0, alto = 0, y0 = 0, raf = 0;
  const mide = () => { vw = document.documentElement.clientWidth; W = h2.offsetWidth; H = st.offsetHeight; const r = co.getBoundingClientRect(); alto = r.height; y0 = r.top + scrollY; ims.forEach((o) => { o.w = o.im.offsetWidth; }); lee(); };
  const lee = () => {
    raf = 0; const top = y0 - scrollY; if (top + alto < -50 || top > H + 50) return;
    const u = -top / Math.max(1, alto - H), t = u < 0 ? u * .14 : u > 1 ? 1 + (u - 1) * .14 : u /* al entrar y al salir la escena casi se para: así nunca se ve vacía */, va = W - vw * .42;
    h2.style.transform = `translate3d(${(vw * .24 - va * t).toFixed(1)}px,0,0)`;
    ims.forEach((o) => { const x = vw / 2 + va * o.p[1] * (o.p[0] - t) - o.w / 2, v = x < vw + 80 && x > -o.w - 80; if (v) o.im.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; if (v !== o.v) { o.v = v; o.im.style.visibility = v ? "" : "hidden"; } });
  };
  const req = () => { if (!raf) raf = requestAnimationFrame(lee); };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", mide); mide(); document.fonts?.ready.then(mide); addEventListener("load", mide); new ResizeObserver(mide).observe(document.body);
})();

/* ---- Estelas en Flor: la foto se arrastra como un barrido de cámara. El ratón (o el dedo) deja estelas en la dirección en que se mueve y se borran solas; bajar por la página también la barre un poco ---- */
(() => {
  const ef = document.querySelector(".ef"); if (!ef || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const f = ef.querySelector(".ef__f"), NX = 56, NY = 40, U = new Float32Array(NX * NY), V = new Float32Array(NX * NY), px = new Uint8Array(NX * NY * 4);
  let gl = null, cv = null, uz = null, raf = 0, ant = 0, ver = false, py = scrollY, barr = 0, ult = null;
  const VS = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}",
    FS = "precision mediump float;varying vec2 u;uniform sampler2D I,F;uniform vec2 z;uniform float b;float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 v=(texture2D(F,vec2(u.x,1.-u.y)).xy-.5020)*.8;v.y+=b;vec2 c=vec2(u.x-.5,.5-u.y)*z+.5;vec3 s=vec3(0.),m=vec3(0.);float j=r(gl_FragCoord.xy)-.5;for(int i=0;i<22;i++){vec3 t=texture2D(I,c-v*z*(float(i)+j)/21.).rgb;s+=t;m=max(m,t);}float k=min(1.,length(v)*5.);gl_FragColor=vec4(mix(s/22.,m,k*.32),1.);}";
  const crea = () => {
    if (cv || !f.complete || !f.naturalWidth) return; cv = document.createElement("canvas"); cv.className = "ef__f ef__c"; cv.setAttribute("aria-hidden", "true");
    gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" }); if (!gl) return;
    const P = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([t, c]) => { const h = gl.createShader(t); gl.shaderSource(h, c); gl.compileShader(h); gl.attachShader(P, h); }); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { gl = null; return; } gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, "p"); const a = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const tex = (n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); };
    tex(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f); tex(1);
    gl.uniform1i(gl.getUniformLocation(P, "I"), 0); gl.uniform1i(gl.getUniformLocation(P, "F"), 1); uz = [gl.getUniformLocation(P, "z"), gl.getUniformLocation(P, "b")];
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); gl = null; cv.remove(); }); mide(); f.after(cv);
  };
  /* mismo encuadre que la foto (object-fit:cover) */
  const mide = () => { if (!gl) return; const w = f.offsetWidth, h = f.offsetHeight, e = Math.min(1, 1100 / w); cv.width = Math.round(w * e); cv.height = Math.round(h * e); gl.viewport(0, 0, cv.width, cv.height); const q = (w / h) / (f.naturalWidth / f.naturalHeight); gl.uniform2f(uz[0], q > 1 ? 1 : q, q > 1 ? 1 / q : 1); pinta(); };
  const pinta = () => {
    for (let i = 0; i < U.length; i++) { px[i * 4] = Math.max(0, Math.min(255, 128 + U[i] * 127)); px[i * 4 + 1] = Math.max(0, Math.min(255, 128 + V[i] * 127)); px[i * 4 + 3] = 255; }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NX, NY, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.uniform1f(uz[1], barr); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const paso = (t) => {
    raf = 0; if (!gl) return; const dt = Math.min(.05, (t - (ant || t - 16)) / 1000); ant = t; const d = Math.exp(-dt * 1.15); let mx = 0;
    /* se borra y se extiende un poco, como tinta */
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = y * NX + x, l = x ? i - 1 : i, r = x < NX - 1 ? i + 1 : i, a = y ? i - NX : i, b = y < NY - 1 ? i + NX : i; U[i] = (U[i] * .88 + (U[l] + U[r] + U[a] + U[b]) * .03) * d; V[i] = (V[i] * .88 + (V[l] + V[r] + V[a] + V[b]) * .03) * d; const m = Math.abs(U[i]) + Math.abs(V[i]); if (m > mx) mx = m; }
    const y = scrollY, vel = (y - py) / innerHeight; py = y; barr += (Math.max(-.16, Math.min(.16, vel * 1.7)) - barr) * (1 - Math.exp(-dt * (Math.abs(vel) > .001 ? 9 : 4)));
    pinta(); if (ver && (mx > .006 || Math.abs(barr) > .0006)) pide(); else { ant = 0; barr = 0; U.fill(0); V.fill(0); pinta(); }
  };
  const pide = () => { if (!raf && gl) raf = requestAnimationFrame(paso); };
  const pinza = (cx, cy) => {
    if (!gl) return; const r = cv.getBoundingClientRect(), x = (cx - r.left) / r.width, y = (cy - r.top) / r.height, a = ult; ult = { x, y, t: performance.now() }; if (!a || ult.t - a.t > 160) return;
    const dx = x - a.x, dy = y - a.y, k = 7, as = r.width / r.height, R2 = .15 * .15, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / .04)), gu = Math.max(-1, Math.min(1, dx * k)), gv = Math.max(-1, Math.min(1, dy * k)); if (!gu && !gv) return;
    for (let s = 1; s <= n; s++) { const qx = a.x + dx * s / n, qy = a.y + dy * s / n; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const ex = ((i + .5) / NX - qx) * Math.min(1.3, as), ey = (j + .5) / NY - qy, w = Math.exp(-(ex * ex + ey * ey) / R2) * .34; if (w < .004) continue; const c = j * NX + i; U[c] += (gu - U[c]) * w * Math.abs(gu || .2) * 1.6 / Math.max(1, n * .5); V[c] += (gv - V[c]) * w * Math.abs(gv || .2) * 1.6 / Math.max(1, n * .5); } }
    pide();
  };
  ef.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") pinza(e.clientX, e.clientY); }, { passive: true });
  ef.addEventListener("touchmove", (e) => pinza(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  addEventListener("scroll", () => { if (ver) pide(); else py = scrollY; }, { passive: true }); addEventListener("resize", mide);
  new IntersectionObserver(([e]) => { ver = e.isIntersecting; py = scrollY; if (ver) { if (f.complete && f.naturalWidth) crea(); else f.addEventListener("load", crea, { once: true }); } }, { rootMargin: "25% 0px" }).observe(ef);
})();

/* ---- entrada: al bajar, la foto se mete en la caja; «OTRA MIRADA» se queda a los lados, crece y cruza por detrás con el resto de textos; al final se firma ---- */
(() => {
  const intro = document.querySelector(".intro"), pin = intro && intro.querySelector(".intro__pin"); if (!pin || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const marca = document.querySelector(".hdr a"), taj = pin.querySelector(".tajo"), sig = pin.querySelector(".intro__sig"), [c1, c2] = pin.querySelectorAll(".cinta");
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
    vw = pin.clientWidth; vh = pin.clientHeight; pad = marca.getBoundingClientRect().left; /* margen del contenido */ const [o, m] = ps.map((p) => p.w);
    if (ancha.matches) {
      W = Math.max(Math.min(.66 * vw, 1.1 * vh), .92 * vh); caja = CAJA; fin = .36; media = .46 * vh * caja;
      fi = Math.min(.08 * vw, (.48 * vw - W * .3) / 3.6, (vw / 2 - pad - W * .3) / m); fh = Math.min((vw / 2 - media - .035 * vh - pad) / m, fi * 1.2); ff = .255 * vh;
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
