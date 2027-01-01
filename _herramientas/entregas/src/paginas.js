const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const dato = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
const LOGO = `<img src="/marca/logo.webp" width="720" height="221" alt="ramonvisions">`;
const IG = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/></svg>`;
const BAJA = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/></svg>`;

const hoja = ({ titulo, clase, cuerpo, js = "", og = "" }) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#08090b"><meta name="color-scheme" content="dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/space-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/estilo.css">${og}</head>
<body class="${clase}">${cuerpo}${js ? `<script type="module" src="${js}"></script>` : ""}</body></html>`;

export const paginaFalta = () => hoja({
  titulo: "Falta la contraseña", clase: "solo", js: "/comun.js",
  cuerpo: `<canvas class="topo" data-semilla="falta"></canvas><main class="caja"><div class="logo">${LOGO}</div><h1>Falta la contraseña</h1><p>En Cloudflare, abre este Worker, entra en Settings, Variables and Secrets, y añade un secreto llamado <b>ADMIN_PASSWORD</b> con la contraseña que quieras usar.</p></main>`,
});

export const paginaAcceso = (error = "") => hoja({
  titulo: "Entregas de ramonvisions", clase: "solo", js: "/comun.js",
  cuerpo: `<canvas class="topo" data-semilla="acceso"></canvas><main class="caja"><div class="logo">${LOGO}</div>
<form id="acceso" method="post" action="/api/entrar"><input type="text" name="usuario" value="ramonvisions" autocomplete="username" hidden>
<label for="clave">Contraseña</label><div class="junto"><input id="clave" name="clave" type="password" autocomplete="current-password" required autofocus><button class="b b--li">Entrar</button></div>
${error ? `<p class="error" role="alert">${esc(error)}</p>` : ""}</form></main>`,
});

export const paginaPanel = () => hoja({
  titulo: "Entregas de ramonvisions", clase: "panel", js: "/panel.js",
  cuerpo: `<header class="barra"><div class="logo">${LOGO}</div><button class="b b--q" id="salir">Salir</button></header>
<main>
<section id="nueva" data-paso="vacio" aria-label="Nueva entrega">
  <label class="suelta"><canvas class="topo"></canvas><input type="file" id="archivos" multiple accept="image/*,video/*">
    <span class="suelta__t"><span class="con-raton">Suelta aquí las fotos</span><span class="con-dedo">Sube tus fotos</span></span>
    <span class="b b--li">Elegir fotos</span></label>
  <form id="datos">
    <div class="tira"><div class="tira__c"><p id="resumen"></p><div><label class="b b--q">Añadir más<input type="file" id="mas" multiple accept="image/*,video/*"></label><button type="button" class="b b--q" id="vaciar">Quitar todas</button></div></div><ul id="minis"></ul></div>
    <div class="campos">
      <label for="titulo">Nombre de la entrega</label><input id="titulo" maxlength="90" placeholder="Tuilla – Tineo" required autocomplete="off">
      <label for="mensaje">Mensaje <span>(opcional)</span></label><textarea id="mensaje" maxlength="600" rows="3" placeholder="Aquí tenéis las fotos del partido."></textarea>
      <fieldset><legend>El enlace caduca en</legend><div class="dias">${[3, 7, 14, 30].map((d) => `<label><input type="radio" name="dias" value="${d}"${d === 7 ? " checked" : ""}><span>${d} días</span></label>`).join("")}</div></fieldset>
      <p class="error" role="alert" hidden></p>
      <button class="b b--li b--g" id="crear">Crear enlace</button>
    </div>
  </form>
  <div class="subida" aria-live="polite"><div class="subida__n"><b id="pct">0</b><span>%</span></div><div class="hilo"><i id="hilo"></i></div><p id="estado"></p><p class="nota">No cierres esta página hasta que termine.</p><button class="b b--q" id="cancelar">Cancelar</button></div>
  <div class="hecho"><h2>Enlace listo</h2><div class="enlace"><a id="url" target="_blank"></a></div><div class="fila"><button class="b b--o" id="copiar">Copiar enlace</button><a class="b b--b" id="wa" target="_blank" rel="noopener">Enviar por WhatsApp</a><button class="b b--b" id="compartir" hidden>Compartir</button></div><p id="hasta"></p><button class="b b--b" id="otra">Nueva entrega</button></div>
