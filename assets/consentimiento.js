/* aviso de cookies y Google Analytics 4. build.py solo lo pone en las páginas si hay un ID en _partials/analitica.json.
   Nada de Google se carga hasta pulsar «Aceptar». La respuesta se recuerda 12 meses y se cambia en /cookies. */
(() => {
  const ID = document.currentScript.dataset.ga, K = "rv-consentimiento-analitica", ANIO = 31536e6, D = document;
  if (!/^G-[A-Z0-9]+$/.test(ID)) return;
  const lee = () => { try { const v = JSON.parse(localStorage.getItem(K)); return v && Date.now() - v.t < ANIO ? v.si : null; } catch { return null; } };
  const guarda = (si) => { try { localStorage.setItem(K, JSON.stringify({ si, t: Date.now() })); } catch {} };
  const gtag = window.gtag = function () { (window.dataLayer = window.dataLayer || []).push(arguments); };
  let puesto = false;
  const carga = () => {
    window["ga-disable-" + ID] = false;
    if (puesto) return; puesto = true;
    gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
    gtag("js", new Date());
    gtag("config", ID, { cookie_expires: 34128e3, allow_google_signals: false, allow_ad_personalization_signals: false });
    const s = D.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID; D.head.append(s);
  };
  const quita = () => {
    window["ga-disable-" + ID] = true;
    D.cookie.split(";").map((c) => c.split("=")[0].trim()).filter((n) => /^_ga(_|$)/.test(n)).forEach((n) => { for (const d of ["", ";domain=" + location.hostname, ";domain=." + location.hostname]) D.cookie = n + "=;path=/;max-age=0" + d; });
  };
  /* lo que interesa medir: mensajes enviados y clics en WhatsApp, correo e Instagram */
  const mide = (n, p) => { if (puesto && !window["ga-disable-" + ID]) gtag("event", n, p); };
  D.addEventListener("rv:enviado", () => mide("generate_lead", { metodo: "formulario" }), true);
  D.addEventListener("click", (e) => { const a = e.target.closest?.("a[href]"); if (!a) return; const m = /wa\.me/.test(a.href) ? "whatsapp" : /^mailto:/.test(a.href) ? "correo" : /instagram\.com|ig\.me/.test(a.href) ? "instagram" : ""; if (m) mide("contact", { metodo: m }); });
  let caja;
  const cierra = () => { caja?.remove(); caja = null; };
  const decide = (si) => { guarda(si); si ? carga() : quita(); cierra(); D.dispatchEvent(new CustomEvent("rv:cookies")); };
  const abre = () => {
    if (caja) return caja;
    caja = D.createElement("section"); caja.className = "ck"; caja.setAttribute("aria-label", "Aviso de cookies");
    caja.innerHTML = '<p>¿Me dejas usar cookies de Google Analytics? Solo para saber cuánta gente visita la web y qué trabajos se ven más. <a href="/cookies">Política de cookies</a></p><div><button class="btn" type="button" data-ck="0">Rechazar</button><button class="btn" type="button" data-ck="1">Aceptar</button></div>';
    caja.addEventListener("click", (e) => { const b = e.target.closest("[data-ck]"); if (b) decide(b.dataset.ck === "1"); });
    /* en las escenas fijas (Trabajos y, en el móvil, Mi equipo) taparía los botones: espera a que la escena termine */
    const es = D.querySelector(matchMedia("(max-width:1099.98px)").matches ? ".tr, .e3" : ".tr");
    if (es) { caja.classList.add("esp"); const c = caja; new IntersectionObserver(([e]) => c.classList.toggle("esp", e.isIntersecting), { rootMargin: "-40% 0px -40% 0px" }).observe(es); }
    D.body.append(caja); return caja;
  };
  const v = lee();
  if (v === true) carga();
  else if (v === null) {   // deja ver la primera pantalla: sale al bajar o a los 6 segundos (hasta que se responde no se carga nada)
    const mira = () => { if (scrollY > innerHeight * .4) sale(); }, t = setTimeout(() => sale(), 6000), sale = () => { clearTimeout(t); removeEventListener("scroll", mira); if (lee() === null) abre(); };
    addEventListener("scroll", mira, { passive: true });
  }
  D.querySelectorAll("[data-cookies]").forEach((b) => b.addEventListener("click", () => { abre().querySelector("button").focus(); }));
})();
