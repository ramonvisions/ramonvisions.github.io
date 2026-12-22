/* Galerías: fotos operables y visor — se carga solo en las páginas de galería; usa las utilidades de efectos.js (window.RV) */
(() => {
  if (!window.RV) return;
  const { $, $$, root, reduce, fine, io, clamp } = window.RV;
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
  if (fotos.length) {
    const v = document.createElement("div"); v.id = "rv-visor"; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true"); v.setAttribute("aria-label", "Visor de fotos");
    v.innerHTML = `<div class="c"><img alt=""><div class="pn"><b>Cámara</b><span data-c></span><b>Objetivo</b><span data-o></span><b>Lugar</b><span data-l></span></div></div><button class="x" aria-label="Cerrar">✕</button><a class="dl" download aria-label="Descargar foto" title="Descargar foto" href="#"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a><button class="p" aria-label="Foto anterior">‹</button><button class="n" aria-label="Foto siguiente">›</button><div class="ct"></div><div class="hint" aria-hidden="true"><span class="hint__a">‹</span> Desliza para pasar de foto <span class="hint__a">›</span></div><div class="thx" role="status" aria-live="polite">¡Gracias por descargarla! Si la subes, etiquétame en <a href="https://www.instagram.com/ramonvisions/" target="_blank" rel="noopener">@ramonvisions</a> 🧡</div>`;
    document.body.appendChild(v); v.inert = true;
    if (DATOS) { v.classList.add("has-info"); $("[data-c]", v).textContent = DATOS.camara; $("[data-o]", v).textContent = DATOS.objetivo; $("[data-l]", v).textContent = DATOS.lugar; }
    const im = $("img", v), ct = $(".ct", v), dl = $(".dl", v), hint = $(".hint", v), thx = $(".thx", v); let cur = 0, open = false, hT, tT, prev = null;
    const slug = location.pathname.replace(/\/+$/, "").split("/").pop() || "foto";
    const pon = (i, dir = 0) => {
      cur = (i + fotos.length) % fotos.length; const src = $("img", fotos[cur]); ct.textContent = `${cur + 1} / ${fotos.length}`;
      /* visor: la versión más grande del srcset; descarga: el archivo original */
      const big = (src.getAttribute("srcset") || "").split(",").map((x) => x.trim().split(/\s+/)).filter((x) => x[0]).sort((p, q) => parseInt(q[1]) - parseInt(p[1]))[0];
      const u = big ? big[0] : (src.currentSrc || src.src), orig = src.src;
      dl.href = orig; dl.setAttribute("download", `ramonvisions-${slug}-${String(cur + 1).padStart(2, "0")}.${(orig.match(/\.(jpe?g|png|webp)(\?|$)/i) || [, "jpg"])[1].toLowerCase()}`);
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

})();
