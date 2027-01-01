import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { build } from "esbuild";
import { planear, trozo, crc32 } from "../public/zip.js";

const U = "https://entregas.prueba", CLAVE = "una-clave-larga";
let mf, cubo, cookie;
before(async () => {
  const { outputFiles: [{ text: script }] } = await build({ entryPoints: ["src/index.js"], bundle: true, format: "esm", write: false });
  mf = new Miniflare(convertV4MiniflareOptions({ name: "entregas", modules: true, script, compatibilityDate: "2026-01-01", r2Buckets: { FOTOS: "fotos" }, bindings: { ADMIN_PASSWORD: CLAVE, TOPE_GB: "0.001" } }));
  cubo = await mf.getR2Bucket("FOTOS");
});
after(() => mf.dispose());
const pide = (r, o = {}) => mf.dispatchFetch(U + r, { redirect: "manual", ...o, headers: { Origin: U, ...(cookie ? { Cookie: cookie } : {}), ...o.headers } });
const fuera = (r, o = {}) => mf.dispatchFetch(U + r, o);
const entrar = (clave) => pide("/api/entrar", { method: "POST", body: new URLSearchParams({ clave }) });
const claves = async () => (await cubo.list()).objects.map((o) => o.key).sort();

async function subir(titulo = "Partido", nombre = "a.jpg", tipo = "image/jpeg") {
  const d = [new Uint8Array(5000).fill(7), new Uint8Array(300).fill(9)];
  const plan = planear(d.map((x, i) => ({ nombre: i + nombre, tam: x.length, fecha: 0 })));
  const c = await (await pide("/api/entregas", { method: "POST", body: JSON.stringify({ titulo, mensaje: "<img src=x onerror=alert(1)>", dias: 7, peso: plan.total, n: 2 }) })).json();
  const t = await trozo(plan, 0, plan.total, d.map((x) => new Blob([x])), async (i) => crc32(d[i]));
  const p = await (await pide(`/api/entregas/${c.id}/trozo/1?s=${encodeURIComponent(c.subida)}`, { method: "PUT", body: await t.arrayBuffer() })).json();
  await pide(`/api/entregas/${c.id}/img/t/0`, { method: "PUT", body: new Uint8Array(10) });
  return { ...c, plan, d, cerrar: () => pide(`/api/entregas/${c.id}/cerrar`, { method: "POST", body: JSON.stringify({ trozos: [p], fotos: d.map((x, i) => ({ n: i + nombre, s: x.length, o: plan.entradas[i].datos, t: tipo, w: 3, h: 2, m: i === 0 })) }) }) };
}
// Hace como si hubiera pasado el plazo, tocando la ficha guardada.
async function envejecer(id) {
  const o = await cubo.get(`m/${id}.json`), f = await o.json(); f.caduca = Date.now() - 1000;
  await cubo.put(`m/${id}.json`, JSON.stringify(f), { customMetadata: { ...o.customMetadata, caduca: String(f.caduca) } });
}

test("sin contraseña no se entra, ni desde otra web", async () => {
  assert.equal((await pide("/api/entregas")).status, 401);
  assert.equal((await pide("/api/entregas", { method: "POST", body: "{}" })).status, 401);
  assert.equal((await pide("/api/entregas", { headers: { Cookie: `sesion=${Date.now() + 1e9}.${"0".repeat(64)}` } })).status, 401);
  const r = await entrar(CLAVE);
  assert.equal(r.status, 303); assert.match(r.headers.get("Set-Cookie"), /SameSite=Lax/); cookie = r.headers.get("Set-Cookie").split(";")[0];
  assert.equal((await pide("/api/entregas")).status, 200);
  assert.match(await (await pide("/?dentro")).text(), /id="nueva"/);
  assert.match(await (await fuera("/?dentro")).text(), /Permite las cookies/, "si el navegador no guarda la sesión, lo dice");
  assert.equal((await pide("/api/entregas", { method: "POST", body: "{}", headers: { Origin: "https://otra.web" } })).status, 403);
});

