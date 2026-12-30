/* fichas de Trabajos y de las categorías: la que se señala se inclina y brilla bajo el ratón, y el fondo de la página toma su color */
(() => {
  const wk = document.querySelector(".wk, .ca:not(.ca--t)"); if (!wk) return;
  const fichas = [...wk.querySelectorAll(".tr__p, .ca__m")], capas = [...wk.querySelectorAll(".es-am i")];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches, raton = matchMedia("(hover:hover) and (pointer:fine)").matches;
  /* fondo ya desenfocado de esa foto (img/amb/, lo crea ambientes.py) */
  let k = 0, u = "";
  const fondo = (f) => {
    const n = f ? (f.querySelector(".a").getAttribute("srcset").match(/\S+-400\.webp/) || [""])[0].replace("/img/w/", "/img/amb/").replace("-400.webp", ".webp") : "";
    if (n === u) return; u = n; capas[k].classList.remove("on"); if (!n) return;
    k ^= 1; capas[k].style.backgroundImage = `url("${n}")`; capas[k].classList.add("on");
  };
  let t = 0; const luego = (f) => { clearTimeout(t); t = setTimeout(() => fondo(f), f ? 60 : 260); };
  fichas.forEach((f) => { f.addEventListener("focusin", () => luego(f)); f.addEventListener("focusout", () => luego(null)); });
  if (raton) fichas.forEach((f) => {
    f.addEventListener("pointerenter", () => luego(f));
    f.addEventListener("pointermove", (e) => {
      const r = f.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      f.classList.add("luz"); f.style.setProperty("--gx", x * 100 + "%"); f.style.setProperty("--gy", y * 100 + "%");
      if (!quieto) { const g = Math.min(8, 3400 / r.width); f.style.transform = `perspective(1100px) rotateX(${((.5 - y) * g).toFixed(2)}deg) rotateY(${((x - .5) * g).toFixed(2)}deg) scale(1.012)`; }
    });
    f.addEventListener("pointerleave", () => { f.classList.remove("luz"); f.style.transform = ""; luego(null); });
  });
  /* las que no se ven al abrir aparecen al bajar (se mide la posición: recortadas del todo, un IntersectionObserver no las ve) */
  if (quieto || scrollY > 40) return;
  let faltan = fichas.filter((f) => f.getBoundingClientRect().top > innerHeight), raf = 0; faltan.forEach((f) => f.classList.add("ini"));
  const mira = () => { raf = 0; faltan = faltan.filter((f) => { if (f.getBoundingClientRect().top > innerHeight * .92) return true; f.classList.remove("ini"); return false; }); if (!faltan.length) { removeEventListener("scroll", pide); removeEventListener("resize", pide); } };
  const pide = () => { if (!raf) raf = requestAnimationFrame(mira); };
  addEventListener("scroll", pide, { passive: true }); addEventListener("resize", pide);
})();
