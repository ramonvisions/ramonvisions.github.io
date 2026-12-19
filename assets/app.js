(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // menú móvil
  const burger = $(".burger");
  burger?.addEventListener("click", () => { const o = document.body.classList.toggle("nav-open"); burger.setAttribute("aria-expanded", o); });
  // volver arriba
  $("[data-top]")?.addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); });
  // portada: diapositivas (fondo, título y botón cambian juntos)
  const slides = $$(".hero [data-slide]"), dots = $$(".hero__dots button");
  if (slides.length > 1) {
    let i = 0, timer;
    const show = (n) => { i = n; slides.forEach((s, k) => s.classList.toggle("on", k === n)); dots.forEach((d, k) => d.classList.toggle("on", k === n)); };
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
  // texto con efecto de escritura
  const t = $("[data-type]");
  if (t && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const full = t.dataset.type; t.textContent = "";
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); let n = 0; const id = setInterval(() => { t.textContent = full.slice(0, ++n); if (n >= full.length) clearInterval(id); }, 70); }, { threshold: .4 }).observe(t);
  }
  // formulario de contacto -> correo
  const form = $(".form[data-mailto]");
  form?.addEventListener("submit", (e) => {
    e.preventDefault(); const d = new FormData(form);
    const body = `${d.get("mensaje")}\n\n— ${d.get("nombre")} (${d.get("email")})`;
    location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent("Contacto desde la web: " + d.get("nombre"))}&body=${encodeURIComponent(body)}`;
  });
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
