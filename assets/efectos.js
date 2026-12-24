(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  /* en móvil/táctil: shaders con menos resolución y a 30 fps para ahorrar batería */
  const lite = !fine || matchMedia("(max-width:809.98px)").matches;
  const BASE = document.body.dataset.base || "";
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  /* trabajo que no se ve al cargar (shaders, mosaico, grano): después de la carga, cuando el navegador esté libre */
  const tras = (fn) => { const go = () => ("requestIdleCallback" in window ? requestIdleCallback(() => fn(), { timeout: 1200 }) : setTimeout(fn, 150)); if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true }); };
  const same = (u) => { try { return new URL(u, location.href).origin === location.origin; } catch { return false; } };

  /* ---- cortina de página ---- */
  let cortina;
  const mkCortina = () => { if (cortina) return cortina; cortina = document.createElement("div"); cortina.id = "rv-cortina"; cortina.setAttribute("aria-hidden", "true"); cortina.innerHTML = `<img src="${BASE}/assets/logo-blanco.png" alt="">`; document.body.appendChild(cortina); if (!lite) topo(cortina, 1.9); return cortina; };
  const salida = () => {
    let flag = false; try { flag = !!sessionStorage.getItem("rv-tr"); sessionStorage.removeItem("rv-tr"); } catch {}
    if (!flag || reduce) { root.classList.remove("rv-cov"); return; }
    const c = mkCortina(); c.classList.add("cov"); root.classList.remove("rv-cov");
    setTimeout(() => { void c.offsetWidth; c.classList.add("out"); setTimeout(() => c.remove(), 1000); cortina = null; }, lite ? 120 : 550);
  };
  /* /works redirige a /works/: se pide ya con la barra. Y al poner el dedo o el ratón en un enlace, la página se va descargando */
  const barra = (h) => { const u = new URL(h, location.href); if (u.origin === location.origin && !/\/$|\.\w+$/.test(u.pathname)) u.pathname += "/"; return u.href; }, vistas = new Set();
  const adelanta = (e) => {
    const a = e.target.closest && e.target.closest("a[href]"); if (!a || a.target === "_blank" || !same(a.href)) return;
    const h = barra(a.href).split("#")[0]; if (h === location.href.split("#")[0] || /\.(pdf|zip)$/i.test(h) || vistas.has(h)) return; vistas.add(h);
    const l = document.createElement("link"); l.rel = "prefetch"; l.href = h; document.head.append(l);
  };
  document.addEventListener("pointerover", adelanta, { passive: true }); document.addEventListener("touchstart", adelanta, { passive: true });
  if (!reduce) {
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.hasAttribute("aria-haspopup") || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target === "_blank" || a.hasAttribute("download") || !same(a.href)) return;
      const u = new URL(a.href);
      if (u.pathname === location.pathname && u.search === location.search) return;
      if (/^(mailto|tel):/.test(a.getAttribute("href"))) return;
      if (/\.(pdf|zip)$/i.test(u.pathname)) return;
      e.preventDefault();
      const c = mkCortina(); void c.offsetWidth; c.classList.add("in");
      try { sessionStorage.setItem("rv-tr", "1"); } catch {}
      setTimeout(() => { location.href = barra(a.href); }, lite ? 430 : 1000);
    }, true);
  }
  addEventListener("pageshow", (e) => { if (e.persisted) { cortina?.remove(); cortina = null; root.classList.remove("rv-cov"); } });
  // chip "volver"
  $$(".pagehead .chip").forEach((a) => a.addEventListener("click", (e) => {
    if (history.length > 1 && document.referrer && same(document.referrer)) { e.preventDefault(); e.stopImmediatePropagation(); try { sessionStorage.setItem("rv-tr", "1"); } catch {} if (!reduce) { const c = mkCortina(); void c.offsetWidth; c.classList.add("in"); setTimeout(() => history.back(), lite ? 430 : 1000); } else history.back(); }
  }, true));

  salida();
  root.classList.add("rv-ready");

  /* ---- desplazamiento suave ----
     rvIr(destino): va a un punto o a un elemento arrancando y frenando despacio; cuanto más lejos, más tarda. Lo usan «Volver arriba» y la regla.
     Rueda del ratón: cada muesca se convierte en un movimiento continuo. El panel táctil ya va suave de por sí y no se toca. */
  let viaje = 0, rueda = 0, yy = 0, puesto = 0, ta = 0;
  const tope = () => root.scrollHeight - innerHeight, salta = (y) => scrollTo({ top: y, behavior: "instant" });
  const paraViaje = () => { if (viaje) { cancelAnimationFrame(viaje); viaje = 0; } };
  window.rvIr = (d) => {
    const fin = () => Math.max(0, Math.min(tope(), typeof d === "number" ? d : d.getBoundingClientRect().top + scrollY)), a = scrollY, b = fin(), l = Math.abs(b - a);
    paraViaje(); rueda = 0; if (l < 2) return; if (reduce) return salta(b);
    const dur = Math.min(3300, 1000 + l * .3); let t0 = 0;
    const da = (t) => { t0 = t0 || t; const k = Math.min(1, (t - t0) / dur), e = .5 - Math.cos(Math.PI * k) / 2; salta(k < 1 ? a + (b - a) * e : fin()); viaje = k < 1 ? requestAnimationFrame(da) : 0; };
    viaje = requestAnimationFrame(da);
  };
  ["touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, paraViaje, { passive: true }));
  $$("[data-top]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); window.rvIr(0); }));
  if (!reduce && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    const gira = (t) => {
      if (!rueda) { ta = 0; return; } const d = Math.min(50, t - ta || 16); ta = t;
      if (Math.abs(scrollY - puesto) > 3) { rueda = 0; ta = 0; return; } /* otra cosa ha movido la página: se deja estar */
      yy += (meta - yy) * (1 - Math.exp(-d / 115)); if (Math.abs(meta - yy) < .5) { yy = meta; rueda = 0; }
      salta(yy); puesto = scrollY; if (rueda) requestAnimationFrame(gira); else ta = 0;
    };
    let meta = 0;
    addEventListener("wheel", (e) => {
      paraViaje(); if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const muesca = e.deltaMode === 1 || (e.wheelDeltaY && Math.abs(e.wheelDeltaY) >= 120 && e.wheelDeltaY % 120 === 0); if (!muesca) { rueda = 0; return; }
      if (getComputedStyle(root).overflowY === "hidden" || getComputedStyle(document.body).overflowY === "hidden") return;
      for (let n = e.target; n && n !== document.body && n !== root; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return; /* un panel con su propio scroll */
      e.preventDefault(); if (!rueda) { yy = meta = puesto = scrollY; }
      meta = Math.max(0, Math.min(tope(), meta + (e.deltaMode === 1 ? e.deltaY * 36 : e.deltaY))); if (!rueda) { rueda = 1; ta = 0; requestAnimationFrame(gira); }
    }, { passive: false });
  }

  /* ---- firma que se dibuja ---- */
  const TR = ["M0 940Q34 849 52 807.5Q70 766 117 672.5Q164 579 186.5 541.5Q209 504 234.5 466.5Q260 429 317 353.5Q374 278 403 242Q432 206 460 175.5Q488 145 537 100Q586 55 618.5 29.5Q651 4 659 2Q667 0 670 3Q673 6 671.5 15.5Q670 25 650.5 67Q631 109 615.5 136Q600 163 515.5 290Q431 417 380 501Q329 585 327.5 591.5Q326 598 337 590Q348 582 362 569.5Q376 557 470.5 453Q565 349 604 313.5Q643 278 640 286.5Q637 295 627.5 309.5Q618 324 578 377Q538 430 526.5 448Q515 466 497.5 499Q480 532 483.5 533Q487 534 497.5 527.5Q508 521 521 510.5Q534 500 625.5 410Q717 320 697.5 332.5Q678 345 585.5 425Q493 505 466.5 530Q440 555 427.5 571Q415 587 404 603Q393 619 377.5 650Q362 681 357.5 692.5Q353 704 353 711.5Q353 719 356 723.5Q359 728 365 731Q371 734 381 732.5Q391 731 407 721Q423 711 444 694.5Q465 678 492 653Q519 628 579 564Q639 500 728 400Q817 300 873.5 234.5Q930 169 935 161Q940 153 932.5 156Q925 159 881.5 193Q838 227 742.5 324.5Q647 422 580 501.5Q513 581 457.5 658Q402 735 382.5 767Q363 799 340.5 844.5Q318 890 318 897.5Q318 905 324 904Q330 903 345 894.5Q360 886 380 868Q400 850 560.5 675Q721 500 780.5 440.5Q840 381 861 361Q882 341 900 329Q918 317 904 339.5Q890 362 804.5 471Q719 580 668 651Q617 722 608.5 737Q600 752 608.5 745L617 738", "M784 597Q722 750 761 674Q800 598 812.5 580Q825 562 826 566Q827 570 824 580Q821 590 802.5 633.5Q784 677 790 671Q796 665 822.5 627.5Q849 590 847.5 596.5Q846 603 819.5 657Q793 711 795.5 712Q798 713 806.5 703.5L815 694", "M856 622Q897 568 899 566.5Q901 565 897.5 579.5Q894 594 881 621.5Q868 649 841.5 689Q815 729 822.5 710.5Q830 692 839 677.5Q848 663 882 621.5Q916 580 925 570.5Q934 561 944 554Q954 547 956 552Q958 557 954 570Q950 583 932 628Q914 673 911 683.5Q908 694 908.5 703.5Q909 713 911.5 715Q914 717 921.5 715Q929 713 964.5 694L1000 675"];
  window.rvFirma = TR;
  const TIM = [[0, 1222], [1350, 441], [1798, 334]];
  $$(".signature").forEach((s) => {
    const label = s.textContent.trim();
    s.setAttribute("role", "img"); s.setAttribute("aria-label", label || "Firma");
    s.innerHTML = `<svg viewBox="-20 -20 1040 980" aria-hidden="true">${TR.map((d) => `<path d="${d}" pathLength="1" fill="none" stroke="currentColor" stroke-width="${reduce ? 14 : 14}" stroke-linecap="round" stroke-linejoin="round" ${reduce ? "" : 'stroke-dasharray="1 1" stroke-dashoffset="1" opacity="0"'}/>`).join("")}</svg>`;
    if (reduce) return;
    const ps = $$("path", s);
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); ps.forEach((p, i) => { p.style.transition = `stroke-dashoffset ${TIM[i][1]}ms cubic-bezier(.45,0,.55,1) ${TIM[i][0]}ms`; p.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => { p.style.strokeDashoffset = 0; })); }); }, { threshold: .6 }).observe(s);
  });

  /* ---- aparición al hacer scroll ---- */
  const tag = (sel, kind, d) => $$(sel).forEach((el) => { if (el.dataset.rv) return; el.dataset.rv = kind; if (d != null) el.style.setProperty("--d", d + "s"); });
  tag(".pagehead .chip, .crumb", "", .1);
  tag(".pagehead h1, .pagehead .lead, .pagehead .portrait, .pagehead .facts", "", .2);
  tag(".pagehead .split > div > *", "", .3);
  tag(".worksHead .lead, .sec > .btns, .legal > *", "", .2);
  tag(".about h2, .about .small, .about .clock, .about p.big, .about .sign, .sec > h2, .worksHead h2, .ftr h2", "big", 0);
  tag(".acc, .grid > .card:not(.rv-c0)", "", 0); $$(".grid > .card").forEach((c) => c.removeAttribute("data-rv"));
  tag(".form, .faq, .video", "photo", 0);
  $$(".masonry figure, .strip img, .expo figure").forEach((el, i) => { el.dataset.rv = "photo"; el.style.setProperty("--d", (i % 3) * .08 + "s"); });
  tag(".ftr__cols, .ftr__bot", "", .1);
  tag(".two > h2, .two > .muted", "", .1);
  const vis = (el) => { if (!reduce) requestAnimationFrame(() => el.classList.add("rv-on")); else el.classList.add("rv-on"); };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add("rv-on"); } }), { threshold: .12, rootMargin: "0px 0px -4% 0px" });
  /* lo que ya se ve al cargar aparece sin esperar a la animación (evita el parpadeo y acelera el LCP) */
  if (!reduce && scrollY < 40) $$("[data-rv]").forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) { el.removeAttribute("data-rv"); el.style.removeProperty("--d"); } });
  $$("[data-rv]").forEach((el) => { if (reduce) el.classList.add("rv-on"); else io.observe(el); });
  /* utilidades compartidas con portada.js y galeria.js (se cargan solo en sus páginas) */
  window.RV = { $, $$, root, reduce, fine, io, clamp, tras };

  /* exposición: en táctil, tocar alterna la foto */
  $$(".expo figure").forEach((f) => f.addEventListener("click", () => { if (!fine) f.classList.toggle("alt"); }));

  /* tarjetas: revelado + inclinación */
  const cards = $$(".card");
  if (!reduce) {
    const pend = [];
    cards.forEach((c) => { if (c.getBoundingClientRect().top > innerHeight * .95) { c.classList.add("rv-c0"); pend.push(c); } });
    const chk = () => { for (let i = pend.length - 1; i >= 0; i--) { if (pend[i].getBoundingClientRect().top < innerHeight * .88) { pend[i].classList.remove("rv-c0"); pend.splice(i, 1); } } };
    addEventListener("scroll", chk, { passive: true }); addEventListener("resize", chk); setTimeout(chk, 300);
  }
  if (fine && !reduce) cards.forEach((c) => {
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.classList.add("rv-tilt"); c.style.setProperty("--gx", x * 100 + "%"); c.style.setProperty("--gy", y * 100 + "%");
      c.style.transform = `perspective(900px) rotateX(${((.5 - y) * 10).toFixed(2)}deg) rotateY(${((x - .5) * 10).toFixed(2)}deg) scale(1.02)`;
    });
    c.addEventListener("pointerleave", () => { c.classList.remove("rv-tilt"); c.style.transform = ""; });
  });

  /* botones: brillo que sigue al cursor */
  if (fine && !reduce) $$(".btn, .chip--dark, .chip--ig").forEach((b) => b.addEventListener("pointermove", (e) => {
    const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    b.style.setProperty("--mx", x * r.width + "px"); b.style.setProperty("--my", y * r.height + "px"); b.style.setProperty("--rx", x); b.style.setProperty("--ry", y);
  }));

  /* línea de tiempo (Sobre mí) */
  const tls = $$(".items").map((it) => { it.classList.add("tl"); return { el: it, its: $$(".it", it) }; });

  /* ---- scroll: portada, línea de tiempo, pie ---- */
  const hero = $(".hero"), big = $(".ftr__big"), ftr = $(".ftr");

  /* ---- texto de la portada que se ilumina al leerlo (la entrada está en portada.js) ---- */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => req());
  const aboutT = $(".about--c .big"), aboutW = [];
  const uls = [];
  document.querySelectorAll(".about--c .big").forEach((p) => {
    ["ramonvisions", "Fotografía y Creación Audiovisual", "identidad documental", "iluminación de un set"].forEach((ph) => {
      const tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) {
        const i = n.textContent.indexOf(ph); if (i < 0) continue;
        const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + ph.length);
        const sp = document.createElement("span"); sp.className = "ul"; if (reduce) sp.style.setProperty("--u", 1); rg.surroundContents(sp); uls.push(sp); break;
      }
    });
  });
  if (aboutT && !reduce) {
    const walk = (n) => [...n.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const parts = c.textContent.split(/(\s+)/), fr = document.createDocumentFragment();
        parts.forEach((t) => { if (!t) return; if (/^\s+$/.test(t)) fr.append(t); else { const sp = document.createElement("span"); sp.className = "w"; sp.textContent = t; aboutW.push(sp); fr.append(sp); } });
        c.replaceWith(fr);
      } else if (c.nodeType === 1) walk(c);
    });
    walk(aboutT);
  }
  const prog = document.createElement("div"); prog.className = "rv-prog"; prog.setAttribute("aria-hidden", "true"); document.body.appendChild(prog);
  let tick = false, mx = 0, piT = 0, piH = 1, abT = 0, abH = 0, ulT = [];
  /* posiciones medidas una vez (y al cambiar el tamaño), no en cada fotograma */
  const mide = () => {
    const caja = (el) => { let t = 0; for (let n = el; n; n = n.offsetParent) t += n.offsetTop; return [t, el.offsetHeight]; };
    mx = root.scrollHeight - innerHeight; if (ftr) [piT, piH] = caja(ftr); if (aboutT) [abT, abH] = caja(aboutT); ulT = uls.map((u) => caja(u)[0]);
  };
  const pon = (el, k, v) => { const c = el._v || (el._v = {}); if (c[k] === v) return; c[k] = v; k[0] === "-" ? el.style.setProperty(k, v) : (el.style[k] = v); };
  const onScroll = () => {
    tick = false; const vh = innerHeight, y = scrollY;
    { prog.style.transform = "scaleX(" + (mx > 0 ? clamp(y / mx) : 0).toFixed(4) + ")"; }
    if (aboutW.length && abT - y < vh * 1.2 && abT + abH - y > -vh * .6) {
      const pr = clamp((vh * .82 - abT + y) / (abH + vh * .3)), n = aboutW.length;
      aboutW.forEach((w, i) => pon(w, "opacity", (.2 + .8 * clamp(pr / .6 * (n + 3) - i)).toFixed(2)));
    }
    if (!reduce) uls.forEach((u, i) => pon(u, "--u", clamp((vh * .8 - ulT[i] + y) / (vh * .22)).toFixed(3)));
    tls.forEach(({ el, its }) => {
      const r = el.getBoundingClientRect(), mark = vh * .62;
      el.style.setProperty("--tl", clamp((mark - r.top) / r.height).toFixed(3));
      its.forEach((i) => i.classList.toggle("on", i.getBoundingClientRect().top < mark));
    });
    if (big && ftr && !reduce && y + vh > piT) pon(big, "--pie", clamp((vh - piT + y) / (piH * .9)).toFixed(3));
  };
  const req = () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } };
  const mideYpinta = () => { mide(); req(); };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", mideYpinta); addEventListener("load", mideYpinta); new ResizeObserver(mideYpinta).observe(document.body); mide(); onScroll();

  /* ---- texto en rodillo en la barra superior (como los Nav link de Framer) ---- */
  $$(".hdr .nav a, .hdr .chip--ig").forEach((a) => {
    if (a.querySelector(".roll")) return;
    const t = a.textContent.trim(); if (!t) return;
    a.textContent = "";
    const r = document.createElement("span"); r.className = "roll";
    const x = document.createElement("span"); x.textContent = t;
    const y = document.createElement("span"); y.textContent = t; y.setAttribute("aria-hidden", "true");
    r.append(x, y); a.append(r);
  });

  /* ---- textura topográfica animada en el pie (como el shader de Framer) ---- */
  function topo(f, K) {
    if (!f) return;
    const cv = document.createElement("canvas"); cv.className = "topo"; cv.setAttribute("aria-hidden", "true"); f.insertBefore(cv, f.firstChild);
    const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: false, antialias: false }) || cv.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false });
    if (!gl) { cv.remove(); return; }
    const v2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
    if (!v2 && !gl.getExtension("OES_standard_derivatives")) { cv.remove(); return; }
    const head = v2 ? "#version 300 es\nprecision highp float;\n" : "#extension GL_OES_standard_derivatives : enable\nprecision highp float;\n";
    const vs = v2 ? "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}" : "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const fs = head + (v2 ? "out vec4 o;\n" : "") + `
