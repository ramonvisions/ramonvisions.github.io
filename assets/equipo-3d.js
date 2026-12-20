/* Visores 3D de "Mi equipo" (Google model-viewer, autoalojado).
   - Cada tarjeta con data-model="/models/….glb" muestra el modelo; si el archivo no existe o falla, se queda la foto.
   - Solo se carga cuando la tarjeta está cerca de la pantalla y de uno en uno.
   - Rueda del ratón: hace zoom solo después de pulsar sobre el modelo, para no bloquear el scroll de la página.
   - Táctil: un dedo en vertical sigue haciendo scroll; en horizontal gira; dos dedos hacen zoom. */
(() => {
  const boxes = [...document.querySelectorAll(".eqc__p[data-model]")];
  if (!boxes.length) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lib; const loadLib = () => lib || (lib = import("/assets/vendor/model-viewer.min.js"));
  let chain = Promise.resolve();

  async function start(box) {
    const src = box.dataset.model;
    let ok = false;
    try { ok = (await fetch(src, { method: "HEAD" })).ok; } catch (e) {}
    if (!ok) return;
    await loadLib();
    const mv = document.createElement("model-viewer");
    const img = box.querySelector("img");
    const attrs = {
      src, alt: (img && img.alt) || "Modelo 3D", "camera-controls": "", "disable-pan": "", "disable-tap": "",
      "interaction-prompt": "none", "touch-action": "pan-y", "environment-image": "neutral", exposure: "1.1",
      "shadow-intensity": "0", "interpolation-decay": "70", "min-camera-orbit": "auto auto 45%", "max-camera-orbit": "auto auto 130%",
      "camera-orbit": box.dataset.orbit || "28deg 76deg auto", reveal: "auto", loading: "eager",
    };
    if (!reduce) { attrs["auto-rotate"] = ""; attrs["auto-rotate-delay"] = "0"; attrs["rotation-per-second"] = "12deg"; }
    Object.entries(attrs).forEach(([k, v]) => mv.setAttribute(k, v));
    mv.disableZoom = true;
    box.append(mv);
    await new Promise((res) => { mv.addEventListener("load", res, { once: true }); mv.addEventListener("error", res, { once: true }); });
    if (!mv.loaded) { mv.remove(); return; }
    box.classList.add("is3d");
    mv.addEventListener("camera-change", (e) => { if (e.detail && e.detail.source === "user-interaction") mv.removeAttribute("auto-rotate"); });
    mv.addEventListener("pointerdown", () => { mv.disableZoom = false; });
    mv.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") mv.disableZoom = true; });
  }

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    chain = chain.then(() => start(e.target)).catch(() => {});
  }), { rootMargin: "300px 0px" });
  boxes.forEach((b) => io.observe(b));
})();
