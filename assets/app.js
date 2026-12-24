(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // menú móvil
  const burger = $(".burger");
  const abreMenu = (o) => { if (!burger) return; document.body.classList.toggle("nav-open", o); burger.setAttribute("aria-expanded", o); burger.setAttribute("aria-label", o ? "Cerrar menú" : "Menú"); $$("main, .ftr, .skip, .ck").forEach((e) => { e.inert = o; }); };
  const menuAbierto = () => document.body.classList.contains("nav-open");
  burger?.addEventListener("click", () => abreMenu(!menuAbierto()));
  /* al volver atrás, el navegador puede restaurar la página con el menú abierto */
  addEventListener("pageshow", (e) => { if (e.persisted) abreMenu(false); });
  addEventListener("resize", () => { if (menuAbierto() && !burger.offsetParent) abreMenu(false); });
  addEventListener("keydown", (e) => {
    if (!burger || !menuAbierto()) return;
    if (e.key === "Escape") { abreMenu(false); burger.focus(); }
    /* con el menú abierto, el tabulador da la vuelta: botón, páginas, logotipo y otra vez el botón */
    if (e.key === "Tab") { const l = [burger, ...$$(".hdr .nav a"), $(".hdr .logo")], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
  });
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
    const btn = $("button[type=submit]", form), label = btn.textContent, t0 = performance.now(), enviados = [];
    const st = document.createElement("p"); st.className = "form__st"; st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    /* trampa para robots: una persona no ve este campo */
    const hp = document.createElement("input"); hp.type = "text"; hp.name = "_web"; hp.tabIndex = -1; hp.autocomplete = "new-password"; hp.setAttribute("aria-hidden", "true"); hp.style.cssText = "position:absolute;left:-9999px;width:0;height:0;opacity:0";
    form.append(hp, st);
    const mailto = (d) => `mailto:${form.dataset.mailto}?subject=${encodeURIComponent("Contacto desde la web: " + d.get("nombre"))}&body=${encodeURIComponent((d.get("servicio") ? "Servicio: " + d.get("servicio") + "\n\n" : "") + d.get("mensaje") + "\n\n— " + d.get("nombre") + " (" + d.get("email") + ")")}`;
    const falla = (t, d) => { st.className = "form__st err"; st.textContent = t + " "; const a = document.createElement("a"); a.href = mailto(d); a.textContent = "Escríbeme desde tu correo"; st.append(a, document.createTextNode(".")); };
    /* errores en español junto a cada campo; se revisan al salir del campo y desaparecen al corregirlos */
    form.noValidate = true;
    const { nombre, email, mensaje } = form.elements, acepta = $(".chk input", form);
    const revisa = new Map([
      [nombre, (v) => v.length < 2 && "Escribe tu nombre."],
      [email, (v) => !v ? "Escribe tu correo para poder responderte." : !/^[^\s@,;]+@[^\s@,;.]+(\.[^\s@,;.]+)*\.[a-z]{2,}$/i.test(v) && "Revisa el correo. Tiene que ser como nombre@correo.com."],
      [mensaje, (v) => v.length < 10 ? "Cuéntame un poco más: qué necesitas, dónde y cuándo." : (v.match(/https?:\/\/|www\./gi) || []).length > 3 && "Hay demasiados enlaces. Deja tres como mucho."],
      [acepta, () => !acepta.checked && "Marca la casilla para poder enviar el mensaje."],
    ]);
    const mira = (c) => {
      const m = revisa.get(c)(c.value.trim()), id = "e-" + (c.name || "acepta"); let e = document.getElementById(id);
      if (m) { if (!e) { e = document.createElement("span"); e.id = id; e.className = "form__e"; c === acepta ? c.closest("label").after(e) : c.after(e); } e.textContent = m; c.setAttribute("aria-invalid", "true"); c.setAttribute("aria-describedby", id); }
      else { e?.remove(); c.removeAttribute("aria-invalid"); c.removeAttribute("aria-describedby"); }
      return !m;
    };
    revisa.forEach((_, c) => {
      c.addEventListener("blur", () => { if (c !== acepta && c.value.trim()) mira(c); });
      c.addEventListener(c === acepta ? "change" : "input", () => { if (c.hasAttribute("aria-invalid")) mira(c); });
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); if (btn.disabled) return;
      const mal = [...revisa.keys()].filter((c) => !mira(c));
      if (mal.length) { st.className = "form__st"; st.textContent = ""; mal[0].focus(); return; }
      [nombre, email, mensaje].forEach((c) => { c.value = c.value.trim(); });
      const d = new FormData(form), ahora = Date.now(), huella = d.get("email") + "|" + d.get("mensaje");
      if (hp.value) return falla("No se ha podido enviar el mensaje.", d);
      if (enviados.some((x) => x.h === huella)) { st.className = "form__st ok"; st.textContent = "Ese mensaje ya está enviado. Te responderé lo antes posible."; return; }
      if (enviados.filter((x) => ahora - x.t < 6e5).length >= 3) return falla("Has enviado varios mensajes seguidos. Espera unos minutos.", d);
      btn.disabled = true; btn.textContent = "Enviando…"; st.textContent = ""; st.className = "form__st";
      const falta = 3000 - (performance.now() - t0); if (falta > 0) await new Promise((r) => setTimeout(r, falta));
      try {
        const r = await fetch("https://api.web3forms.com/submit", {
          method: "POST", signal: AbortSignal.timeout?.(15000), headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ access_key: "bae70e81-7c75-4443-bfd4-0b41322e1cb2", name: d.get("nombre"), email: d.get("email"), message: d.get("mensaje"), servicio: d.get("servicio") || "Sin indicar", subject: "Contacto desde la web: " + d.get("nombre") + (d.get("servicio") ? " (" + d.get("servicio") + ")" : "") }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) === "false") throw new Error(j.message || "error");
        enviados.push({ h: huella, t: ahora }); form.reset(); form.dispatchEvent(new CustomEvent("rv:enviado", { bubbles: true })); st.className = "form__st ok"; st.textContent = "¡Mensaje enviado! Te responderé lo antes posible.";
      } catch (err) {
        falla("No se ha podido enviar el mensaje.", d);
      }
      btn.disabled = false; btn.textContent = label;
    });
  }
  // vídeo de YouTube con consentimiento
  const KEY = "rv-consentimiento-youtube";
  const load = (box) => { box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${box.dataset.yt}?autoplay=1" title="${box.dataset.title}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; };
  $$(".video[data-yt]").forEach((box) => {
    let ok = false; try { const t = +localStorage.getItem(KEY); ok = t > 1 && Date.now() - t < 31536e6; } catch {}
    if (ok) return load(box);
    $("[data-play]", box).addEventListener("click", () => { if ($("[data-remember]", box).checked) try { localStorage.setItem(KEY, Date.now()); } catch {} load(box); });
  });
  $("[data-revoke]")?.addEventListener("click", (e) => { try { localStorage.removeItem(KEY); } catch {} e.target.textContent = "Consentimiento retirado"; });
})();
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add("ready")));