uniform vec2 R;uniform float T;uniform float K;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/R.y*1.1+12.*3.1;
  float t=T*.04;
  vec2 q=vec2(fbm(uv+vec2(t,-t*.7)),fbm(uv+vec2(5.2-t*.5,1.3+t)));
  float fld=fbm(uv+1.2*q+vec2(0.,t*.6));
  float v=fld*16.;
  float w=fwidth(v);
  float d=abs(fract(v-.5)-.5)/max(w,1e-4);
  float line=1.-smoothstep(0.,1.1,d);
  float major=1.-smoothstep(0.,1.4,abs(fract(v/5.-.5)-.5)*5./max(w,1e-4));
  float a=min(1.,(line*.22+major*.14)*K);
  ${v2 ? "o" : "gl_FragColor"}=vec4(1.,1.,1.,a);
}`;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return gl.getShaderParameter(x, gl.COMPILE_STATUS) ? x : null; };
    const a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs); if (!a || !b) { cv.remove(); return; }
    const pr = gl.createProgram(); gl.attachShader(pr, a); gl.attachShader(pr, b); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, "R"), uT = gl.getUniformLocation(pr, "T"), uK = gl.getUniformLocation(pr, "K");
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const size = () => { const k = Math.min(devicePixelRatio || 1, 1.5) * (lite ? .5 : .75); cv.width = Math.max(2, Math.round(f.clientWidth * k)); cv.height = Math.max(2, Math.round(f.clientHeight * k)); gl.viewport(0, 0, cv.width, cv.height); };
    let on = false, raf = 0, t0 = performance.now(), off = 12, last = 0;
    const draw = (now) => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, (Date.now() / 1000) % 100000); gl.uniform1f(uK, K); };
    const frame = (now) => { if (!cv.isConnected) { raf = 0; gl.getExtension("WEBGL_lose_context")?.loseContext(); return; } if (lite && now - last < 33) { raf = on && !reduce ? requestAnimationFrame(frame) : 0; return; } last = now; draw(now); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); raf = on && !reduce ? requestAnimationFrame(frame) : 0; };
    size(); draw(performance.now()); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); addEventListener("resize", () => { size(); if (!raf) frame(performance.now()); });
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(frame); }, { rootMargin: "100px" }).observe(f);
  }
  /* solo en ordenador: en el móvil las líneas salían gruesas y gastaban batería */
  if (matchMedia("(min-width:901px)").matches && !lite) tras(() => { topo($(".ftr"), 1.9); topo($(".intro__pin"), 2.2); });
})();

/* iconos de pestaña (claro/oscuro) y apple-touch-icon */
;(function () { try { var h = document.head, add = function (a) { var l = document.createElement("link"); for (var k in a) l.setAttribute(k, a[k]); h.appendChild(l); };
  add({ rel: "icon", href: "/assets/icono-oscuro.png", type: "image/png", media: "(prefers-color-scheme: light)" });
  add({ rel: "icon", href: "/assets/icono-claro.png", type: "image/png", media: "(prefers-color-scheme: dark)" });
  add({ rel: "apple-touch-icon", href: "/assets/apple-touch-icon.png" }); } catch (e) {} })();

/* malla de puntos que reacciona al ratón; en la portada (.pu) también al dedo, y solo trabaja mientras esa zona está a la vista */
;(function () {
  try {
    var pu = document.querySelector(".pu"), dots = document.querySelector(".pu .dots") || document.querySelector(".dots"), raton = matchMedia("(hover:hover) and (pointer:fine)").matches, ver = !pu;
    if (!dots || !(raton || pu) || (!pu && document.querySelector("main.es")) || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    var cv = document.createElement("canvas"); cv.className = "dots-fx"; cv.setAttribute("aria-hidden", "true");
    dots.after(cv); var cx = cv.getContext("2d"), W = 0, H = 0, dpr = 1;
    var S = 24, O = 12, R = 150;
    var m = { x: -999, y: -999, tx: -999, ty: -999, a: 0, ta: 0 }, rip = [], run = false, last = 0;
    /* en táctil el lienzo es solo un cuadrado alrededor del dedo (mucho menos que pintar) */
    var L = 2 * R + 40, lx = 0, ly = 0;
    if (!raton) { cv.style.cssText = "inset:auto;left:0;top:0;width:" + L + "px;height:" + L + "px;will-change:transform"; }
    function size() { if (!raton) { dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; if (cv.width !== L * dpr) cv.width = cv.height = L * dpr; return; } dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px"; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener("resize", size);
    function go() { if (!run && ver) { run = true; last = performance.now(); requestAnimationFrame(tick); } }
    addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; m.tx = e.clientX; m.ty = e.clientY; m.ta = 1; if (m.a < .02) { m.x = m.tx; m.y = m.ty; } go(); }, { passive: true });
    document.addEventListener("pointerleave", function () { m.ta = 0; go(); });
    addEventListener("blur", function () { m.ta = 0; go(); });
    addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") return; rip.push({ x: e.clientX, y: e.clientY, t: 0 }); go(); });
    if (pu) {
      new IntersectionObserver(function (es) { ver = es[0].isIntersecting; if (ver && m.ta) go(); }).observe(pu);
      if (!raton) {
        var dedo = function (e) { var t = e.touches[0]; m.tx = t.clientX; m.ty = t.clientY; m.ta = 1; if (m.a < .02) { m.x = m.tx; m.y = m.ty; } go(); }, suelta = function () { m.ta = 0; go(); };
        pu.addEventListener("touchstart", dedo, { passive: true }); pu.addEventListener("touchmove", dedo, { passive: true }); pu.addEventListener("touchend", suelta, { passive: true }); pu.addEventListener("touchcancel", suelta, { passive: true });
      }
    }
    function tick(now) {
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var k = 1 - Math.pow(.0009, dt);
      m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; m.a += (m.ta - m.a) * (1 - Math.pow(m.ta ? .002 : .02, dt));
      for (var i = rip.length - 1; i >= 0; i--) { rip[i].t += dt; if (rip[i].t > 1.1) rip.splice(i, 1); }
      if (raton) cx.clearRect(0, 0, W, H);
      else { lx = Math.round(m.x - L / 2); ly = Math.round(m.y - L / 2); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, L, L); cx.setTransform(dpr, 0, 0, dpr, -lx * dpr, -ly * dpr); cv.style.transform = "translate(" + lx + "px," + ly + "px)"; }
      var col = "210,255,2", lt = pu ? 1.15 : .6;
      var halo = cx.createRadialGradient(m.x, m.y, 0, m.x, m.y, R * 1.1); halo.addColorStop(0, "rgba(" + col + "," + ((pu ? .075 : .045) * m.a) + ")"); halo.addColorStop(1, "rgba(" + col + ",0)");
      cx.fillStyle = halo; cx.fillRect(m.x - R * 1.2, m.y - R * 1.2, R * 2.4, R * 2.4);
      var x0 = Math.max(0, Math.floor((m.x - R - O) / S)), x1 = Math.ceil((m.x + R - O) / S), y0 = Math.max(0, Math.floor((m.y - R - O) / S)), y1 = Math.ceil((m.y + R - O) / S);
      if (m.a > .01) for (var gy = y0; gy <= y1; gy++) for (var gx = x0; gx <= x1; gx++) {
        var px = O + gx * S, py = O + gy * S, dx = px - m.x, dy = py - m.y, d = Math.sqrt(dx * dx + dy * dy);
        var t = 0, ox = 0, oy = 0, r = 1, al = 0;
        if (d < R) { t = 1 - d / R; t = t * t * (3 - 2 * t); var f = t * t * 9 / (d || 1); ox = dx * f; oy = dy * f; r = 1 + 1.3 * t; al = (.06 + .36 * t) * m.a; }
        for (var q = 0; q < rip.length; q++) { var rd = Math.abs(Math.sqrt((px - rip[q].x) * (px - rip[q].x) + (py - rip[q].y) * (py - rip[q].y)) - rip[q].t * 420); if (rd < 34) { var w = (1 - rd / 34) * (1 - rip[q].t / 1.1); r += 1.6 * w; al = Math.max(al, .5 * w); } }
        if (al < .02) continue;
        cx.fillStyle = "rgba(" + col + "," + Math.min(al * lt, .9).toFixed(3) + ")"; cx.beginPath(); cx.arc(px + ox, py + oy, r, 0, 6.2832); cx.fill();
      }
      if (ver && (m.a > .01 || m.ta || rip.length)) requestAnimationFrame(tick); else { run = false; if (!raton) cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); }
    }
  } catch (e) {}
})();

/* ---- botón "Mis redes": al pulsar se despliegan Instagram y TikTok ---- */
(() => {
  const chip = document.querySelector(".hdr .chip--ig");
  if (!chip) return;
  const LINKS = [
    { t: "Instagram", u: "https://www.instagram.com/ramonvisions/", i: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/>' },
    { t: "TikTok", u: "https://www.tiktok.com/@ramonvisions", i: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2 4.4 5 4.7"/>' },
  ];
  const menu = document.createElement("div");
  menu.className = "rs-menu"; menu.id = "rs-menu"; menu.setAttribute("role", "menu"); menu.hidden = true;
  LINKS.forEach((l) => {
    const a = document.createElement("a");
    a.href = l.u; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("role", "menuitem");
    a.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + l.i + "</svg><span>" + l.t + "</span>";
    menu.append(a);
  });
  document.body.append(menu);
  chip.setAttribute("aria-haspopup", "menu"); chip.setAttribute("aria-expanded", "false"); chip.setAttribute("aria-controls", "rs-menu");
  let timer;
  const place = () => {
    const r = chip.getBoundingClientRect();
    menu.style.top = r.bottom + window.scrollY + 8 + "px";
    menu.style.right = document.documentElement.clientWidth - r.right + "px";
  };
  const open = () => { clearTimeout(timer); place(); menu.hidden = false; requestAnimationFrame(() => menu.classList.add("open")); chip.setAttribute("aria-expanded", "true"); };
  const close = (back) => {
    if (menu.hidden) return;
    menu.classList.remove("open"); chip.setAttribute("aria-expanded", "false");
    timer = setTimeout(() => { menu.hidden = true; }, 200);
    if (back) chip.focus();
  };
  const hover = matchMedia("(hover:hover) and (pointer:fine)").matches;
  let leave;
  const stay = () => clearTimeout(leave);
  chip.addEventListener("click", (e) => { e.preventDefault(); if (hover) { open(); return; } menu.classList.contains("open") ? close() : open(); });
  if (hover) {
    chip.addEventListener("mouseenter", () => { stay(); if (!menu.classList.contains("open")) open(); });
    [chip, menu].forEach((el) => {
      el.addEventListener("mouseenter", stay);
      el.addEventListener("mouseleave", () => { stay(); leave = setTimeout(() => close(), 180); });
    });
  }
  document.addEventListener("click", (e) => { if (!menu.contains(e.target) && !chip.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(true); });
  addEventListener("resize", () => close());
  addEventListener("scroll", () => close(), { passive: true });
})();

/* ---- títulos grandes: el foco de luz sigue al cursor dentro del texto ---- */
(() => {
  if (!matchMedia("(hover:hover) and (pointer:fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".pagehead h1, .ftr h2").forEach((t) => t.addEventListener("pointermove", (e) => {
    const r = t.getBoundingClientRect(); t.style.setProperty("--gx", (e.clientX - r.left) + "px"); t.style.setProperty("--gy", (e.clientY - r.top) + "px");
  }));
})();
