/* Panel ramonvisions — proceso principal: copia local de la web (Git), motor (Python, _herramientas/panel.py), vista previa y publicación. */
const { app, BrowserWindow, dialog, ipcMain, net, shell, Menu } = require("electron");
const { spawn } = require("child_process"), fs = require("fs"), path = require("path"), http = require("http"), readline = require("readline");

const WIN = process.platform === "win32", REC = process.env.PANEL_RECURSOS || process.resourcesPath;
const REMOTO = process.env.PANEL_REMOTO || "https://github.com/ramonvisions/ramonvisions.github.io.git", PUBLICA = process.env.PANEL_PUBLICA || "https://ramonvisions.github.io";
if (process.env.PANEL_DATOS) app.setPath("userData", process.env.PANEL_DATOS); else if (WIN) app.setPath("userData", path.join(process.env.LOCALAPPDATA || app.getPath("appData"), "Panel ramonvisions"));
const DATOS = app.getPath("userData"), RAIZ = path.join(DATOS, "web");
const GIT = WIN ? path.join(REC, "git", "cmd", "git.exe") : "git", PY = WIN ? path.join(REC, "python", "python.exe") : "python3";
const YO = ["-c", "user.name=ramonvisions", "-c", "user.email=ramonvisions@gmail.com", "-c", "core.quotepath=off", "-c", "core.autocrlf=false", "-c", "core.longpaths=true", "-c", "gc.auto=0", "-c", "core.bigFileThreshold=300k", "-c", "pack.windowMemory=200m"];
const LLAVE = WIN ? ["-c", "credential.helper=", "-c", "credential.helper=manager", "-c", "credential.https://github.com.provider=github", "-c", "credential.gitHubAuthModes=browser"] : [];

let win = null, puerto = 0, motor = null, cola = Promise.resolve(), pasos = [], sinRed = false, version = "";
const di = (canal, d) => { if (win && !win.isDestroyed()) win.webContents.send(canal, d); };
const apunta = (...a) => { try { fs.mkdirSync(DATOS, { recursive: true }); const f = path.join(DATOS, "registro.txt"); if (fs.existsSync(f) && fs.statSync(f).size > 1e6) fs.renameSync(f, f + ".1"); fs.appendFileSync(f, new Date().toISOString() + " " + a.join(" ") + "\n"); } catch {} };
class Aviso extends Error {}

/* ---------- Git ---------- */
function git(args, { avance, cwd = RAIZ, entrada, pide } = {}) {
  return new Promise((si, no) => {
    const p = spawn(GIT, [...YO, ...LLAVE, ...args], { cwd, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: pide ? "true" : "false", LC_ALL: "C" } });
    let o = "", e = ""; p.stdout.setEncoding("utf8"); p.stderr.setEncoding("utf8");
    p.stdout.on("data", (d) => { o += d; }); p.stderr.on("data", (d) => { e += d; const m = [...d.matchAll(/(Receiving objects|Updating files|Writing objects|Compressing objects):\s+(\d+)%/g)].pop(); if (m && avance) avance(m[1], +m[2]); });
    p.on("error", (x) => no(x)); if (entrada) { p.stdin.write(entrada); } p.stdin.end();
    p.on("close", (c) => { if (c) { apunta("git", args.join(" "), "→", c, e.slice(-800)); const x = new Error(e.trim().split("\n").pop() || "git " + c); x.git = e; no(x); } else si(o.replace(/\n$/, "")); });
  });
}
const limpia = async () => !(await git(["status", "--porcelain"]));
const traduce = (e) => {
  const t = e.git || "";
  if (/Could not resolve host|unable to access|Failed to connect|Connection (?:timed out|reset)|Recv failure|SSL/i.test(t) && !/403|401/.test(t)) return new Aviso("No hay conexión con GitHub. Tus cambios siguen guardados aquí; publícalos cuando vuelva.");
  if (/OAuth App access restrictions/i.test(t)) return Object.assign(new Aviso("La organización «ramonvisions» tiene que dar permiso a «Git Credential Manager». Pulsa «Dar permiso», apruébalo en GitHub y vuelve a publicar."), { enlace: "https://github.com/organizations/ramonvisions/settings/oauth_application_policy" });
  if (/403|Permission to .* denied|Write access to repository not granted/i.test(t)) return Object.assign(new Aviso("GitHub no deja publicar con esta cuenta. Entra con la cuenta que administra «ramonvisions»."), { otra: true });
  if (/Authentication failed|could not read Username|terminal prompts disabled|401|User cancelled|cancel/i.test(t)) return Object.assign(new Aviso("No has entrado en GitHub. Pulsa Publicar otra vez y entra con tu cuenta en la ventana que se abre."), { otra: true });
  return e;
};