test("subir, abrir, descargar entero, suelta y reanudar", async () => {
  const e = await subir();
  assert.equal((await fuera(`/e/${e.id}`)).status, 410, "a medias no se abre");
  assert.equal((await e.cerrar()).status, 200);
  const pag = await (await fuera(`/e/${e.id}`)).text();
  assert.ok(pag.includes("Partido") && !pag.includes("<img src=x"));
  const z = await fuera(`/e/${e.id}/zip`);
  assert.equal(+z.headers.get("Content-Length"), e.plan.total);
  const todo = Buffer.from(await z.arrayBuffer()); assert.equal(todo.length, e.plan.total);
  const r = await fuera(`/e/${e.id}/zip`, { headers: { Range: "bytes=1000-" } });
  assert.equal(r.status, 206); assert.equal(r.headers.get("Content-Range"), `bytes 1000-${e.plan.total - 1}/${e.plan.total}`);
  assert.ok(Buffer.from(await r.arrayBuffer()).equals(todo.subarray(1000)));
  assert.equal((await fuera(`/e/${e.id}/zip`, { headers: { Range: "bytes=99999999-" } })).status, 416);
  const f = await fuera(`/e/${e.id}/f/1?baja`);
  assert.match(f.headers.get("Content-Disposition"), /^attachment/);
  assert.ok(Buffer.from(await f.arrayBuffer()).equals(Buffer.from(e.d[1])));
  const c = await fuera(`/e/${e.id}/f/1`, { headers: { Range: "bytes=10-19" } });
  assert.equal(c.status, 206); assert.equal((await c.arrayBuffer()).byteLength, 10);
  assert.equal((await fuera(`/e/${e.id}/f/7`)).status, 404);
  assert.equal((await fuera(`/e/${e.id}/t/0`)).status, 200);
});

test("dar más días alarga el plazo; borrar no deja nada", async () => {
  const { entregas } = await (await pide("/api/entregas")).json(), e = entregas[0];
  const { caduca } = await (await pide("/api/entregas/" + e.id, { method: "PATCH", body: JSON.stringify({ dias: 7 }) })).json();
  assert.equal(caduca, e.caduca + 7 * 86400e3);
  await pide("/api/entregas/" + e.id, { method: "DELETE" });
  await new Promise((r) => setTimeout(r, 100));
  assert.deepEqual((await claves()).filter((k) => !k.startsWith("s/")), []);
});

test("al pasar el plazo el enlace se cierra al momento y luego se borran las fotos", async () => {
  const e = await subir(); await e.cerrar();
  const viva = await subir("Otra"); await viva.cerrar();
  const medias = await subir("A medias");
  await envejecer(e.id); await envejecer(medias.id);
  for (const r of ["", "/zip", "/f/0", "/t/0"]) assert.equal((await fuera(`/e/${e.id}${r}`)).status, 410, r);
  assert.match(await (await fuera(`/e/${e.id}`)).text(), /ha caducado/);
  await (await mf.getWorker()).scheduled({ cron: "17 * * * *" });
  const k = await claves();
  assert.ok(!k.some((x) => x.includes(e.id) || x.includes(medias.id)), k.join());
  assert.equal((await fuera(`/e/${viva.id}/zip`)).status, 200);
});

test("no deja pasarse del espacio gratis ni subir con datos falsos", async () => {
  const r = await pide("/api/entregas", { method: "POST", body: JSON.stringify({ titulo: "Grande", dias: 7, peso: 2e6, n: 1 }) });
  assert.equal(r.status, 413);
  assert.equal((await pide("/api/entregas", { method: "POST", body: JSON.stringify({ titulo: "x", dias: 999, peso: 5, n: 1 }) })).status, 400);
});

test("un archivo que no es foto ni vídeo nunca se abre como página", async () => {
  const e = await subir("Web", ".html", "text/html"); await e.cerrar();
  assert.match((await fuera(`/e/${e.id}/f/0`)).headers.get("Content-Disposition"), /^attachment/);
});

test("ocho contraseñas mal y toca esperar", async () => {
  for (let i = 0; i < 8; i++) assert.equal((await entrar("mal" + i)).status, 401);
  assert.equal((await entrar(CLAVE)).status, 429);
});
