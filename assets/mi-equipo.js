/* mi equipo: anillo de focales. Cada foto está hecha a la focal que indica data-f; entre una y otra se acerca la imagen hasta la siguiente */
(() => {
  const fo = document.querySelector(".fo"); if (!fo) return;
  const $ = (s) => fo.querySelector(s), MIN = 18, MAX = 200, L = Math.log(MAX / MIN), t2f = (t) => MIN * Math.exp(L * t), f2t = (f) => Math.log(f / MIN) / L;
  const F = JSON.parse(fo.dataset.fotos), marco = $(".fo__f"), num = $(".fo__n b"), n = $(".fo__n"), inp = $("input"), an = $(".fo__an"), ti = $(".fo__ti");
  const eq = $("[data-eq]"), he = $("[data-he]"), a = $("[data-l=a]"), b = $("[data-l=b]"), cono = $(".fo__d path"), am = [...fo.querySelectorAll(".fo__am")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (v) => Math.max(0, Math.min(1, v));
  /* marcas del anillo */
  let h = ""; [18, 24, 35, 50, 70, 100, 135, 200].forEach((f) => { h += `<span style="left:${f2t(f) * 100}%">${f}</span><i class="g" style="left:${f2t(f) * 100}%"></i>`; });
  [20, 22, 28, 31, 40, 45, 55, 60, 65, 80, 90, 110, 120, 150, 165, 180].forEach((f) => { h += `<i style="left:${f2t(f) * 100}%"></i>`; }); ti.innerHTML = h;

  const ims = [marco.querySelector("img")];
  const img = (k) => {
    if (k < 0 || k >= F.length) return; if (ims[k]) return ims[k];
    const i = new Image(), u = (w) => `/img/w/${F[k][1]}-${w}.webp`; i.alt = F[k][2]; i.decoding = "async"; i.draggable = false;
    i.sizes = "(max-width:1099px) 72vw, 28vw"; i.srcset = `${u(400)} 400w, ${u(800)} 800w`; i.src = u(800); marco.append(i); return ims[k] = i;
  };
  let t = 0, meta = 0, raf = 0, cur = -1, cara = 0, tocado = false;
  const pinta = () => {
    const f = t2f(t), r = Math.round(f); let k = 0; F.forEach((x, i) => { if (r >= x[0]) k = i; });
    num.textContent = r; n.style.setProperty("--nw", num.offsetWidth + "px"); fo.style.setProperty("--t", t.toFixed(4));
    const im = img(k); im.style.setProperty("--z", Math.max(1, f / F[k][0]).toFixed(3));
    if (k !== cur) {
      cur = k; img(k + 1); img(k - 1);
      /* si aún no ha cargado, se queda la anterior a la vista */
      const pon = () => { if (cur === k) ims.forEach((x) => x && x.classList.toggle("on", x === im)); }; im.complete ? pon() : im.addEventListener("load", pon, { once: true });
      const c = am[cara ^= 1]; c.style.backgroundImage = `url(/img/w/${F[k][1]}-400.webp)`; c.classList.add("on"); am[cara ^ 1].classList.remove("on");
    }
    eq.textContent = Math.round(r * 1.5) + " mm"; he.textContent = r > 135 ? "Recorte de una a 135 mm" : `Hecha a ${F[k][0]} mm`;
    a.classList.toggle("on", r <= 135); b.classList.toggle("on", r >= 70);
    const g = Math.atan(11.75 / f), y = Math.min(62, Math.tan(g) * 240); cono.setAttribute("d", `M30 70L270 ${70 - y}V${70 + y}z`);
    inp.setAttribute("aria-valuetext", r + " mm"); if (document.activeElement !== inp) inp.value = r;
  };
  const va = () => { raf = 0; const d = meta - t; t = reduce || Math.abs(d) < .0006 ? meta : t + d * .16; pinta(); if (t !== meta) raf = requestAnimationFrame(va); };
  let todas = false;
  const ir = (x) => { if (!todas) { todas = true; F.forEach((_, k) => img(k)); } meta = clamp(x); if (!raf) raf = requestAnimationFrame(va); };
  inp.addEventListener("input", () => { tocado = true; ir(f2t(+inp.value)); });
  let p = null;
  an.addEventListener("pointerdown", (e) => { if (e.button) return; tocado = true; p = { x: e.clientX, t: meta, m: 0 }; an.setPointerCapture(e.pointerId); });
  an.addEventListener("pointermove", (e) => { if (!p) return; const d = e.clientX - p.x; p.m = Math.max(p.m, Math.abs(d)); ir(p.t - d / ti.offsetWidth); });
  const fin = (e) => { if (!p) return; if (p.m < 5 && e.type === "pointerup") ir(p.t + (e.clientX - innerWidth / 2) / ti.offsetWidth); p = null; };
  an.addEventListener("pointerup", fin); an.addEventListener("pointercancel", fin);
  addEventListener("resize", pinta);
  /* al llegar, el anillo gira solo una vez hasta 57 mm para que se vea que se mueve */
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); pinta(); document.fonts?.ready.then(pinta); setTimeout(() => { if (!tocado) ir(f2t(57)); }, 700); }, { threshold: .35 }).observe(fo);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); pinta(); } }, { rootMargin: "60% 0px" }).observe(fo);
})();