/* Baja lo último publicado. Si hay cambios sin publicar, los vuelve a poner encima. */
async function sincroniza() {
  try { await git(["fetch", "--no-tags", "origin", "main"]); sinRed = false; } catch (e) { sinRed = true; return { sinRed: true }; }
  const [a, b] = [await git(["rev-parse", "HEAD"]), await git(["rev-parse", "origin/main"])];
  if (a === b) return {};
  pasos = [];
  if (await limpia()) { await git(["reset", "--hard", "origin/main"]); return { nuevo: true }; }
  await git(["add", "-A"]); await git(["checkout", "HEAD", "--", "sitemap.xml", "_herramientas/sitemap.json"]);
  if (await limpia()) { await git(["reset", "--hard", "origin/main"]); return { nuevo: true }; }
  await git(["stash", "push", "-m", "borrador " + new Date().toISOString()]); await git(["reset", "--hard", "origin/main"]);
  try { await git(["stash", "pop"]); await git(["reset"]); return { nuevo: true }; }
  catch (e) { await git(["reset", "--hard", "origin/main"]); await git(["clean", "-fd"]); return { nuevo: true, choque: true }; }
}

/* ---------- motor ---------- */
function arrancaMotor() {
  if (motor) { motor.fin = true; motor.p.stdin.end(); }
  const p = spawn(PY, ["-X", "utf8", path.join("_herramientas", "panel.py"), "servir"], { cwd: RAIZ, windowsHide: true, env: { ...process.env, PANEL_GIT: GIT, PYTHONDONTWRITEBYTECODE: "1", PYTHONUTF8: "1" } });
  const m = { p, espera: new Map(), n: 0, fin: false }; motor = m; let err = "";
  p.stderr.setEncoding("utf8"); p.stderr.on("data", (d) => { err = (err + d).slice(-2000); apunta("motor:", d.trim()); });
  m.listo = new Promise((si, no) => { m.espera.set(0, { si, no }); });
  readline.createInterface({ input: p.stdout }).on("line", (l) => { let r; try { r = JSON.parse(l); } catch { return; } const q = m.espera.get(r.id); if (!q) return; if (r.progreso) return q.av?.(r.progreso); m.espera.delete(r.id); r.ok ? q.si(r.datos) : q.no(new Aviso(r.error)); });
  const cae = () => { if (!m.fin) for (const q of m.espera.values()) q.no(new Aviso("El motor de la app se ha parado. " + err.trim().split("\n").pop())); m.espera.clear(); if (motor === m) motor = null; };
  p.on("error", (e) => { err = String(e); cae(); }); p.on("close", cae); p.stdin.on("error", () => {});
  return m.listo;
}
async function orden(o, datos, av) {
  if (!motor) await arrancaMotor(); await motor.listo;
  return new Promise((si, no) => { const id = ++motor.n; motor.espera.set(id, { si, no, av }); motor.p.stdin.write(JSON.stringify({ id, orden: o, datos: datos || {} }) + "\n"); });
}
/* foto del estado de los archivos, para Deshacer */
const arbol = async () => { await git(["add", "-A"]); return git(["write-tree"]); };
async function todo() { const v = await orden("construye"), [e, c] = [await orden("estado"), await orden("cambios")]; return { estado: e, cambios: c.lista, vacios: v.vacios, puerto, sinRed, deshacer: pasos.length > 1, version }; }
const turno = (f) => { const r = cola.then(f); cola = r.catch(() => {}); return r; };

