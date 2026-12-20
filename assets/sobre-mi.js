/* Animaciones solo de "Sobre mí": titular que sube palabra a palabra, subrayados verdes,
   retrato que se descubre con parallax, banda de textos con el scroll y encabezados subrayados. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  /* titular: cada palabra sube desde una máscara */
  const h1 = $(".pagehead h1");
  if (h1 && !reduce) {
    const txt = h1.textContent.trim(); h1.setAttribute("aria-label", txt);
    h1.removeAttribute("data-rv"); h1.style.removeProperty("--d");
    h1.textContent = ""; h1.classList.add("sm-h1");
    txt.split(/\s+/).forEach((w, i, a) => {
      const m = document.createElement("span"); m.className = "wm"; m.setAttribute("aria-hidden", "true");
      const s = document.createElement("span"); s.className = "wi"; s.style.setProperty("--i", i); s.textContent = w;
      m.append(s); h1.append(m); if (i < a.length - 1) h1.append(" ");
    });
  }

  /* subrayado verde en frases del texto principal */
  const lead = $(".pagehead .lead");
  if (lead) ["salirme de lo previsible", "una mirada propia"].forEach((ph) => {
    const tw = document.createTreeWalker(lead, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) {
      const i = n.textContent.indexOf(ph); if (i < 0) continue;
      const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + ph.length);
      const sp = document.createElement("span"); sp.className = "mk"; rg.surroundContents(sp); break;
    }
  });

  /* retrato: marco con recorte + parallax */
  const por = $(".pagehead .portrait");
  let pw = null;
  if (por && !reduce) {
    por.removeAttribute("data-rv"); por.style.removeProperty("--d");
    pw = document.createElement("div"); pw.className = "pw";
    por.replaceWith(pw); pw.append(por);
  }

  /* banda de textos entre la portada y la formación */
  const first = $("main .sec");
  let band = null, rows = [];
  if (first) {
    band = document.createElement("div"); band.className = "smq"; band.setAttribute("aria-hidden", "true");
    band.innerHTML = `<div class="mq mq--a" data-mq="-1"><div class="mq__t">${'<span><i>Fotografía</i> y vídeo</span><span>·</span><span>Iluminación <i>y luz</i></span><span>·</span>'.repeat(3)}</div></div><div class="mq mq--b" data-mq="1"><div class="mq__t">${'<span>Diseño gráfico</span><span>·</span><span>Montaje y color</span><span>·</span><span>Langreo</span><span>·</span>'.repeat(3)}</div></div>`;
    first.parentNode.insertBefore(band, first);
    rows = $$(".mq", band);
  }

  /* encabezados con subrayado que se dibuja */
  const hls = [];
  $$(".two > h2.slash").forEach((h) => {
    const sp = document.createElement("span"); sp.className = "sm-hl";
    while (h.firstChild) sp.append(h.firstChild);
    h.append(sp); hls.push(sp);
    if (reduce) sp.style.setProperty("--u", 1);
  });

  /* arranque: tras la cortina de página, si la hay */
  const go = () => root.classList.add("sm-go");
  if (reduce) go();
  else setTimeout(() => requestAnimationFrame(go), document.getElementById("rv-cortina") ? 1100 : 180);

  if (reduce) return;

  /* scroll */
  const measure = () => rows.forEach((m) => { m._w = $(".mq__t", m).scrollWidth / 3; });
  measure(); addEventListener("resize", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); req(); });
  let tick = false;
  const frame = () => {
    tick = false; const vh = innerHeight;
    if (pw) pw.style.setProperty("--py", (clamp(scrollY / (vh * 1.2)) * 70).toFixed(1) + "px");
    if (band) {
      const r = band.getBoundingClientRect(), p = clamp((vh - r.top) / (vh + r.height));
      rows.forEach((m) => { const w = m._w || 0; m.style.setProperty("--mx", (+m.dataset.mq < 0 ? -w * p * .75 : -w + w * p * .75).toFixed(1) + "px"); });
    }
    hls.forEach((u) => { const t = u.getBoundingClientRect().top; u.style.setProperty("--u", clamp((vh * .82 - t) / (vh * .2)).toFixed(3)); });
  };
  const req = () => { if (!tick) { tick = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req); frame();
})();
