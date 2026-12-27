/* mi equipo: anillo de focales. Cada foto está hecha a la focal que indica data-fotos; entre una y otra se acerca la imagen hasta la siguiente.
   El dedo mueve el anillo (o la foto) uno a uno y al soltar sigue con inercia. En cada fotograma solo cambian dos transform; los textos, cuando cambia el número. */
/* la frase de la portada se retira al empezar a bajar */
(() => { const l = document.querySelector(".me__le"); if (!l) return; let ya = null; const lee = () => { const n = scrollY > 40; if (n !== ya) { ya = n; l.classList.toggle("ya", n); } }; addEventListener("scroll", lee, { passive: true }); lee(); })();
(() => {
  const fo = document.querySelector(".fo"); if (!fo) return;
  const $ = (s) => fo.querySelector(s), MIN = 18, MAX = 200, L = Math.log(MAX / MIN), t2f = (t) => MIN * Math.exp(L * t), f2t = (f) => Math.log(f / MIN) / L;
  const F = JSON.parse(fo.dataset.fotos), marco = $(".fo__f"), num = $(".fo__n b"), inp = $("input"), an = $(".fo__an"), ti = $(".fo__ti");
  const eq = $("[data-eq]"), he = $("[data-he]"), a = $("[data-l=a]"), b = $("[data-l=b]"), cono = $(".fo__d path"), am = [...fo.querySelectorAll(".fo__am")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (v) => Math.max(0, Math.min(1, v));
  /* marcas del anillo */
  let h = ""; [18, 24, 35, 50, 70, 100, 135, 200].forEach((f) => { h += `<span style="left:${f2t(f) * 100}%">${f}</span><i class="g" style="left:${f2t(f) * 100}%"></i>`; });
  [20, 22, 28, 31, 40, 45, 55, 60, 65, 80, 90, 110, 120, 150, 165, 180].forEach((f) => { h += `<i style="left:${f2t(f) * 100}%"></i>`; }); ti.innerHTML = h;

  const ims = [{ im: marco.querySelector("img"), ya: true }];
  const carga = (k) => {
    if (k < 0 || k >= F.length) return; if (ims[k]) return ims[k];
    const im = new Image(), u = (w) => `/img/w/${F[k][1]}-${w}.webp`, o = ims[k] = { im, ya: false }; im.alt = F[k][2]; im.decoding = "async"; im.draggable = false;
    im.sizes = "(max-width:1099px) 72vw, 28vw"; im.srcset = `${u(400)} 400w, ${u(800)} 800w`; im.src = u(800); marco.append(im);
    /* lista cuando ya está descodificada: así el cambio de foto no da un tirón */
    (im.decode ? im.decode() : Promise.reject()).catch(() => {}).then(() => { o.ya = true; if (k === cur) muestra(k); }); return o;
  };
  let W = 1, t = 0, v = 0, meta = null, raf = 0, ant = 0, cur = -1, vista = 0, cara = 0, mm = 0, tocado = false;
  const muestra = (k) => { if (!ims[k].ya) return; ims.forEach((o, i) => o && o.im.classList.toggle("on", i === k)); vista = k; };
  const pinta = () => {
    const f = t2f(t), r = Math.round(f); let k = 0; F.forEach((x, i) => { if (r >= x[0]) k = i; });
    ti.style.transform = `translate3d(${(-t * W).toFixed(1)}px,0,0)`;
    const o = carga(k); if (k !== cur) { cur = k; muestra(k); const c = am[cara ^= 1]; c.style.backgroundImage = `url(/img/amb/${F[k][1]}.webp)`; c.classList.add("on"); am[cara ^ 1].classList.remove("on"); }
    ims[vista].im.style.transform = `scale(${Math.max(1, f / F[vista][0]).toFixed(4)})`; if (vista !== k && o) o.im.style.transform = `scale(${Math.max(1, f / F[k][0]).toFixed(4)})`;
    if (r === mm) return; mm = r;
    num.textContent = r; eq.textContent = Math.round(r * 1.5) + " mm"; he.textContent = r > 135 ? "Recorte de una a 135 mm" : `Hecha a ${F[k][0]} mm`;
    a.classList.toggle("on", r <= 135); b.classList.toggle("on", r >= 70);
    const y = Math.min(62, 11.75 / f * 240); cono.setAttribute("d", `M30 70L270 ${(70 - y).toFixed(1)}V${(70 + y).toFixed(1)}z`);
    inp.setAttribute("aria-valuetext", r + " mm"); if (document.activeElement !== inp) inp.value = r;
  };
  const anima = (ahora) => {
    raf = 0; const dt = Math.min(.05, (ahora - (ant || ahora - 16)) / 1000); ant = ahora;
    if (!p) {
      if (meta !== null) { t += (meta - t) * (reduce ? 1 : 1 - Math.exp(-dt * suave)); if (Math.abs(meta - t) < .0005) { t = meta; meta = null; } }
      else { t += v * dt; v *= Math.exp(-dt * 3.4); if (t <= 0 || t >= 1) { t = clamp(t); v = 0; } if (Math.abs(v) < .004) v = 0; }
    }
    pinta(); if (!p && (meta !== null || v)) sigue(); else ant = 0;
  };
  const sigue = () => { if (!raf) raf = requestAnimationFrame(anima); };
  let suave = 9; const ir = (x, s = 9) => { suave = s; v = 0; meta = clamp(x); sigue(); };
  inp.addEventListener("input", () => { tocado = true; ir(f2t(+inp.value)); });

  /* arrastre: en el anillo y en la foto */
  let p = null;
  [an, marco].forEach((z) => {
    z.addEventListener("pointerdown", (e) => { if (e.button) return; tocado = true; meta = null; v = 0; p = { x: e.clientX, t, m: 0, ux: e.clientX, ut: e.timeStamp, v: 0 }; try { z.setPointerCapture(e.pointerId); } catch {} });
    z.addEventListener("pointermove", (e) => {
      if (!p) return; const d = e.clientX - p.x, dt = Math.max(1, e.timeStamp - p.ut); p.m = Math.max(p.m, Math.abs(d));
      p.v = p.v * .6 + (-(e.clientX - p.ux) / W / dt * 1000) * .4; p.ux = e.clientX; p.ut = e.timeStamp; t = clamp(p.t - d / W); sigue();
    });
    const fin = (e) => {
      if (!p) return; const q = p; p = null;
      if (q.m < 5 && e.type === "pointerup") { if (z === an) { const r = an.getBoundingClientRect(); ir(t + (e.clientX - r.left - r.width / 2) / W); } return; }
      if (reduce) return; v = e.timeStamp - q.ut > 90 ? 0 : Math.max(-2.2, Math.min(2.2, q.v)); if (v) sigue();
    };
    z.addEventListener("pointerup", fin); z.addEventListener("pointercancel", fin); z.addEventListener("dragstart", (e) => e.preventDefault());
  });

  const mide = () => { W = ti.offsetWidth; mm = 0; pinta(); };
  addEventListener("resize", mide);
  /* las fotos se piden al acercarse; al llegar, el anillo gira solo una vez hasta 57 mm para que se vea que se mueve */
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); mide(); F.forEach((_, k) => carga(k)); }, { rootMargin: "80% 0px" }).observe(fo);
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); setTimeout(() => { if (!tocado) ir(f2t(57), 2.6); }, 500); }, { threshold: .6 }).observe(marco);
})();