/* ---------- servidor de la vista previa (solo en este ordenador) ---------- */
const TIPO = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", json: "application/json", xml: "application/xml", txt: "text/plain; charset=utf-8", webp: "image/webp", avif: "image/avif", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", svg: "image/svg+xml", ico: "image/x-icon", woff2: "font/woff2", pdf: "application/pdf", glb: "model/gltf-binary", mp4: "video/mp4", mp3: "audio/mpeg" };
const servidor = http.createServer(async (q, r) => {
  try {
    if (q.headers.host !== `127.0.0.1:${puerto}` || !/^(GET|HEAD)$/.test(q.method)) { r.writeHead(403); return r.end(); }
    const u = new URL(q.url, "http://x"), ruta = decodeURIComponent(u.pathname);
    if (ruta.startsWith("/__og/")) { const h = await orden("og_html", { pagina: ruta.slice(6) }); r.writeHead(200, { "content-type": TIPO.html }); return r.end(h.html); }
    let f = path.join(RAIZ, path.normalize(ruta)); if (!f.startsWith(RAIZ + path.sep) && f !== RAIZ && f !== RAIZ + path.sep || /[\\/]\.git([\\/]|$)/.test(f)) { r.writeHead(403); return r.end(); }
    let s = fs.statSync(f, { throwIfNoEntry: false }), c = 200;
    if (s?.isDirectory()) { if (!ruta.endsWith("/")) { r.writeHead(301, { location: ruta + "/" + u.search }); return r.end(); } f = path.join(f, "index.html"); s = fs.statSync(f, { throwIfNoEntry: false }); }
    if (!s) { f = path.join(RAIZ, "404.html"); c = 404; }
    /* sin Google Analytics: mirar la vista previa no cuenta como visita */
    r.writeHead(c, { "content-type": TIPO[path.extname(f).slice(1).toLowerCase()] || "application/octet-stream", "cache-control": /\/img\//.test(ruta) ? "max-age=3600" : "no-store", "content-security-policy": "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; connect-src 'self' blob: data:; form-action 'none'" });
    if (q.method === "HEAD") return r.end(); fs.createReadStream(f).on("error", () => r.destroy()).pipe(r);
  } catch (e) { try { r.writeHead(500); r.end(); } catch {} }
});

/* ---------- arranque ---------- */
async function arranca() {
  if (!puerto) { await new Promise((si) => servidor.listen(0, "127.0.0.1", si)); puerto = servidor.address().port; }
  if (!fs.existsSync(path.join(RAIZ, ".git"))) {
    const t = RAIZ + "-bajando"; fs.rmSync(t, { recursive: true, force: true }); fs.mkdirSync(DATOS, { recursive: true });
    try { await git(["clone", "--progress", "--filter=blob:none", "--no-tags", "--single-branch", "--branch", "main", REMOTO, t], { cwd: DATOS, avance: (q, n) => di("avance", { que: q === "Updating files" ? "Preparando" : "Descargando tu web", n }) }); }
    catch (e) { const x = traduce(e); throw x instanceof Aviso ? new Aviso("No hay conexión con GitHub. La primera vez hace falta Internet para descargar la web.") : x; }
    await git(["config", "core.autocrlf", "false"], { cwd: t }); fs.renameSync(t, RAIZ);
  }
  fs.rmSync(path.join(RAIZ, ".git", "index.lock"), { force: true });
  const s = await sincroniza(); await arrancaMotor(); const r = await todo(); pasos = [await arbol()]; return { ...r, choque: s.choque };
}

const CAMBIAN = new Set(["nuevo_album", "anade_fotos", "ordena", "pon_alt", "pon_portada", "edita_album", "quita_album", "equipo", "partido"]);
async function hace(o, d) {
  if (!CAMBIAN.has(o)) return { datos: await orden(o, d) };
  if (!pasos.length) pasos = [await arbol()];
  let datos; try { datos = await orden(o, d, (p) => di("avance", { que: "Preparando fotos", n: Math.round(100 * p[0] / p[1]), de: p })); }
  catch (e) { await git(["read-tree", "--reset", "-u", pasos.at(-1)]).catch(() => {}); await git(["clean", "-fd"]).catch(() => {}); throw e; }   // a medias no se queda nada
  const r = await todo(); const a = await arbol(); if (a !== pasos.at(-1)) pasos.push(a); if (pasos.length > 40) pasos.shift(); return { datos, ...r, deshacer: pasos.length > 1 };
}
async function deshace() {
  if (pasos.length < 2) return todo(); pasos.pop(); await git(["add", "-A"]); await git(["read-tree", "--reset", "-u", pasos.at(-1)]); const r = await todo(); return { ...r, deshacer: pasos.length > 1 };
}
async function descarta() { await git(["reset", "--hard", "HEAD"]); await git(["clean", "-fd"]); await arrancaMotor(); const r = await todo(); pasos = [await arbol()]; return { ...r, deshacer: false }; }

/* imágenes para compartir en WhatsApp o Instagram: las dibuja la propia app */
async function imagenesOg() {
  const { paginas, js } = await orden("og_lista"); if (!paginas.length) return 0;
  const v = new BrowserWindow({ show: false, width: 1200, height: 630, useContentSize: true, webPreferences: { offscreen: true, sandbox: true, contextIsolation: true } }); v.webContents.setFrameRate(10);
  try {
    for (const p of paginas) {
      await v.loadURL(`http://127.0.0.1:${puerto}/__og/${p}`); await v.webContents.executeJavaScript(`(${js.trim().replace(/;$/, "")})()`); await new Promise((r) => setTimeout(r, 350));
      const i = (await v.webContents.capturePage({ x: 0, y: 0, width: 1200, height: 630 })).resize({ width: 1200, height: 630, quality: "best" }); if (i.isEmpty()) throw new Error("captura vacía");
      fs.mkdirSync(path.join(RAIZ, "assets", "og"), { recursive: true }); fs.writeFileSync(path.join(RAIZ, "assets", "og", p + ".jpg"), i.toJPEG(84));
    }
  } finally { v.destroy(); }
  return paginas.length;
}
const sube = async () => { const f = () => git(["push", "--progress", "origin", "HEAD:main"], { pide: true, avance: (q, n) => q === "Writing objects" && di("paso", { k: "sube", n }) }); await f(); };
async function publica() {
  di("paso", { k: "comprueba" }); const s = await sincroniza(); if (s.sinRed) throw new Aviso("No hay conexión con GitHub. Tus cambios siguen guardados aquí; publícalos cuando vuelva.");
  if (s.nuevo) await arrancaMotor(); if (s.choque) { const r = await todo(); pasos = [await arbol()]; return { ...r, choque: true }; }
  const v = await orden("construye"); if (v.vacios.length) throw new Aviso("Hay un álbum sin fotos. Añádelas o quítalo antes de publicar.");
  di("paso", { k: "prepara" }); try { if (await imagenesOg()) await orden("construye"); } catch (e) { apunta("og", e?.stack || e?.message || JSON.stringify(e)); }
  const c = await orden("cambios"); if (await limpia()) return { ...(await todo()), nada: true };
  const paginas = c.lista.map((x) => x.p).filter((p) => p.endsWith("index.html")); await git(["add", "-A"]);
  const m = c.lista.map((x) => x.t); await git(["commit", "-q", "-F", "-"], { entrada: (m.length === 1 ? m[0] : `${m[0]} y ${m.length - 1} cambio${m.length > 2 ? "s" : ""} más`) + (m.length > 1 ? "\n\n" + m.map((x) => "- " + x).join("\n") : "") + "\n\nPublicado con el Panel\n" });
  di("paso", { k: "sube", n: 0 });
  try { await sube(); } catch (e) { await git(["reset", "--soft", "HEAD~1"]); if (/\(fetch first\)|\(non-fast-forward\)|cannot lock ref/.test(e.git || "")) throw new Aviso("Alguien ha publicado a la vez. Pulsa Publicar otra vez."); throw traduce(e); }
  const r = await todo(); pasos = [await arbol()]; return { ...r, deshacer: false, publicado: { mira: paginas[0] || "works/index.html" } };
}
/* GitHub tarda un par de minutos: se mira la web de verdad hasta que la página coincide con la de aquí */
async function espera(mira) {
  const aqui = () => { const f = path.join(RAIZ, mira); return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null; }, fin = Date.now() + 8 * 60e3, u = PUBLICA + "/" + mira.replace(/index\.html$/, "");
  while (Date.now() < fin) { try { const r = await net.fetch(u + "?p=" + Date.now(), { cache: "no-store" }); if (r.ok && (await r.text()) === aqui()) return { url: u }; } catch {} await new Promise((r) => setTimeout(r, 6000)); }
  return { url: u, tarda: true };
}
async function revierte() {
  if (!(await limpia())) throw new Aviso("Primero publica o descarta los cambios que tienes a medias.");
  const s = await sincroniza(); if (s.sinRed) throw new Aviso("No hay conexión con GitHub."); const h = await git(["log", "-1", "--format=%s"]);
  di("paso", { k: "prepara" }); try { await git(["revert", "--no-commit", "HEAD"], { pide: false }); } catch (e) { await git(["reset", "--hard", "HEAD"]); throw new Aviso("Esta publicación no se puede deshacer desde aquí. Pídeselo a Claude."); }
  await arrancaMotor(); await orden("construye"); await git(["add", "-A"]); await git(["commit", "-q", "-m", "Deshecho: " + h.replace(/^Deshecho: /, "")]); const mira = (await git(["show", "--name-only", "--format=", "HEAD"])).split("\n").find((x) => x.endsWith("index.html")) || "works/index.html";
  di("paso", { k: "sube", n: 0 }); try { await sube(); } catch (e) { await git(["reset", "--hard", "HEAD~1"]); throw traduce(e); }
  const r = await todo(); pasos = [await arbol()]; return { ...r, deshacer: false, publicado: { mira } };
}
const historial = async () => (await git(["log", "-12", "--format=%cI%x09%s"])).split("\n").map((l) => { const [f, ...t] = l.split("\t"); return { fecha: f, texto: t.join(" ") }; });
async function otraCuenta() { if (WIN) await git(["credential", "reject"], { entrada: "protocol=https\nhost=github.com\n\n" }).catch(() => {}); return {}; }

const IPC = {
  arranca, hace: (o, d) => hace(o, d), deshace, descarta, publica, revierte, historial, otraCuenta,
  refresca: async () => { const s = await sincroniza(); if (s.nuevo) { await arrancaMotor(); } const r = await todo(); if (s.nuevo) pasos = [await arbol()]; return { ...r, choque: s.choque }; },
};
for (const [k, f] of Object.entries(IPC)) ipcMain.handle(k, (_e, ...a) => turno(async () => { try { return { ok: true, ...(await wrap(f(...a))) }; } catch (e) { apunta(k, e.stack || e); return { ok: false, error: e instanceof Aviso ? e.message : "Algo ha fallado: " + e.message, enlace: e.enlace, otra: e.otra }; } }));
const wrap = async (p) => { const r = await p; return Array.isArray(r) ? { lista: r } : r; };
ipcMain.handle("espera", (_e, m) => espera(String(m)));
ipcMain.handle("elige", async (_e, uno) => { const r = await dialog.showOpenDialog(win, { title: uno ? "Elige el escudo" : "Elige las fotos", properties: uno ? ["openFile"] : ["openFile", "multiSelections"], filters: [{ name: "Fotos", extensions: ["jpg", "jpeg", "png", "webp", "tif", "tiff"] }] }); return r.canceled ? [] : r.filePaths; });
ipcMain.handle("abre", (_e, u) => { if (/^https:\/\/(ramonvisions\.github\.io|github\.com)\//.test(u)) shell.openExternal(u); });
ipcMain.handle("registro", () => shell.showItemInFolder(path.join(DATOS, "registro.txt")));

app.commandLine.appendSwitch("lang", "es-ES");
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.setAppUserModelId("io.github.ramonvisions.panel"); Menu.setApplicationMenu(null);
  app.whenReady().then(() => {
    version = app.getVersion();
    win = new BrowserWindow({ width: 1360, height: 860, minWidth: 940, minHeight: 620, backgroundColor: "#0b0c0e", show: false, icon: path.join(__dirname, "favicon-192.png"), title: "Panel ramonvisions", titleBarStyle: WIN ? "hidden" : "default", titleBarOverlay: WIN ? { color: "#0b0c0e", symbolColor: "#ededed", height: 40 } : false,
      webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
    win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: "deny" }; });
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win.webContents.on("will-frame-navigate", (e) => { if (!e.isMainFrame && !e.url.startsWith(`http://127.0.0.1:${puerto}/`)) { e.preventDefault(); if (/^https:\/\//.test(e.url)) shell.openExternal(e.url); } });
    win.once("ready-to-show", () => win.show()); win.loadFile(path.join(__dirname, "ui", "index.html"));
    win.on("focus", () => di("foco"));
  });
  app.on("window-all-closed", () => { if (motor) { motor.fin = true; motor.p.kill(); } app.quit(); });
}
