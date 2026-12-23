import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier as S} from 'meshoptimizer';
import {meshopt,dedup,prune,dequantize,weld} from '@gltf-transform/functions';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;await S.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [,,i,o,ratio,err,wn,wuv]=process.argv;const d=await io.read(i);
await d.transform(dequantize(),weld());
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){
  const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),U=p.getAttribute('TEXCOORD_0'),n=P.getCount(),ix=new Uint32Array(p.getIndices().getArray());
  const pos=new Float32Array(P.getArray()),nn=N.getArray(),uu=U.getArray(),at=new Float32Array(n*5);
  for(let k=0;k<n;k++){at[k*5]=nn[k*3];at[k*5+1]=nn[k*3+1];at[k*5+2]=nn[k*3+2];at[k*5+3]=uu[k*2];at[k*5+4]=uu[k*2+1]}
  const [r,e]=S.simplifyWithAttributes(ix,pos,3,at,5,[+wn,+wn,+wn,+wuv,+wuv],null,Math.floor(ix.length*ratio/3)*3,+err,[]);
  console.log(m.getName(),ix.length/3,'→',r.length/3,'err',e.toFixed(5));
  p.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(r)).setBuffer(d.getRoot().listBuffers()[0]));
}
await d.transform(prune(),dedup(),meshopt({encoder:MeshoptEncoder,level:'high'}));await io.write(o,d);