</section>
<section id="lista" aria-labelledby="lt" hidden><div class="lista__c"><h2 id="lt">Entregas activas</h2><p id="espacio"></p></div><ul id="entregas"></ul></section>
</main><div id="aviso" role="status"></div>`,
});

export const paginaCaducada = () => hoja({
  titulo: "Este enlace ha caducado", clase: "solo", js: "/comun.js",
  cuerpo: `<canvas class="topo" data-semilla="caducada"></canvas><main class="caja caja--ojo"><a class="logo" href="https://ramonvisions.github.io/">${LOGO}</a><div class="ojo ojo--g" data-abre="0"></div><h1>Este enlace ha caducado</h1><p>Las fotos ya no están aquí. Si las necesitas, escríbeme y te las envío otra vez.</p><a class="b b--li" href="https://ig.me/m/ramonvisions">${IG}Escribir a ramonvisions</a></main>`,
});

const peso = (b) => b >= 1e9 ? (b / 1e9).toFixed(1).replace(".", ",") + " GB" : b >= 1e6 ? Math.round(b / 1e6) + " MB" : Math.max(1, Math.round(b / 1e3)) + " KB";
export const cuantas = (fotos) => {
  const v = fotos.filter((f) => f.t.startsWith("video/")).length, i = fotos.filter((f) => f.t.startsWith("image/")).length, o = fotos.length - v - i;
  const partes = [i && `${i} ${i === 1 ? "foto" : "fotos"}`, v && `${v} ${v === 1 ? "vídeo" : "vídeos"}`, o && `${o} ${o === 1 ? "archivo" : "archivos"}`].filter(Boolean);
  return new Intl.ListFormat("es").format(partes);
};

export function paginaEntrega(f, origen) {
  const n = cuantas(f.fotos), dia = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", timeZone: "Europe/Madrid" }).format(f.caduca);
  const desc = `${n} de ramonvisions. Descarga disponible hasta el ${dia}.`;
  return hoja({
    titulo: f.titulo, clase: "entrega", js: "/entrega.js",
    og: `<meta name="description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:site_name" content="ramonvisions"><meta property="og:title" content="${esc(f.titulo)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${origen}/marca/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`,
    cuerpo: `<header class="cab"><canvas class="topo" data-semilla="${f.id}"></canvas>
<div class="barra"><a class="logo" href="https://ramonvisions.github.io/" target="_blank" rel="noopener">${LOGO}</a><div class="plazo"><span class="ojo" aria-hidden="true"></span><span id="plazo"></span></div></div>
<div class="cab__t"><h1>${esc(f.titulo)}</h1>${f.mensaje ? `<p class="mensaje">${esc(f.mensaje).replace(/\n/g, "<br>")}</p>` : ""}
<div class="cab__b"><a class="b b--li b--g" id="zip" href="/e/${f.id}/zip" download>${BAJA}Descargar todo</a><p>${n}, ${peso(f.peso)} en un ZIP.<br><span>También puedes abrir una foto y bajarla suelta.</span></p></div>
<p class="dentro" id="dentro" hidden></p></div></header>
<main><div class="rejilla" id="rejilla"></div></main>
<footer class="pie"><div class="logo">${LOGO}</div><p>Si publicas alguna foto, etiqueta a <a href="https://www.instagram.com/ramonvisions/" target="_blank" rel="noopener">@ramonvisions</a>.</p><nav><a href="https://ramonvisions.github.io/" target="_blank" rel="noopener">Ver mi trabajo</a><a href="https://ramonvisions.github.io/privacidad" target="_blank" rel="noopener">Privacidad</a></nav></footer>
<div class="fija" id="fija" inert><a class="b b--li" href="/e/${f.id}/zip" download>${BAJA}Descargar todo</a></div>
<dialog id="visor" aria-label="Foto ampliada"><div class="visor__c" id="pista" tabindex="-1"></div><div class="visor__a"><span id="cual"></span><button class="b b--o" id="guardar">${BAJA}<span>Guardar foto</span></button><button class="b b--o b--i" id="cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><button class="visor__f visor__f--a" id="ant" aria-label="Anterior"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><button class="visor__f visor__f--s" id="sig" aria-label="Siguiente"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button></dialog>
<div id="aviso" role="status"></div>
<script type="application/json" id="d">${dato({ id: f.id, creada: f.creada, caduca: f.caduca, fotos: f.fotos.map(({ n, s, w, h, t, m }) => ({ n, s, w, h, t, m })) })}</script>`,
  });
}
