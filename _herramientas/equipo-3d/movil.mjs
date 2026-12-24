// Versión ligera del modelo para móvil: menos triángulos (respetando normales y texturas) y texturas más pequeñas.
// Uso: node movil.mjs entrada.glb salida.glb   (npm i meshoptimizer sharp @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, prune, textureCompress, meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
const [, , ent, sal] = process.argv, RAZON = { A6700: .52, '70_200': .47, '18_135': .4 };   // con menos, salen muescas en la montura y en el cristal
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(ent);
await doc.transform(dequantize());
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), uv = p.getAttribute('TEXCOORD_0'), ix = p.getIndices(), n = pos.getCount();
  const at = new Float32Array(n * 5), a = [];
  for (let i = 0; i < n; i++) { nor.getElement(i, a); at.set(a.slice(0, 3), i * 5); uv.getElement(i, a); at.set(a.slice(0, 2), i * 5 + 3); }
  const razon = RAZON[Object.keys(RAZON).find((k) => m.getName().includes(k))];
  const [r, err] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(ix.getArray()), new Float32Array(pos.getArray()), 3, at, 5, [1, 1, 1, .6, .6], null, Math.floor(ix.getCount() * razon / 3) * 3, .02, []);
  console.log(m.getName(), ix.getCount() / 3, '->', r.length / 3, 'error', err.toFixed(5));
  ix.setArray(r);
}
await doc.transform(prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', pattern: /18_135|70_200/, resize: [1024, 1024], quality: 80 }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', pattern: /A6700_BaseColor/, resize: [1536, 1536], quality: 80 }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', pattern: /A6700_(Normal|MetalRough)/, resize: [1024, 1024], quality: 84 }),
  meshopt({ encoder: MeshoptEncoder, level: 'high', quantizeNormal: 10, quantizePosition: 15, quantizeTexcoord: 12 }));
await io.write(sal, doc);
