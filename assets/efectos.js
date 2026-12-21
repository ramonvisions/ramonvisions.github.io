(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const BASE = document.body.dataset.base || "";
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const same = (u) => { try { return new URL(u, location.href).origin === location.origin; } catch { return false; } };

  /* modo oscuro: avisa al navegador (barra del móvil, controles) */
  [["color-scheme", "light dark"], ["theme-color", "#eeeeee", "(prefers-color-scheme: light)"], ["theme-color", "#1c1c1c", "(prefers-color-scheme: dark)"]].forEach(([n, c, m]) => { const e = document.createElement("meta"); e.name = n; e.content = c; if (m) e.media = m; document.head.appendChild(e); });

  /* ---- cortina de página ---- */
  let cortina;
  const mkCortina = () => { if (cortina) return cortina; cortina = document.createElement("div"); cortina.id = "rv-cortina"; cortina.setAttribute("aria-hidden", "true"); cortina.innerHTML = `<img src="${BASE}/assets/logo-blanco.png" alt="">`; document.body.appendChild(cortina); topo(cortina, 1.9); return cortina; };
  const salida = () => {
    let flag = false; try { flag = !!sessionStorage.getItem("rv-tr"); sessionStorage.removeItem("rv-tr"); } catch {}
    if (!flag || reduce) { root.classList.remove("rv-cov"); return; }
    const c = mkCortina(); c.classList.add("cov"); root.classList.remove("rv-cov");
    setTimeout(() => { void c.offsetWidth; c.classList.add("out"); setTimeout(() => c.remove(), 1000); cortina = null; }, 550);
  };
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
      setTimeout(() => { location.href = a.href; }, innerWidth < 810 ? 1100 : 1250);
    }, true);
  }
  addEventListener("pageshow", (e) => { if (e.persisted) { cortina?.remove(); cortina = null; root.classList.remove("rv-cov"); } });
  // chip "volver"
  $$(".pagehead .chip").forEach((a) => a.addEventListener("click", (e) => {
    if (history.length > 1 && document.referrer && same(document.referrer)) { e.preventDefault(); e.stopImmediatePropagation(); try { sessionStorage.setItem("rv-tr", "1"); } catch {} if (!reduce) { const c = mkCortina(); void c.offsetWidth; c.classList.add("in"); setTimeout(() => history.back(), 1250); } else history.back(); }
  }, true));

  salida();
  root.classList.add("rv-ready");

  /* ---- volver arriba con curva suave ---- */
  $$("[data-top]").forEach((b) => b.addEventListener("click", (e) => {
    e.preventDefault();
    const start = scrollY; if (!start) return;
    if (reduce) return scrollTo(0, 0);
    const dur = Math.min(1400, 500 + start * .12), t0 = performance.now(); let stop = false;
    const cancel = () => { stop = true; };
    addEventListener("wheel", cancel, { once: true, passive: true }); addEventListener("touchstart", cancel, { once: true, passive: true });
    root.style.scrollBehavior = "auto";
    const step = (t) => { if (stop) { root.style.scrollBehavior = ""; return; } const k = clamp((t - t0) / dur), ease = 1 - Math.pow(1 - k, 3); scrollTo(0, start * (1 - ease)); if (k < 1) requestAnimationFrame(step); else root.style.scrollBehavior = ""; };
    requestAnimationFrame(step);
  }));

  /* ---- firma que se dibuja ---- */
  const TR = ["M0 940Q34 849 52 807.5Q70 766 117 672.5Q164 579 186.5 541.5Q209 504 234.5 466.5Q260 429 317 353.5Q374 278 403 242Q432 206 460 175.5Q488 145 537 100Q586 55 618.5 29.5Q651 4 659 2Q667 0 670 3Q673 6 671.5 15.5Q670 25 650.5 67Q631 109 615.5 136Q600 163 515.5 290Q431 417 380 501Q329 585 327.5 591.5Q326 598 337 590Q348 582 362 569.5Q376 557 470.5 453Q565 349 604 313.5Q643 278 640 286.5Q637 295 627.5 309.5Q618 324 578 377Q538 430 526.5 448Q515 466 497.5 499Q480 532 483.5 533Q487 534 497.5 527.5Q508 521 521 510.5Q534 500 625.5 410Q717 320 697.5 332.5Q678 345 585.5 425Q493 505 466.5 530Q440 555 427.5 571Q415 587 404 603Q393 619 377.5 650Q362 681 357.5 692.5Q353 704 353 711.5Q353 719 356 723.5Q359 728 365 731Q371 734 381 732.5Q391 731 407 721Q423 711 444 694.5Q465 678 492 653Q519 628 579 564Q639 500 728 400Q817 300 873.5 234.5Q930 169 935 161Q940 153 932.5 156Q925 159 881.5 193Q838 227 742.5 324.5Q647 422 580 501.5Q513 581 457.5 658Q402 735 382.5 767Q363 799 340.5 844.5Q318 890 318 897.5Q318 905 324 904Q330 903 345 894.5Q360 886 380 868Q400 850 560.5 675Q721 500 780.5 440.5Q840 381 861 361Q882 341 900 329Q918 317 904 339.5Q890 362 804.5 471Q719 580 668 651Q617 722 608.5 737Q600 752 608.5 745L617 738", "M784 597Q722 750 761 674Q800 598 812.5 580Q825 562 826 566Q827 570 824 580Q821 590 802.5 633.5Q784 677 790 671Q796 665 822.5 627.5Q849 590 847.5 596.5Q846 603 819.5 657Q793 711 795.5 712Q798 713 806.5 703.5L815 694", "M856 622Q897 568 899 566.5Q901 565 897.5 579.5Q894 594 881 621.5Q868 649 841.5 689Q815 729 822.5 710.5Q830 692 839 677.5Q848 663 882 621.5Q916 580 925 570.5Q934 561 944 554Q954 547 956 552Q958 557 954 570Q950 583 932 628Q914 673 911 683.5Q908 694 908.5 703.5Q909 713 911.5 715Q914 717 921.5 715Q929 713 964.5 694L1000 675"];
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
  $$("[data-rv]").forEach((el) => { if (reduce) el.classList.add("rv-on"); else io.observe(el); });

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

  /* ---- intro (como landonorris.com): portadas que se encogen desde el centro, firma que se dibuja,
         textos en marquesina por detrás y bloque de texto centrado que se ilumina al leerlo ---- */
  const intro = $(".intro"), sig = intro && $(".intro__sig", intro), mqs = $$(".mq", intro || document);
  const SIGW = [0, .61, .83, 1], sigP = [];
  if (sig && !reduce) {
    sig.innerHTML = `<svg viewBox="-20 -20 1040 980" aria-hidden="true">${TR.map((d) => `<path d="${d}" pathLength="1" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 1" stroke-dashoffset="1" opacity="0"/>`).join("")}</svg>`;
    sigP.push(...$$("path", sig));
  }
  const measureMq = () => mqs.forEach((m) => { m._w = $(".mq__t", m).scrollWidth / 3; });
  measureMq(); addEventListener("resize", measureMq);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measureMq(); req(); });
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
  let tick = false;
  const onScroll = () => {
    tick = false; const vh = innerHeight;
    { const mx = document.documentElement.scrollHeight - innerHeight; prog.style.transform = "scaleX(" + (mx > 0 ? clamp(scrollY / mx) : 0).toFixed(4) + ")"; }
    if (intro && !reduce && root.classList.contains("js")) {
      const top = intro.getBoundingClientRect().top, range = Math.max(1, intro.offsetHeight - vh);
      const sc = clamp(-top / range), dx = Math.max(0, -top), k = 1 - Math.pow(1 - clamp(sc / .42), 3);
      const to = innerWidth < 810 ? .62 : .34, f = 1 - (1 - to) * k;
      intro.style.setProperty("--sc", f.toFixed(4));
      intro.style.setProperty("--rad", (18 * k / f).toFixed(1) + "px");
      intro.style.setProperty("--ui", clamp(1 - k * 3.2).toFixed(3));
      intro.style.setProperty("--mq", clamp((sc - .06) / .22).toFixed(3));
      intro.classList.toggle("is-small", k > .35);
      intro.classList.toggle("is-frozen", dx > 4);
      intro.style.setProperty("--bw", k.toFixed(3));
      mqs.forEach((m) => m.style.setProperty("--mx", (+m.dataset.mq < 0 ? -dx * .5 : -m._w + dx * .5).toFixed(1) + "px"));
      const q = clamp((sc - .12) / .38);
      sigP.forEach((pa, i) => { const a = SIGW[i], b = SIGW[i + 1], v = clamp((q - a) / (b - a)); pa.style.strokeDashoffset = (1 - v).toFixed(4); pa.style.opacity = v > 0 ? 1 : 0; });
    }
    if (aboutW.length) {
      const r = aboutT.getBoundingClientRect(), pr = clamp((vh * .82 - r.top) / (r.height + vh * .3)), n = aboutW.length;
      aboutW.forEach((w, i) => { w.style.opacity = (.2 + .8 * clamp(pr / .6 * (n + 3) - i)).toFixed(2); });
    }
    if (!reduce) uls.forEach((u) => { const t = u.getBoundingClientRect().top; u.style.setProperty("--u", clamp((vh * .8 - t) / (vh * .22)).toFixed(3)); });
    tls.forEach(({ el, its }) => {
      const r = el.getBoundingClientRect(), mark = vh * .62;
      el.style.setProperty("--tl", clamp((mark - r.top) / r.height).toFixed(3));
      its.forEach((i) => i.classList.toggle("on", i.getBoundingClientRect().top < mark));
    });
    if (big && ftr && !reduce) { const r = ftr.getBoundingClientRect(); big.style.setProperty("--pie", clamp((vh - r.top) / (r.height * .9)).toFixed(3)); }
  };
  const req = () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req); onScroll();

  /* ---- galerías: foco + visor ---- */
  const grids = $$(".masonry, .strip");
  const DATOS = (() => {
    const p = location.pathname.replace(/\/+$/, "");
    const L = (n, d) => ({ lugar: n + " — " + d });
    let l = null;
    if (/cd-tuilla-vs-tineo/.test(p)) l = L("Estadio El Candín", "Tuilla, Langreo (Asturias)");
    else if (/hurbax/.test(p)) l = L("Recinto de El Náutico", "Playa de San Lorenzo, Gijón (Asturias)");
    else if (/conciertos/.test(p) && /fotografia-de-eventos/.test(p)) l = L("Lennon's Bar", "Lugones, Siero (Asturias)");
    return l ? { camara: "Sony A6700", objetivo: "Sony E 18-135 mm f/3.5-5.6 OSS", ...l } : null;
  })();
  const fotos = [];
  grids.forEach((g) => {
    g.classList.add("rvg");
    $$(":scope > img, :scope > figure", g).forEach((n) => {
      let f = n;
      if (n.tagName === "IMG") { f = document.createElement("figure"); f.className = "rvf"; n.replaceWith(f); f.appendChild(n); delete n.dataset.rv; f.dataset.rv = "photo"; f.style.setProperty("--d", n.style.getPropertyValue("--d")); io.observe(f); }
      else { f.classList.add("rvf"); }
      const ov = document.createElement("span"); ov.className = "ov"; f.appendChild(ov);
      const im = $("img", f); if (!im) return;
      f.addEventListener("click", () => window.abrir && window.abrir(fotos.indexOf(f)));
      im.tabIndex = 0; im.setAttribute("role", "button"); im.setAttribute("aria-label", "Ver en grande: " + (im.alt || "foto"));
      im.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); window.abrir && window.abrir(fotos.indexOf(f)); } });
      fotos.push(f);
    });
  });
  if (fotos.length) {
    const v = document.createElement("div"); v.id = "rv-visor"; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true"); v.setAttribute("aria-label", "Visor de fotos");
    v.innerHTML = `<div class="c"><img alt=""><div class="pn"><b>Cámara</b><span data-c></span><b>Objetivo</b><span data-o></span><b>Lugar</b><span data-l></span></div></div><button class="x" aria-label="Cerrar">✕</button><a class="dl" download aria-label="Descargar foto" title="Descargar foto" href="#"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a><button class="p" aria-label="Foto anterior">‹</button><button class="n" aria-label="Foto siguiente">›</button><div class="ct"></div><div class="hint" aria-hidden="true"><span class="hint__a">‹</span> Desliza para pasar de foto <span class="hint__a">›</span></div><div class="thx" role="status" aria-live="polite">¡Gracias por descargarla! Si la subes, etiquétame en <a href="https://www.instagram.com/ramonvisions/" target="_blank" rel="noopener">@ramonvisions</a> 🧡</div>`;
    document.body.appendChild(v); v.inert = true;
    if (DATOS) { v.classList.add("has-info"); $("[data-c]", v).textContent = DATOS.camara; $("[data-o]", v).textContent = DATOS.objetivo; $("[data-l]", v).textContent = DATOS.lugar; }
    const im = $("img", v), ct = $(".ct", v), dl = $(".dl", v), hint = $(".hint", v), thx = $(".thx", v); let cur = 0, open = false, hT, tT, prev = null;
    const slug = location.pathname.replace(/\/+$/, "").split("/").pop() || "foto";
    const pon = (i, dir = 0) => {
      cur = (i + fotos.length) % fotos.length; const src = $("img", fotos[cur]); ct.textContent = `${cur + 1} / ${fotos.length}`;
      const u = src.currentSrc || src.src; dl.href = u; dl.setAttribute("download", `ramonvisions-${slug}-${String(cur + 1).padStart(2, "0")}.${(u.match(/\.(jpe?g|png|webp)(\?|$)/i) || [, "jpg"])[1].toLowerCase()}`);
      const set = () => { im.src = u; im.alt = src.alt; im.classList.remove("sale"); };
      if (dir && !reduce) { im.style.setProperty("--dir", -dir * 40 + "px"); im.classList.add("sale"); setTimeout(set, 180); } else set();
    };
    const marca = () => { try { sessionStorage.setItem("rv-sw", "1"); } catch (e) {} hint.classList.remove("on"); clearTimeout(hT); };
    const ir = (d) => { marca(); pon(cur + d, d); };
    const abrir = function (i) {
      prev = document.activeElement; open = true; v.inert = false; pon(i); v.classList.add("on"); root.style.overflow = "hidden"; $(".x", v).focus({ preventScroll: true });
      let visto = false; try { visto = !!sessionStorage.getItem("rv-sw"); } catch (e) {}
      if (!visto) { clearTimeout(hT); hT = setTimeout(() => { if (!open) return; hint.classList.add("on"); hT = setTimeout(() => hint.classList.remove("on"), 3200); }, 700); }
    };
    const cerrar = () => { if (!open) return; open = false; v.inert = true; prev && prev.focus && prev.focus({ preventScroll: true }); v.classList.remove("on"); root.style.overflow = ""; hint.classList.remove("on"); thx.classList.remove("on"); clearTimeout(hT); clearTimeout(tT); };
    $(".x", v).onclick = cerrar; $(".p", v).onclick = () => ir(-1); $(".n", v).onclick = () => ir(1);
    dl.addEventListener("click", () => { clearTimeout(tT); tT = setTimeout(() => { thx.classList.add("on"); tT = setTimeout(() => thx.classList.remove("on"), 7000); }, 600); });
    v.addEventListener("click", (e) => { if (e.target === v || e.target.classList.contains("c")) cerrar(); });
    addEventListener("keydown", (e) => { if (!open) return;
      if (e.key === "Tab") { const fs = $$("button, a[href]", v).filter((x) => x.offsetParent !== null); if (!fs.length) return; const a = fs[0], z = fs[fs.length - 1];
        if (!v.contains(document.activeElement)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } return; }
      if (e.key === "Escape") cerrar(); else if (e.key === "ArrowLeft") ir(-1); else if (e.key === "ArrowRight") ir(1); });
    let tx = null; v.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; }, { passive: true });
    v.addEventListener("touchend", (e) => { if (tx == null) return; const d = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(d) > 50) ir(d < 0 ? 1 : -1); });
    window.abrir = abrir;
  }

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
    const size = () => { const k = Math.min(devicePixelRatio || 1, 1.5) * .75; cv.width = Math.max(2, Math.round(f.clientWidth * k)); cv.height = Math.max(2, Math.round(f.clientHeight * k)); gl.viewport(0, 0, cv.width, cv.height); };
    let on = false, raf = 0, t0 = performance.now(), off = 12;
    const draw = (now) => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, (Date.now() / 1000) % 100000); gl.uniform1f(uK, K); };
    const frame = (now) => { if (!cv.isConnected) { raf = 0; gl.getExtension("WEBGL_lose_context")?.loseContext(); return; } draw(now); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); raf = on && !reduce ? requestAnimationFrame(frame) : 0; };
    size(); draw(performance.now()); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); addEventListener("resize", () => { size(); if (!raf) frame(performance.now()); });
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(frame); }, { rootMargin: "100px" }).observe(f);
  }
  topo($(".ftr"), 1.9);
  if (matchMedia("(min-width:901px)").matches) topo($(".intro__pin"), 2.2);
})();

