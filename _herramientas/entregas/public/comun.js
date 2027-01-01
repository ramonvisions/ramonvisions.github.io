// Piezas que comparten todas las páginas: el ojo del logo, las curvas de nivel y los formatos.
export const $ = (s, r = document) => r.querySelector(s);
export const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

export const peso = (b) => b >= 1e9 ? (b / 1e9).toFixed(1).replace(".", ",") + " GB" : b >= 1e6 ? Math.round(b / 1e6) + " MB" : Math.max(1, Math.round(b / 1e3)) + " KB";
export const plural = (n, uno, varios) => `${n.toLocaleString("es-ES")} ${n === 1 ? uno : varios}`;
export function caduca(ms) {
  const q = ms - Date.now(), d = new Date(ms);
  if (q <= 0) return "Caducado";
  const hora = d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  const medianoche = new Date(); medianoche.setHours(24, 0, 0, 0);
  if (ms < +medianoche) return `Caduca hoy a las ${hora}`;
  if (ms < +medianoche + 86400e3) return `Caduca mañana a las ${hora}`;
  return `Caduca el ${d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }).replace(",", "")}`;
}

let reloj;
export function avisar(t) {
  const a = $("#aviso");
  a.textContent = t; a.classList.add("on");
  clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove("on"), 2600);
}
export async function copiar(t) {
  try { await navigator.clipboard.writeText(t); } catch {
    const i = Object.assign(document.createElement("textarea"), { value: t }); i.style.position = "fixed";
    document.body.append(i); i.select(); document.execCommand("copy"); i.remove();
  }
  avisar("Enlace copiado");
}

/* El ojo del logo marca el tiempo que queda: abierto al crear el enlace, cerrado al caducar. */
const W = 63.46, H = 35.6;
let num = 0;
function pinta(svg, a) {
  const arco = (h) => { const R = (W * W + h * h) / (2 * h); return `A${R} ${R} 0 0 1`; };
  const abierto = a > 0.03, p = abierto ? `M${-W} 0${arco(H * a)} ${W} 0${arco(H * a)} ${-W} 0Z` : `M${-W} -14A92 92 0 0 0 ${W} -14`;
  svg.querySelectorAll(".parpado").forEach((e) => e.setAttribute("d", p));
  svg.querySelector(".iris").style.display = abierto ? "" : "none";
  svg.querySelector(".pestanas").style.display = abierto ? "none" : "";
}
export function ojo(el, a, animar = true) {
  const id = "ojo" + ++num;
  el.innerHTML = `<svg viewBox="-80 -66 160 132" aria-hidden="true"><clipPath id="${id}"><path class="parpado"/></clipPath><g fill="none" stroke="currentColor" stroke-width="11.86" stroke-linejoin="round" stroke-linecap="round" transform="rotate(-20.63)"><g clip-path="url(#${id})"><circle class="iris" r="36.17"/></g><path class="parpado"/><path class="pestanas" d="M0 10V34M-36 3L-46 24M36 3L46 24"/></g></svg>`;
  const svg = el.firstChild;
  if (quieto || !animar) return pinta(svg, a);
  const desde = a > 0.03 ? 0.04 : 1, t0 = performance.now(), dura = 900;
  const paso = (t) => {
    const k = Math.min(Math.max((t - t0 - 250) / dura, 0), 1), e = 1 - (1 - k) ** 4;
    pinta(svg, desde + (a - desde) * e);
    if (k < 1) requestAnimationFrame(paso);
  };
  pinta(svg, desde); requestAnimationFrame(paso);
}
export const apertura = (creada, fin) => fin <= Date.now() ? 0 : 0.2 + 0.8 * Math.min((fin - Date.now()) / Math.max(fin - creada, 1), 1);

/* Curvas de nivel: el terreno sale del código de la entrega, así que cada una tiene el suyo. */
export function topo(cv) {
  const caja = cv.getBoundingClientRect(), w = caja.width, h = caja.height;
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = w * dpr; cv.height = h * dpr;
  const c = cv.getContext("2d"); c.scale(dpr, dpr);
  let s = 2166136261;
  for (const l of cv.dataset.semilla || String(Math.random())) s = Math.imul(s ^ l.charCodeAt(0), 16777619);
  const azar = (x, y) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ s; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const suave = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const ruido = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = suave(x - i), v = suave(y - j);
    return (azar(i, j) * (1 - u) + azar(i + 1, j) * u) * (1 - v) + (azar(i, j + 1) * (1 - u) + azar(i + 1, j + 1) * u) * v;
  };
  const P = 7, nx = Math.ceil(w / P) + 1, ny = Math.ceil(h / P) + 1, esc = 1 / 300;
  const z = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * P * esc, y = j * P * esc * 1.25;
    z[j * nx + i] = ruido(x, y) * 0.78 + ruido(x * 2.3 + 9, y * 2.3 + 4) * 0.22;
  }
  const NIV = 20;
  for (let n = 1; n < NIV; n++) {
    const q = n / NIV, gorda = n % 4 === 0;
    c.beginPath();
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = z[j * nx + i], b = z[j * nx + i + 1], d = z[(j + 1) * nx + i + 1], e = z[(j + 1) * nx + i];
      const k = (a > q) | ((b > q) << 1) | ((d > q) << 2) | ((e > q) << 3);
      if (k === 0 || k === 15) continue;
      const x = i * P, y = j * P, f = (m, o) => (q - m) / (o - m) * P;
      const N = () => [x + f(a, b), y], E = () => [x + P, y + f(b, d)], S = () => [x + f(e, d), y + P], O = () => [x, y + f(a, e)];
      const r = (p1, p2) => { c.moveTo(...p1); c.lineTo(...p2); };
      if (k === 1 || k === 14) r(O(), N()); else if (k === 2 || k === 13) r(N(), E()); else if (k === 3 || k === 12) r(O(), E());
      else if (k === 4 || k === 11) r(E(), S()); else if (k === 6 || k === 9) r(N(), S()); else if (k === 7 || k === 8) r(O(), S());
      else if (k === 5) { r(O(), N()); r(E(), S()); } else { r(N(), E()); r(O(), S()); }
    }
    c.lineWidth = gorda ? 1.7 : 0.8; c.strokeStyle = gorda ? "rgba(255,255,255,.3)" : "rgba(255,255,255,.17)"; c.lineCap = "round"; c.stroke();
  }
}
const lienzos = [...document.querySelectorAll(".topo")];
lienzos.forEach((cv) => { let a = 0; new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w !== a) { a = w; topo(cv); } }).observe(cv); });
document.querySelectorAll(".ojo[data-abre]").forEach((e) => ojo(e, +e.dataset.abre));
