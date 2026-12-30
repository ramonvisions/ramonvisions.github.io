/* Galerías: fotos operables y visor con ficha (mapa, parámetros, equipo) — se carga solo en las páginas de galería; usa las utilidades de efectos.js (window.RV) */
(() => {
  if (!window.RV) return;
  const { $, $$, root, reduce, fine, io, clamp } = window.RV;
  /* ---- galerías: foco + visor ---- */
  const grids = $$(".masonry, .strip");
  const fotos = [];
  grids.forEach((g) => {
    g.classList.add("rvg");
    $$(":scope > img, :scope > figure", g).forEach((n) => {
      let f = n;
      if (n.tagName === "IMG") { f = document.createElement("figure"); f.className = "rvf"; const rv = n.dataset.rv; n.replaceWith(f); f.appendChild(n); if (rv) { delete n.dataset.rv; f.dataset.rv = "photo"; f.style.setProperty("--d", n.style.getPropertyValue("--d")); io.observe(f); } }
      else { f.classList.add("rvf"); }
      const ov = document.createElement("span"); ov.className = "ov"; f.appendChild(ov);
      const im = $("img", f); if (!im) return;
      f.addEventListener("click", () => window.abrir && window.abrir(fotos.indexOf(f)));
      im.tabIndex = 0; im.setAttribute("role", "button"); im.setAttribute("aria-label", "Ver en grande: " + (im.alt || "foto"));
      im.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); window.abrir && window.abrir(fotos.indexOf(f)); } });
      fotos.push(f);
    });
  });
  /* ---- visor ----
     La foto nueva aparece al instante con la miniatura que ya está cargada y se afina al llegar la grande: nunca se queda la anterior.
     Fichas: data-ficha (álbum) y data-p (parámetros de cada foto) las escribe _herramientas/build.py. */
  if (!fotos.length) return;
  const sec = grids.find((g) => g.dataset.ficha), F = sec ? JSON.parse(sec.dataset.ficha) : null;
  const mov = matchMedia("(max-width:1099.98px)"), CURVA = "cubic-bezier(.16,1,.3,1)";
  const P = fotos.map((f) => { const [t, n, iso, mm, h] = (f.dataset.p || "").split("|"); return t ? { t, s: t.includes("/") ? 1 / t.split("/")[1] : +t, f: +n, iso: +iso, mm: +mm, h } : null; });
  const h1 = $("h1"), titulo = (h1?.getAttribute("aria-label") || h1?.textContent || "").trim();
  const flecha = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const v = document.createElement("div"); v.id = "rv-visor"; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true"); v.setAttribute("aria-label", "Visor de fotos");
  const hayP = P.some(Boolean);
  v.className = (F ? "con-ficha" : "") + (hayP ? " con-par" : "");
  const inst = (k, n, svg) => `<div class="in in-${k}"><div class="in__d" aria-hidden="true">${svg}</div><dt>${n}</dt><dd data-v="${k}"></dd></div>`;
  v.innerHTML = `<div class="v-amb" aria-hidden="true"></div>
<div class="v-top"><p class="v-alb"><b></b><span class="ct" role="status"></span></p><div class="v-acc">${F ? `<button class="fx" aria-pressed="true" aria-label="Mostrar la ficha de la foto" title="Ficha (F)">${flecha("M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4")}</button>` : ""}<button class="x" aria-label="Cerrar" title="Cerrar (Esc)">${flecha("M6 6l12 12M18 6L6 18")}</button></div></div>
<div class="v-cu"><div class="v-esc"></div>${F ? `<div class="v-izq"><p class="v-num" aria-hidden="true"><span class="v-dg"></span><i></i></p>
${hayP ? `<section class="fi fi-par" aria-label="Parámetros"><h2>Parámetros</h2><dl>${inst("f", "Apertura", '<svg viewBox="-50 -50 100 100"><circle r="44" class="l0"/><path class="hj"/><path class="ab"/></svg>')}${inst("s", "Obturación", '<svg viewBox="0 0 100 100"><path class="l0" d="M6 78h88M6 72v12M94 72v12"/><rect class="es" y="25" height="36" rx="18"/><circle class="bo" cy="43" r="18"/></svg>')}${inst("iso", "ISO", `<svg viewBox="0 0 100 100">${Array.from({ length: 81 }, (_, i) => `<circle cx="${10 + (i % 9) * 10}" cy="${10 + Math.floor(i / 9) * 10}" r="2.6"/>`).join("")}</svg>`)}${inst("mm", "Focal", '<svg viewBox="0 0 100 100"><path class="l0" d="M88 8v84"/><path class="an"/><circle cx="12" cy="50" r="4" class="pt"/></svg>')}</dl></section>` : ""}</div>
<div class="v-der"><section class="fi fi-map" aria-label="Lugar"><div class="mp" data-z="0"><svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" role="img"></svg><button class="mp__b" type="button"></button></div><div class="fi__t"><h2></h2><p></p><p class="co"></p></div></section>
<section class="fi fi-eq" aria-label="Equipo y edición">${/A6700/.test(F.camara) && /18-135/.test(F.objetivo) ? `<img class="eq3" src="/img/a6700-18-135.webp" width="746" height="398" loading="lazy" alt="">` : ""}<dl>${F.camara ? `<div><dt>Cámara</dt><dd>${F.camara}</dd></div><div><dt>Objetivo</dt><dd>${F.objetivo}</dd></div>` : ""}<div><dt>Edición</dt><dd class="ed">${F.edicion.map((e) => `<span>${e}</span>`).join("")}</dd></div></dl></section></div>` : ""}</div>
<div class="v-tira"><button class="p" aria-label="Foto anterior">${flecha("M14.5 5L8 12l6.5 7")}</button><div class="v-mi"></div><button class="n" aria-label="Foto siguiente">${flecha("M9.5 5L16 12l-6.5 7")}</button></div>
<div class="hint" aria-hidden="true"><span class="hint__a">‹</span> Desliza para pasar de foto <span class="hint__a">›</span></div>`;
  document.body.appendChild(v); v.inert = true; if (fotos.length < 2) v.classList.add("una");
  $(".v-alb b", v).textContent = titulo;
  const esc = $(".v-esc", v), ct = $(".ct", v), hint = $(".hint", v), tira = $(".v-mi", v), amb = $(".v-amb", v), cu = $(".v-cu", v);
  let cur = 0, open = false, hT, prev = null, capa = null;

  /* tamaños disponibles de cada foto */
  const INFO = fotos.map((f) => {
    const im = $("img", f), set = (im.getAttribute("srcset") || "").split(",").map((x) => x.trim().split(/\s+/)).filter((x) => x[0]).map(([u, w]) => ({ u, w: parseInt(w) })).sort((a, b) => a.w - b.w);
    if (!set.length) set.push({ u: im.src, w: +im.getAttribute("width") || 1600 });
    return { im, set, w: +im.getAttribute("width") || im.naturalWidth || 3, h: +im.getAttribute("height") || im.naturalHeight || 4 };
  });
  const mini = (i) => INFO[i].im.complete && INFO[i].im.currentSrc ? INFO[i].im.currentSrc : INFO[i].set[0].u;
  const grande = (i, w) => { const q = w * Math.min(devicePixelRatio || 1, 2) * .92, s = INFO[i].set; return (s.find((x) => x.w >= q) || s[s.length - 1]).u; };
  const caja = (i) => { const W = esc.clientWidth, H = esc.clientHeight, { w, h } = INFO[i], k = Math.min(W / w, H / h, 1.6); return { w: Math.round(w * k), h: Math.round(h * k) }; };

  tira.innerHTML = INFO.map((x, i) => `<button type="button" tabindex="-1" aria-label="Foto ${i + 1}"><img alt="" loading="lazy" decoding="async" src="${x.set[0].u}"></button>`).join("");
  const minis = $$("button", tira); minis.forEach((b, i) => b.addEventListener("click", () => i !== cur && pon(i, i > cur ? 1 : -1)));

  /* ---- instrumentos: cada parámetro se dibuja y pasa de un valor al siguiente ---- */
  const ruido = Array.from({ length: 81 }, (_, i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); });
  let ver = null, anP = 0;
  const lg = Math.log2, dibuja = (o) => {
    const par = $(".fi-par", v); if (!par) return;
    const r = clamp(44 * Math.pow(3.5 / o.f, .85) * .86, 5, 40), g = o.f * 9 * Math.PI / 180, N = 7, pt = (i) => [r * Math.cos(g + i * 2 * Math.PI / N), r * Math.sin(g + i * 2 * Math.PI / N)];
    let ab = "", hj = "";
    for (let i = 0; i < N; i++) { const [x, y] = pt(i), [x2, y2] = pt(i + 1), dx = x2 - x, dy = y2 - y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, b = x * ux + y * uy, t = -b + Math.sqrt(Math.max(0, b * b - (r * r - 44 * 44))); ab += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); hj += `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + ux * t).toFixed(1)} ${(y + uy * t).toFixed(1)}`; }
    $(".ab", par).setAttribute("d", ab + "Z"); $(".hj", par).setAttribute("d", hj);
    const l = clamp((lg(o.s) + 10.3) / 9, .02, 1) * 58, es = $(".es", par); es.setAttribute("x", (58 - l).toFixed(1)); es.setAttribute("width", (l + 36).toFixed(1)); $(".bo", par).setAttribute("cx", 76);
    const a = clamp((lg(o.iso) - 6.6) / 6.2), cs = $$(".in-iso circle", par); cs.forEach((c, i) => { const q = ruido[i]; c.setAttribute("r", (1.5 + a * q * 3.6).toFixed(2)); c.style.opacity = (.28 + (q - .28) * a).toFixed(2); });
    const th = Math.atan(18 / (o.mm * 1.5)), y = Math.min(42, 76 * Math.tan(th)); $(".an", par).setAttribute("d", `M12 50L88 ${(50 - y).toFixed(1)}V${(50 + y).toFixed(1)}Z`);
    const num = (x) => x < 10 ? x.toFixed(1).replace(".0", "") : Math.round(x);
    $('[data-v="f"]', par).textContent = "f/" + num(o.f); $('[data-v="iso"]', par).textContent = Math.round(o.iso); $('[data-v="mm"]', par).innerHTML = `${Math.round(o.mm)} mm<small>Equiv. 35 mm: ${Math.round(o.mm * 1.5)}</small>`;
    $('[data-v="s"]', par).textContent = o.s < 1 ? `1/${Math.round(1 / o.s)} s` : num(o.s) + " s";
  };
  const params = (i, ya) => {
    const p = P[i], par = $(".fi-par", v); if (!par) return; par.classList.toggle("no", !p); par.inert = !p; if (!p) { ver = null; return; }
    cancelAnimationFrame(anP); const de = ver || { f: 16, s: p.s, iso: 100, mm: p.mm }, t0 = performance.now(), D = 650;
    if (ya || reduce) { ver = { ...p }; return dibuja(ver); }
    const paso = (t) => { const k = clamp((t - t0) / D), e = 1 - Math.pow(1 - k, 4), m = (a, b) => k === 1 ? b : a * Math.pow(b / a, e); ver = { f: m(de.f, p.f), s: m(de.s, p.s), iso: m(de.iso, p.iso), mm: m(de.mm, p.mm) }; dibuja(ver); if (k < 1) anP = requestAnimationFrame(paso); };
    anP = requestAnimationFrame(paso);
  };

  /* ---- mapa propio: de Asturias a las calles del sitio (assets/mapas.json; sin terceros ni cookies) ---- */
  let mapa = 0;
  const AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const trazo = (s) => { const n = (i) => AL.indexOf(s[i]); let d = `M${n(0) * 64 + n(1) - 2048} ${n(2) * 64 + n(3) - 2048}l`; for (let i = 4; i < s.length; i += 2) d += `${n(i) - 31} ${n(i + 1) - 31} `; return d; };
  const zoom = (z) => { const m = $(".mp", v); m.dataset.z = z; const b = $(".mp__b", m); b.textContent = z ? "Asturias" : "Calle"; b.setAttribute("aria-label", z ? "Ver el mapa de Asturias" : "Acercar el mapa hasta la calle"); };
  const cargaMapa = async () => {
    if (mapa || !F) return; mapa = 1; const m = $(".mp", v), t = $(".fi-map .fi__t", v);
    $("h2", t).textContent = F.lugar[0];
    try {
      const j = await (await fetch(sec.dataset.mapas || "/assets/mapas.json")).json(), S = j.sitios[F.mapa], c = {};
      S.k.split("|").forEach((x) => { c[x[0]] = x.slice(2).split(" ").filter(Boolean); });
      const L = (k, cl) => c[k] ? `<path class="${cl}" pathLength="1" d="${c[k].map(trazo).join("")}"/>` : "", [px, py] = S.p;
      const zonas = (c.p || []).map((x) => `<path class="${{ "*": "sitio", "!": "playa", ".": "verde" }[x[0]]}" d="${trazo(x.slice(1))}z"/>`).join("");
      m.style.setProperty("--px", px + "px"); m.style.setProperty("--py", py + "px");
      $("svg", m).setAttribute("aria-label", `Mapa: ${F.lugar.join(", ")}`);
      $("svg", m).innerHTML = `<g class="as"><path class="dn" d="${j.dentro}"/><path class="cj" d="${j.concejos[S.c]}"/><path class="bd" pathLength="1" d="${j.borde}"/></g>
<g class="ca"><g transform="translate(150 100) scale(1.36)">${c.k && S.mar ? `<path class="mar" d="${trazo(c.k[0])}L${S.mar.join(" ")}z"/>` : ""}${zonas}<path class="ed" d="${(c.b || []).map((x) => trazo(x) + "z").join("")}"/>${L("w", "rio")}${L("k", "costa")}${L("t", "tren")}${L("a", "c2")}${L("A", "c1")}</g></g>
<g class="pin"><circle class="on" r="7"/><circle class="on o2" r="7"/><circle class="pu" r="5"/></g>`;
      const g = (x, a, b) => { const q = Math.abs(x), d = Math.floor(q); return `${d}°${String(Math.round((q - d) * 60)).padStart(2, "0")}′ ${x < 0 ? b : a}`; };
      $(".co", t).innerHTML = `${g(S.g[0], "N", "S")} · ${g(S.g[1], "E", "W")}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap, IGN</a>`;
      m.classList.add("ok"); zoom(0); mapa = 2; if (open) setTimeout(() => zoom(1), reduce ? 0 : 1100);
    } catch (e) { m.classList.add("sin"); mapa = 0; }
  };
  $(".mp__b", v)?.addEventListener("click", () => zoom(+$(".mp", v).dataset.z ? 0 : 1));

  /* ---- foto ---- */
  const nueva = (i) => {
    const d = document.createElement("div"), b = caja(i), im = new Image(); d.className = "ph"; d.style.cssText = `width:${b.w}px;height:${b.h}px`;
    d.style.setProperty("--mini", `url("${mini(i)}")`); im.alt = INFO[i].im.alt; im.decoding = "async"; im.draggable = false;
    im.onload = () => { (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => d.classList.add("lista")); }; im.onerror = () => d.classList.add("lista");
    im.src = grande(i, b.w); d.append(im); d.i = i; return d;
  };
  const pre = (i) => { const k = (i + fotos.length) % fotos.length; const im = new Image(); im.decoding = "async"; im.src = grande(k, caja(k).w); };
  /* después de la última foto: el álbum siguiente (sale del enlace .sg del final de la página) y la salida a Trabajos. Pasar otra vez abre ese álbum */
  const sg = $("a.sg"), bn = $(".n", v); let fin = 0, yendo = false;
  const siguiente = sg && { h: sg.getAttribute("href"), t: $("small", sg).textContent, n: $(".sg__w", sg).textContent.trim(), im: $("img", sg) };
  if (siguiente) { const s = (siguiente.im.getAttribute("srcset") || "").match(/\S+-640\.webp/); siguiente.u = s ? s[0] : siguiente.im.src; }
  const ponFin = () => {
    const vieja = capa, a = document.createElement("div"), S = siguiente, W = esc.clientWidth, dx = parseFloat(vieja?.dataset.dx) || 0; a.className = "v-fin"; fin = performance.now(); capa = a;
    a.innerHTML = `<a class="vf" href="${S.h}" data-rep draggable="false"><img src="${S.u}" alt="" width="${S.im.getAttribute("width")}" height="${S.im.getAttribute("height")}" draggable="false"><span class="vf__t"><small>${S.t}</small> <strong>${S.n}</strong> <span class="vf__b">${/álbum/.test(S.t) ? "Ver álbum" : "Ver proyecto"}</span></span></a><p class="vf__o"><a href="/works" data-rep draggable="false">Todos los trabajos</a><button type="button">Volver al principio</button></p>`;
    $("button", a).onclick = () => { pon(0, -1); $(".x", v).focus({ preventScroll: true }); };
    $$(".ph,.v-fin", esc).forEach((x) => { if (x !== vieja) x.remove(); }); esc.append(a); v.classList.add("fin"); cu.scrollTop = 0; ct.textContent = "Fin del álbum"; bn.setAttribute("aria-label", `${S.t}: ${S.n}`);
    minis.forEach((b) => { b.classList.remove("on"); b.removeAttribute("aria-current"); }); $$(".v-izq,.v-der", v).forEach((x) => { x.inert = true; });
    amb.style.backgroundImage = $(".sg__am", sg).style.backgroundImage;
    if (reduce) return vieja?.remove();
    a.animate([{ opacity: 0, transform: `translateX(${Math.min(180, W * .2)}px)` }, { opacity: 1, transform: "none" }], { duration: 720, easing: CURVA });
    vieja?.animate([{ transform: `translateX(${dx}px)`, opacity: 1 }, { transform: `translateX(${dx - Math.min(260, W * .3)}px) scale(.94)`, opacity: 0 }], { duration: 480, easing: "cubic-bezier(.3,.6,.3,1)", fill: "forwards" }).addEventListener("finish", () => vieja.remove());
  };
  const quitaFin = () => { if (!fin) return; fin = 0; v.classList.remove("fin"); bn.setAttribute("aria-label", "Foto siguiente"); $$(".v-izq,.v-der", v).forEach((x) => { x.inert = false; }); };
  /* al salir desde aquí la entrada del visor en el historial se cambia por la página nueva: «atrás» vuelve al álbum de una vez (data-rep, en efectos.js) */
  v.addEventListener("click", (e) => { const a = e.target.closest(".v-fin a"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; yendo = true; if (reduce) { e.preventDefault(); location.replace(a.href); } });
  addEventListener("pageshow", (e) => { if (!e.persisted || !yendo) return; yendo = false; puse = false; cerrar(); });
  const pon = (i, dir = 0, desde = null) => {
    quitaFin(); cur = (i + fotos.length) % fotos.length; const n = fotos.length, vieja = capa, a = nueva(cur); capa = a;
    ct.textContent = `${cur + 1} / ${n}`;
    $$(".ph,.v-fin", esc).forEach((x) => { if (x !== vieja) x.remove(); }); esc.append(a);
    const dx = parseFloat(vieja?.dataset.dx) || 0, W = esc.clientWidth;
    if (reduce || !vieja) vieja?.remove();
    if (!reduce && vieja && dir) {
      a.animate([{ clipPath: dir > 0 ? "inset(0 0 0 100% round 14px)" : "inset(0 100% 0 0 round 14px)", transform: `translateX(${dir * Math.min(180, W * .2)}px) scale(1.06)` }, { clipPath: "inset(0 0 0 0 round 14px)", transform: "none" }], { duration: 720, easing: CURVA });
      vieja.animate([{ transform: `translateX(${dx}px)`, opacity: 1 }, { transform: `translateX(${dx - dir * Math.min(260, W * .3)}px) scale(.94)`, opacity: 0 }], { duration: 480, easing: "cubic-bezier(.3,.6,.3,1)", fill: "forwards" }).onfinish = () => vieja.remove();
    } else vieja?.remove();
    if (desde && !reduce) { const r = a.getBoundingClientRect(); if (r.width) a.animate([{ transform: `translate(${desde.left + desde.width / 2 - r.left - r.width / 2}px,${desde.top + desde.height / 2 - r.top - r.height / 2}px) scale(${desde.width / r.width},${desde.height / r.height})` }, { transform: "none" }], { duration: 760, easing: CURVA }); }
    amb.style.backgroundImage = `url("${INFO[cur].set[0].u.replace(/\/img\/w\/(.+)-\d+\.webp/, "/img/amb/$1.webp")}")`;
    minis.forEach((b, k) => { b.classList.toggle("on", k === cur); if (k === cur) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    const mb = minis[cur]; tira.scrollTo({ left: mb.offsetLeft - tira.clientWidth / 2 + mb.offsetWidth / 2, behavior: dir && !reduce ? "smooth" : "instant" });
    const dg = $(".v-dg", v);
    if (dg) { const s = String(cur + 1).padStart(2, "0"), y = $("span.a", dg); $(".v-num i", v).textContent = "/" + String(n).padStart(2, "0");
      const z = document.createElement("span"); z.className = "a"; z.textContent = s; dg.replaceChildren(...(y && dir && !reduce ? [y, z] : [z]));
      if (y && dir && !reduce) { y.className = "b"; y.animate([{ transform: "none" }, { transform: `translateY(${-dir * 100}%)` }], { duration: 620, easing: CURVA, fill: "forwards" }).onfinish = () => y.remove(); z.animate([{ transform: `translateY(${dir * 100}%)` }, { transform: "none" }], { duration: 620, easing: CURVA }); } }
    params(cur); const h = P[cur]?.h, pf = $(".fi-map .fi__t p", v); if (pf && F) pf.innerHTML = F.lugar[1] + (F.fecha ? `<span>${F.fecha}${h ? ", " + h : ""}</span>` : "");
    clearTimeout(pon.t); pon.t = setTimeout(() => { if (!open || n < 2) return; if (siguiente && cur > n - 3) new Image().src = siguiente.u; pre(cur + (dir || 1)); pre(cur - (dir || 1)); if (n > 3) pre(cur + 2 * (dir || 1)); }, 250);
  };
  const marca = () => { try { sessionStorage.setItem("rv-sw", "1"); } catch (e) {} hint.classList.remove("on"); clearTimeout(hT); };
  const ir = (d) => {
    if (fotos.length < 2 || yendo) return; marca();
    if (fin) { if (d < 0) pon(fotos.length - 1, -1); else if (performance.now() - fin > 600) $(".vf", capa).click(); else vuelve(); return; }
    if (d > 0 && siguiente && cur === fotos.length - 1) ponFin(); else pon(cur + d, d);
  };
  const vuelve = () => { const c = capa; if (!reduce && c.style.transform) c.animate([{ transform: c.style.transform }, { transform: "none" }], { duration: 420, easing: CURVA }); c.style.transform = ""; delete c.dataset.dx; };
  /* el visor ocupa una entrada del historial: «atrás» en el móvil lo cierra en vez de salir del álbum */
  let puse = false, vuelvo = false;
  const entra = () => { history.scrollRestoration = "manual"; history.pushState({ visor: 1 }, ""); puse = true; };
  addEventListener("popstate", () => {
    if (vuelvo) { vuelvo = false; if (open) return entra(); } else if (puse) { puse = false; if (open) cerrar(); } else return;
    requestAnimationFrame(() => { history.scrollRestoration = "auto"; });
  });
  const abrir = (i) => {
    if (!open && !puse && !vuelvo) entra();
    const r = $("img", fotos[i]).getBoundingClientRect(); prev = document.activeElement; open = true; v.inert = false; cu.scrollTop = 0; root.style.overflow = "hidden"; v.classList.add("on"); capa?.remove(); capa = null; ver = null; pon(i, 0, r); $(".x", v).focus({ preventScroll: true });
    if (F) mapa === 2 ? (zoom(0), setTimeout(() => zoom(1), reduce ? 0 : 1000)) : cargaMapa();
    let visto = false; try { visto = !!sessionStorage.getItem("rv-sw"); } catch (e) {}
    if (!visto && !fine && fotos.length > 1) { clearTimeout(hT); hT = setTimeout(() => { if (!open) return; hint.classList.add("on"); hT = setTimeout(() => hint.classList.remove("on"), 3200); }, 900); }
  };
  const cerrar = () => {
    if (!open) return; open = false; if (puse) { puse = false; vuelvo = true; history.back(); } v.inert = true; v.classList.remove("on"); root.style.overflow = ""; hint.classList.remove("on"); clearTimeout(hT);
    const im = $("img", fotos[cur]), r = im.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) fotos[cur].scrollIntoView({ block: "center", behavior: "instant" });
    (prev && fotos.some((f) => f.contains(prev)) ? im : prev)?.focus?.({ preventScroll: true });
  };
  const ficha = () => { if (fin) return; const l = v.classList.toggle("limpio"); $(".fx", v)?.setAttribute("aria-pressed", !l); ajusta(true); };
  const ajusta = (anim) => { if (!open || !capa || fin) return; const r = capa.getBoundingClientRect(), b = caja(cur); capa.style.width = b.w + "px"; capa.style.height = b.h + "px"; const im = $("img", capa), g = grande(cur, b.w); if (!im.src.endsWith(g)) im.src = g;
    if (anim && !reduce) { const q = capa.getBoundingClientRect(); capa.animate([{ transform: `translate(${r.left + r.width / 2 - q.left - q.width / 2}px,${r.top + r.height / 2 - q.top - q.height / 2}px) scale(${r.width / q.width})` }, { transform: "none" }], { duration: 620, easing: CURVA }); } };
  new ResizeObserver(() => ajusta(false)).observe(esc);
  $(".x", v).onclick = cerrar; $(".p", v).onclick = () => ir(-1); $(".n", v).onclick = () => ir(1); if ($(".fx", v)) $(".fx", v).onclick = ficha;
  addEventListener("keydown", (e) => { if (!open) return;
    if (e.key === "Tab") { const fs = $$("button:not([tabindex='-1']), a[href]", v).filter((x) => x.offsetParent !== null && !x.closest("[inert]")); if (!fs.length) return; const a = fs[0], z = fs[fs.length - 1];
      if (!v.contains(document.activeElement)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } return; }
    if (e.key === "Escape") cerrar(); else if (e.key === "ArrowLeft") ir(-1); else if (e.key === "ArrowRight") { if (!(fin && e.repeat)) ir(1); } else if (/^f$/i.test(e.key) && F && !e.ctrlKey && !e.metaKey) ficha(); });

  /* arrastrar: la foto sigue al dedo (o al ratón); un toque la deja sola o vuelve a la ficha */
  let g = null;
  esc.addEventListener("pointerdown", (e) => { if (e.button || !capa) return; g = { x: e.clientX, y: e.clientY, id: e.pointerId, d: 0, eje: 0, t: performance.now() }; });
  esc.addEventListener("pointermove", (e) => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.eje && Math.hypot(dx, dy) > 8) { g.eje = Math.abs(dx) > Math.abs(dy) ? 1 : 2; if (g.eje === 1) try { esc.setPointerCapture(g.id); } catch (_) {} }
    if (g.eje === 1 && fotos.length > 1) { g.d = dx; capa.dataset.dx = dx; capa.style.transform = `translateX(${dx}px) rotate(${dx * .006}deg)`; } });
  const suelta = (e) => { if (!g) return; const q = g; g = null; if (!capa) return;
    if (q.eje === 1) { const vel = Math.abs(q.d) / Math.max(1, performance.now() - q.t); if (e.type !== "pointercancel" && (Math.abs(q.d) > 70 || (Math.abs(q.d) > 24 && vel > .45))) return ir(q.d < 0 ? 1 : -1);
      return vuelve(); }
    if (!q.eje && e.type === "pointerup" && !e.target.closest(".v-fin :is(a,button)")) { if (!e.target.closest(".ph")) cerrar(); else if (F && !mov.matches) ficha(); } };
  esc.addEventListener("pointerup", suelta); esc.addEventListener("pointercancel", suelta);
  window.abrir = abrir;
})();