/* iconos de pestaña (claro/oscuro) y apple-touch-icon */
;(function () { try { var h = document.head, add = function (a) { var l = document.createElement("link"); for (var k in a) l.setAttribute(k, a[k]); h.appendChild(l); };
  add({ rel: "icon", href: "/assets/icono-oscuro.png", type: "image/png", media: "(prefers-color-scheme: light)" });
  add({ rel: "icon", href: "/assets/icono-claro.png", type: "image/png", media: "(prefers-color-scheme: dark)" });
  add({ rel: "apple-touch-icon", href: "/assets/apple-touch-icon.png" }); } catch (e) {} })();

/* malla de puntos que reacciona al ratón (escritorio) */
;(function () {
  try {
    var dots = document.querySelector(".dots");
    if (!dots || !matchMedia("(hover:hover) and (pointer:fine)").matches || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    var cv = document.createElement("canvas"); cv.className = "dots-fx"; cv.setAttribute("aria-hidden", "true");
    dots.after(cv); var cx = cv.getContext("2d"), W = 0, H = 0, dpr = 1;
    var S = 24, O = 12, R = 150, dark = matchMedia("(prefers-color-scheme: dark)");
    var m = { x: -999, y: -999, tx: -999, ty: -999, a: 0, ta: 0 }, rip = [], run = false, last = 0;
    function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px"; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener("resize", size);
    function go() { if (!run) { run = true; last = performance.now(); requestAnimationFrame(tick); } }
    addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; m.tx = e.clientX; m.ty = e.clientY; m.ta = 1; if (m.a < .02) { m.x = m.tx; m.y = m.ty; } go(); }, { passive: true });
    document.addEventListener("pointerleave", function () { m.ta = 0; go(); });
    addEventListener("blur", function () { m.ta = 0; go(); });
    addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") return; rip.push({ x: e.clientX, y: e.clientY, t: 0 }); go(); });
    function tick(now) {
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var k = 1 - Math.pow(.0009, dt);
      m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; m.a += (m.ta - m.a) * (1 - Math.pow(m.ta ? .002 : .02, dt));
      for (var i = rip.length - 1; i >= 0; i--) { rip[i].t += dt; if (rip[i].t > 1.1) rip.splice(i, 1); }
      cx.clearRect(0, 0, W, H);
      var col = "210,255,2", lt = dark.matches ? .6 : .85;
      var halo = cx.createRadialGradient(m.x, m.y, 0, m.x, m.y, R * 1.1); halo.addColorStop(0, "rgba(" + col + "," + ((dark.matches ? .045 : .09) * m.a) + ")"); halo.addColorStop(1, "rgba(" + col + ",0)");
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
      if (m.a > .01 || m.ta || rip.length) requestAnimationFrame(tick); else { run = false; cx.clearRect(0, 0, W, H); }
    }
  } catch (e) {}
})();

