/* contacto: un chat de ejemplo al llegar; al elegir qué necesitas cambian la palabra, la foto y el fondo */
(() => {
  const ct = document.querySelector(".ct"); if (!ct) return;
  const $ = (s) => ct.querySelector(s), form = $(".form"), op = $(".ct__op"), radios = [...op.querySelectorAll("input")], msg = $("textarea");
  const chat = $(".ch"), esc = $(".ct__es"), pal = $(".ct__pal"), base = msg.placeholder, capas = {}, cosa = {};
  const url = (r, w) => `/img/w/${r.dataset.foto}-${w}.webp`;
  const capa = (r) => {
    if (!r.dataset.foto) return null;
    if (capas[r.value]) return capas[r.value];
    const a = document.createElement("div"), p = document.createElement("div"), im = new Image();
    a.className = "ct__amb"; a.style.backgroundImage = `url(/img/amb/${r.dataset.foto}.webp)`; p.className = "ct__ph";
    im.alt = ""; im.sizes = "(max-width:1099px) 60vw, 32vw"; im.srcset = [400, 800].map((w) => `${url(r, w)} ${w}w`).join(", "); im.src = url(r, 800);
    p.append(im); pal.before(a); esc.append(p); void p.offsetWidth;
    return capas[r.value] = { a, p };
  };
  const pon = (palabra, r) => {
    pal.querySelectorAll("span").forEach((s) => s.classList.toggle("on", s.dataset.p === palabra));
    const c = r && capa(r); Object.values(cosa).forEach((x) => x.classList.remove("on"));
    Object.values(capas).forEach((x) => { x.a.classList.toggle("on", x === c); x.p.classList.toggle("on", x === c); });
    chat.classList.toggle("no", palabra !== "Hola" && palabra !== "Gracias"); chat.classList.toggle("gr", palabra === "Gracias"); charla(palabra === "Hola");
  };
  /* el chat: quien busca un servicio (tú, derecha) pregunta y Ramón (yo, izquierda) contesta. Tres conversaciones, una detrás de otra */
  const DEP = "a2wOhOc6RPDz1ayjRJpuqkkRV4", CON = "4VQ9weTyOGZoA6oK48LG5vX8Ck", DIS = "qEcdehY52a5rBY7ckJnTrWN70B8";
  const CHATS = [
    [["tu", "Busco fotógrafo para un partido este sábado."], ["yo", "¡Hola! Cuéntame: ¿qué deporte es y dónde se juega?"], ["tu", "Fútbol, en Langreo. A las cinco."], ["yo", DEP, 1], ["yo", "Mira, de otro partido. Mándame los datos y te preparo presupuesto."]],
    [["tu", "Tocamos el mes que viene y queremos fotos del concierto."], ["yo", "¡Qué bien! ¿En qué sala y a qué hora empezáis?"], ["tu", "En Oviedo, a las diez."], ["yo", CON, 1], ["yo", "Esta es de otro concierto. ¿Las queréis para redes o para prensa?"]],
    [["tu", "¿También haces carteles? Necesito uno para un torneo."], ["yo", "Sí. ¿Se va a ver en redes, impreso o las dos cosas?"], ["tu", "Las dos cosas."], ["yo", DIS, 1], ["yo", "Perfecto. Te paso un póster mío para que veas el estilo."]]
  ];
  const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches, lista = $(".ch__l"), MUELLE = CSS.supports("transition-timing-function", "linear(0,1)") ? "linear(0,.24 9%,.62 19%,.92 30%,1.04 39%,1.055 46%,1.03 57%,1.002 72%,.997 82%,1)" : "cubic-bezier(.3,1.35,.5,1)";
  let sigue = false, visto = true, escribe = false, turno = 0, n = 0;
  const espera = (ms, t) => new Promise((ok, no) => { let q = ms, a = performance.now(); const v = () => { if (t !== turno) return no(); const b = performance.now(); if (sigue && visto && !escribe && !document.hidden) q -= Math.min(250, b - a); a = b; q <= 0 ? ok() : setTimeout(v, Math.min(120, Math.max(16, q))); }; v(); });
  /* al llegar un mensaje, los anteriores suben a su nuevo sitio con un muelle */
  const mueve = (cambia, salvo) => {
    const antes = [...lista.children].map((e) => [e, e.offsetTop]); cambia();
    antes.forEach(([e, y]) => { const d = y - e.offsetTop; if (d && e !== salvo) e.animate({ transform: [`translateY(${d}px)`, "none"] }, { duration: 620, easing: MUELLE, composite: "add" }); });
    while (lista.children.length > 2 && lista.firstChild.offsetTop + lista.firstChild.offsetHeight < -40) lista.firstChild.remove();
  };
  const globo = (de) => { const e = document.createElement("div"); e.className = `bo ${de}`; e.innerHTML = `${de === "yo" ? '<img class="ch__o" src="/assets/icono-claro.png" alt="" width="100" height="100">' : ""}<div></div>`; return e; };
  /* el globo se ciñe al texto: sin hueco a la derecha cuando ocupa varias líneas */
  const cine = (p) => { p.style.width = p.style.maxWidth = ""; const g = document.createRange(); g.selectNodeContents(p); const w = Math.max(...[...g.getClientRects()].map((q) => q.right)) - p.getBoundingClientRect().left; p.style.width = Math.ceil(w + parseFloat(getComputedStyle(p).paddingRight)) + 1 + "px"; p.style.maxWidth = "none"; };
  addEventListener("resize", () => lista.classList.contains("vivo") && lista.querySelectorAll("p").forEach(cine));
  const sale = (e) => { const d = e.lastChild; d.animate({ transform: ["scale(.3)", "none"], opacity: [0, 1, 1] }, { duration: 560, easing: MUELLE }); };
  const manda = async ([de, que, foto], t) => {
    const e = globo(de), d = e.lastChild; let dentro;
    if (foto) { dentro = new Image(); dentro.alt = ""; dentro.src = `/img/w/${que}-400.webp`; } else { dentro = document.createElement("p"); dentro.textContent = que; }
    if (de === "tu") { d.append(dentro); mueve(() => { lista.append(e); cine(dentro); }); sale(e); return; }
    /* Ramón escribe… */
    const F = parseFloat(getComputedStyle(chat).fontSize); e.classList.add("escribe"); d.innerHTML = '<span class="pts"><i style="--n:0"></i><i style="--n:1"></i><i style="--n:2"></i></span>';
    d.style.width = 3.72 * F + "px"; d.style.height = 2.62 * F + "px";
    mueve(() => lista.append(e)); sale(e); await espera(foto ? 900 : 700 + Math.min(900, que.length * 14), t);
    if (foto) await Promise.race([dentro.decode().catch(() => {}), espera(1500, t)]); if (t !== turno) throw 0;
    /* …y los puntos se estiran hasta ser el mensaje */
    const w0 = d.offsetWidth, h0 = d.offsetHeight; e.classList.remove("escribe"); e.classList.toggle("fo", !!foto);
    mueve(() => { d.style.width = d.style.height = ""; d.textContent = ""; d.append(dentro); if (!foto) cine(dentro); }, e);
    const w1 = d.offsetWidth, h1 = d.offsetHeight; if (foto) dentro.style.width = w1 + "px";
    dentro.animate({ opacity: [0, 0, 1] }, { duration: 420 });
    d.animate({ width: [w0 + "px", w1 + "px"], height: [h0 + "px", h1 + "px"], marginTop: [h1 - h0 + "px", "0px"] }, { duration: 520, easing: "cubic-bezier(.2,1.1,.4,1)" });
  };
  const bucle = async () => {
    const t = ++turno; lista.classList.add("vivo"); lista.textContent = "";
    try {
      await espera(1150, t); esc.classList.add("charla");
      for (;; n = (n + 1) % CHATS.length) {
        for (const m of CHATS[n]) { await manda(m, t); await espera(m[2] ? 650 : 900 + m[1].length * (m[0] === "tu" ? 14 : 30), t); }
        await espera(2200, t);
        await Promise.all([...lista.children].map((e, i) => e.animate({ transform: ["none", "translateY(-46px)"], opacity: [1, 0] }, { duration: 420, delay: i * 45, easing: "cubic-bezier(.6,0,.9,.4)", fill: "forwards" }).finished)); if (t !== turno) return;
        lista.textContent = ""; await espera(500, t);
      }
    } catch {}
  };
  const charla = (va) => { if (quieto) return esc.classList.add("charla"); if (va && !turno) { sigue = true; bucle(); } else sigue = va; };
  /* mientras se rellena el formulario, el chat espera */
  form.addEventListener("focusin", (e) => { escribe = e.target.matches("textarea,input:not([type=radio],[type=checkbox])"); }); form.addEventListener("focusout", () => { escribe = false; });
  new IntersectionObserver(([e]) => { visto = e.isIntersecting; }).observe(chat);
  /* la cámara de «Otra cosa», que solo se carga si hace falta */
  const saca = (cl, src) => { chat.classList.add("no"); let x = cosa[cl]; if (!x) { x = cosa[cl] = new Image(); x.className = cl; x.alt = ""; x.src = src; esc.append(x); void x.offsetWidth; } x.classList.add("on"); };
  const elige = () => {
    const i = radios.findIndex((r) => r.checked), r = radios[i];
    op.style.setProperty("--ce", r ? 1 : 0); op.classList.toggle("fin", i === radios.length - 1);
    if (r) { op.style.setProperty("--cx", i % 2); op.style.setProperty("--cy", Math.floor(i / 2)); }
    msg.placeholder = r?.dataset.ayuda || base;
    pon(r?.dataset.palabra || "Hola", r); if (r && !r.dataset.foto) saca("ct__cm", "/img/a6700-18-135.webp");
  };
  op.addEventListener("change", elige);
  op.addEventListener("pointerover", (e) => { const r = e.target.closest("label")?.querySelector("input"); if (r) capa(r); });
  /* al enviarse (app.js), la escena da las gracias y el chat se cierra con el mensaje de verdad y la respuesta */
  let suyo = {}; form.addEventListener("submit", () => { suyo = { n: form.nombre.value.trim().split(/\s+/)[0], m: msg.value.trim().replace(/\s+/g, " ") }; }, true);
  form.addEventListener("rv:enviado", () => {
    elige(); esc.classList.remove("charla"); pon("Gracias"); const t = ++turno, corto = (x, k) => x.length > k ? x.slice(0, k).replace(/\s+\S*$/, "") + "…" : x, { n = "", m = "" } = suyo;
    const fin = [["tu", corto(m, 80) || "¡Hola! Busco fotógrafo."], ["yo", `¡Recibido${n && n.length < 16 ? ", " + n : ""}! Te contesto por correo en cuanto pueda.`]]; lista.classList.add("vivo"); lista.textContent = "";
    if (quieto) return fin.forEach(([de, x]) => { const e = globo(de), p = document.createElement("p"); p.textContent = x; e.lastChild.append(p); lista.append(e); cine(p); });
    sigue = true; escribe = false; espera(850, t).then(() => manda(fin[0], t)).then(() => espera(1000, t)).then(() => manda(fin[1], t)).catch(() => {});
  });
  /* los álbumes enlazan con la opción ya elegida: /contacto#foto-deportiva */
  const nombre = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "-"), pide = nombre(decodeURIComponent(location.hash.slice(1)));
  if (pide) radios.forEach((r) => { if (nombre(r.value) === pide) r.checked = true; });
  addEventListener("pageshow", elige);
})();
