(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // menú móvil
  const burger = $(".burger");
  burger?.addEventListener("click", () => { const o = document.body.classList.toggle("nav-open"); burger.setAttribute("aria-expanded", o); });
  /* al volver atrás, el navegador puede restaurar la página con el menú abierto */
  addEventListener("pageshow", (e) => { if (e.persisted && burger) { document.body.classList.remove("nav-open"); burger.setAttribute("aria-expanded", "false"); } });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && burger && document.body.classList.contains("nav-open")) { document.body.classList.remove("nav-open"); burger.setAttribute("aria-expanded", "false"); burger.focus(); } });
  /* barra superior en ordenador: vuelve al subir, sin tener que llegar arriba del todo */
  const raiz = document.documentElement, ancha = matchMedia("(min-width:810px) and (min-height:500.02px),(min-width:1000.02px)");
  let ya = scrollY, sube = 0, pend = false;
  const barra = () => {
    pend = false; const y = Math.max(0, scrollY), d = y - ya; ya = y;
    if (y < 2 || !ancha.matches) { raiz.classList.remove("hd-fx", "hd-on", "hd-mv"); sube = 0; return; }
    const fija = raiz.classList.contains("hd-fx");
    if (!fija && y > 110) { raiz.classList.add("hd-fx"); requestAnimationFrame(() => requestAnimationFrame(() => raiz.classList.add("hd-mv"))); }
    if (!d) return;
    sube = d < 0 ? sube - d : 0;
    if (d > 0) raiz.classList.remove("hd-on"); else if (sube > 24 && raiz.classList.contains("hd-fx")) raiz.classList.add("hd-on");
  };
  addEventListener("scroll", () => { if (!pend) { pend = true; requestAnimationFrame(barra); } }, { passive: true });
  ancha.addEventListener("change", barra); barra();
  // portada: diapositivas (fondo, título y botón cambian juntos)
  const slides = $$(".hero [data-slide]"), dots = $$(".hero__dots button");
  /* las fotos de las diapositivas ocultas se cargan después de la página, para no competir con la primera */
  const tarde = () => $$(".hero img[data-srcset]").forEach((im) => { im.srcset = im.dataset.srcset; im.src = im.dataset.src; im.removeAttribute("data-srcset"); im.removeAttribute("data-src"); });
  if (document.readyState === "complete") tarde(); else addEventListener("load", tarde, { once: true });
  if (slides.length > 1) {
    let i = 0, timer;
    const show = (n) => { tarde(); if (document.querySelector(".intro.is-frozen")) return; i = n; slides.forEach((s, k) => s.classList.toggle("on", k === n)); dots.forEach((d, k) => d.classList.toggle("on", k === n)); };
    const start = () => { clearInterval(timer); timer = setInterval(() => show((i + 1) % slides.length), 5000); };
    dots.forEach((d) => d.addEventListener("click", () => { show(+d.dataset.go); start(); }));
    start();
  }
  // reloj local (Europe/Madrid)
  const clock = $("[data-clock] b");
  if (clock) { const f = () => clock.textContent = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" }).format(new Date()); f(); setInterval(f, 20000); }
  // acordeón de servicios
  const items = $$(".acc__i");
  items.forEach((it) => it.addEventListener("mouseenter", () => { items.forEach((x) => x.classList.toggle("open", x === it)); }));
  // formulario de contacto -> se envía por correo con Web3Forms (sin servidor propio)
  const form = $(".form[data-mailto]");
  if (form) {
    const btn = $("button[type=submit]", form), label = btn.textContent;
    const st = document.createElement("p"); st.className = "form__st"; st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    const hp = document.createElement("input"); hp.type = "text"; hp.name = "_honey"; hp.tabIndex = -1; hp.autocomplete = "off"; hp.setAttribute("aria-hidden", "true"); hp.style.cssText = "position:absolute;left:-9999px;width:0;height:0;opacity:0";
    form.append(hp, st);
    const mailto = (d) => `mailto:${form.dataset.mailto}?subject=${encodeURIComponent("Contacto desde la web: " + d.get("nombre"))}&body=${encodeURIComponent((d.get("servicio") ? "Servicio: " + d.get("servicio") + "\n\n" : "") + d.get("mensaje") + "\n\n— " + d.get("nombre") + " (" + d.get("email") + ")")}`;
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); if (hp.value) return;
      const d = new FormData(form); btn.disabled = true; btn.textContent = "Enviando…"; st.textContent = ""; st.className = "form__st";
      try {
        const r = await fetch("https://api.web3forms.com/submit", {
          method: "POST", signal: AbortSignal.timeout?.(15000), headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ access_key: "bae70e81-7c75-4443-bfd4-0b41322e1cb2", name: d.get("nombre"), email: d.get("email"), message: d.get("mensaje"), servicio: d.get("servicio") || "Sin indicar", subject: "Contacto desde la web: " + d.get("nombre") + (d.get("servicio") ? " (" + d.get("servicio") + ")" : "") }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) === "false") throw new Error(j.message || "error");
        form.reset(); form.dispatchEvent(new CustomEvent("rv:enviado")); st.className = "form__st ok"; st.textContent = "¡Mensaje enviado! Te responderé lo antes posible.";
      } catch (err) {
        st.className = "form__st err"; st.textContent = "No se ha podido enviar el mensaje. ";
        const a = document.createElement("a"); a.href = mailto(d); a.textContent = "Escríbeme desde tu correo"; st.append(a, document.createTextNode("."));
      }
      btn.disabled = false; btn.textContent = label;
    });
  }
  // vídeo de YouTube con consentimiento
  const KEY = "rv-consentimiento-youtube";
  const load = (box) => { box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${box.dataset.yt}?autoplay=1" title="${box.dataset.title}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; };
  $$(".video[data-yt]").forEach((box) => {
    let ok = false; try { ok = localStorage.getItem(KEY) === "1"; } catch {}
    if (ok) return load(box);
    $("[data-play]", box).addEventListener("click", () => { if ($("[data-remember]", box).checked) try { localStorage.setItem(KEY, "1"); } catch {} load(box); });
  });
  $("[data-revoke]")?.addEventListener("click", (e) => { try { localStorage.removeItem(KEY); } catch {} e.target.textContent = "Consentimiento retirado"; });
})();
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add("ready")));
