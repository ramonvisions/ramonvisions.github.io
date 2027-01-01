import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crc32 as zcrc } from "node:zlib";
import { crc32, planear, trozo, nombresUnicos, indiceFinal } from "../public/zip.js";

const alea = (n, s) => { const b = new Uint8Array(n); for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; b[i] = s >> 16; } return b; };

test("el CRC coincide con el de zlib, también por trozos", () => {
  for (const n of [0, 1, 7, 8, 9, 1000, 65539]) assert.equal(crc32(alea(n, 7)), zcrc(alea(n, 7)));
  const b = alea(50000, 3);
  assert.equal(crc32(b.slice(16384), crc32(b.slice(0, 16384))), zcrc(b));
});

test("nombres repetidos y raros", () => {
  assert.deepEqual(nombresUnicos(["a.jpg", "A.jpg", "a.jpg", "x/y:z.png", ""]), ["a.jpg", "A (2).jpg", "a (3).jpg", "x-y-z.png", "archivo"]);
});

test("un ZIP hecho por trozos se abre y cada foto está donde dice el plan", async () => {
  const datos = [alea(70001, 1), alea(0, 2), alea(5, 3), alea(40000, 4)];
  const plan = planear(datos.map((d, i) => ({ nombre: `foto ñ${i}.jpg`, tam: d.length, fecha: Date.UTC(2026, 11, 6) })));
  for (const paso of [997, 32768, 1e9]) {
    const partes = [];
    for (let p = 0; p < plan.total; p += paso) partes.push(Buffer.from(await (await trozo(plan, p, Math.min(p + paso, plan.total), datos.map((d) => new Blob([d])), async (i) => crc32(datos[i]))).arrayBuffer()));
    const zip = Buffer.concat(partes);
    assert.equal(zip.length, plan.total);
    plan.entradas.forEach((e, i) => assert.ok(zip.subarray(e.datos, e.datos + e.tam).equals(Buffer.from(datos[i]))));
    const f = join(mkdtempSync(join(tmpdir(), "zip-")), "t.zip");
    writeFileSync(f, zip);
    execFileSync("unzip", ["-tq", f]);
    execFileSync("python3", ["-I", "-c", "import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;assert z.namelist()[0]=='foto ñ0.jpg'", f]);
  }
});

test("por encima de 4 GB el índice pasa a ZIP64 y Python lo lee", () => {
  const plan = planear([1, 2, 3].map((i) => ({ nombre: `v${i}.mp4`, tam: 3e9, fecha: 0 })));
  assert.ok(plan.z64);
  const cola = join(mkdtempSync(join(tmpdir(), "zip-")), "cola");
  writeFileSync(cola, indiceFinal(plan, [1, 2, 3]));
  // Archivo disperso: solo se escribe el índice, al final.
  execFileSync("python3", ["-I", "-c", `
import zipfile,sys,os
f=sys.argv[1]+'.zip'
with open(f,'wb') as o:
    o.seek(${plan.indice}); o.write(open(sys.argv[1],'rb').read())
assert os.path.getsize(f)==${plan.total}
z=zipfile.ZipFile(f); assert [i.header_offset for i in z.infolist()]==${JSON.stringify(plan.entradas.map((e) => e.cabecera))}; os.remove(f)`, cola]);
});