/* enlace «Mi equipo» en el menú superior y en el pie */
(function () {
  try {
    function add(box, sel) {
      if (!box || box.querySelector('a[href="/mi-equipo"]')) return;
      var s = box.querySelector('a[href="/sobre-mi"]'); if (!s) return;
      var a = s.cloneNode(true); a.href = "/mi-equipo"; a.removeAttribute("aria-current");
      var sp = a.querySelectorAll("span"); if (sp.length) { for (var i = 0; i < sp.length; i++) if (!sp[i].children.length) sp[i].textContent = "Mi equipo"; } else a.textContent = "Mi equipo";
      if (sel && location.pathname.indexOf("/mi-equipo") === 0) { a.setAttribute("aria-current", "page"); s.removeAttribute("aria-current"); }
      (box.querySelector('a[href="/works"]') || s).after(a);
    }
    add(document.querySelector(".nav"), true);
    add(document.querySelector(".ftr__cols > div"), false);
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

/* ---- grano de película animado sobre el fondo negro de "Sobre mí" (sin vídeo: se dibujan en un canvas) ---- */
(() => {
  const wrap = document.querySelector(".intro-wrap"), ab = wrap && wrap.querySelector(".about--c");
  if (!wrap || !ab) return;
  const cv = document.createElement("canvas"); cv.className = "about-fx"; cv.setAttribute("aria-hidden", "true");
  wrap.insertBefore(cv, wrap.firstChild);
  const lnA = document.createElement("div"), lnB = document.createElement("div");
  lnA.className = lnB.className = "about-ln"; lnA.setAttribute("aria-hidden", "true"); lnB.setAttribute("aria-hidden", "true"); wrap.append(lnA, lnB);
  const cx = cv.getContext("2d"); if (!cx) { cv.remove(); lnA.remove(); lnB.remove(); return; }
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
    lnA.style.top = top + "px"; lnB.style.top = (top + ab.offsetHeight - 1) + "px";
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

/* ---- títulos grandes: el foco de luz sigue al cursor dentro del texto ---- */
(() => {
  if (!matchMedia("(hover:hover) and (pointer:fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".pagehead h1, .ftr h2").forEach((t) => t.addEventListener("pointermove", (e) => {
    const r = t.getBoundingClientRect(); t.style.setProperty("--gx", (e.clientX - r.left) + "px"); t.style.setProperty("--gy", (e.clientY - r.top) + "px");
  }));
})();
