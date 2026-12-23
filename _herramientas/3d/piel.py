import sys;sys.path.insert(0,'/tmp/m3')
from real import *
from PIL import Image,ImageDraw,ImageFilter
import os
r=math.radians
def textura(J,ruta,lineas=True,T=1400,X=(-2.2,2.2),Z=(-1.2,3.2)):
  # mapa visto de frente: pliegues de los dedos y líneas de la palma (blanco = pliegue)
  i=Image.new('L',(T,T),0);d=ImageDraw.Draw(i);P=lambda x,z:((x-X[0])/(X[1]-X[0])*T,(1-(z-Z[0])/(Z[1]-Z[0]))*T)
  def curva(pts,w,v):
    pts=[np.array(p) for p in pts];o=[]
    for t in np.linspace(0,1,60):
      q=pts
      while len(q)>1:q=[(1-t)*a+t*b for a,b in zip(q,q[1:])]
      o.append(P(*q[0]))
    for k,(a,b) in enumerate(zip(o,o[1:])):
      s=min(1,6*(k+1)/60,6*(60-k)/60);d.line([a,b],fill=int(v*s),width=max(1,int(w*(.5+.5*s))))
  for f in ('index','middle','ring','pinky'):
    a,b,c,e=[J[f'{f}-finger-{x}'] for x in('phalanx-proximal','phalanx-intermediate','phalanx-distal','tip')]
    for p,q,an in((b,c,.17),(c,e,.15)):
      u=np.array([q[0]-p[0],q[2]-p[2]]);u/=np.linalg.norm(u);n=np.array([-u[1],u[0]]);m=np.array([p[0],p[2]]);curva([m-n*an,m-u*.03,m+n*an],6,170)
    u=np.array([b[0]-a[0],b[2]-a[2]]);u/=np.linalg.norm(u);n=np.array([-u[1],u[0]]);m=np.array([a[0],a[2]])+u*.42;curva([m-n*.18,m-u*.04,m+n*.18],6,150)
  if lineas:
    I=J['index-finger-phalanx-proximal'];K=J['pinky-finger-phalanx-proximal'];W=J['wrist']
    curva([(I[0]-.22,I[2]-.20),(I[0]+.42,I[2]-.42),(W[0]+.10,W[2]+.85),(W[0]-.02,W[2]+.30)],9,230)   # base del pulgar
    curva([(I[0]-.22,I[2]-.14),(I[0]+.35,I[2]-.28),(K[0]-.15,K[2]-.55),(K[0]+.12,K[2]-.72)],7,150)
    curva([(K[0]+.28,K[2]-.12),(K[0]-.15,K[2]-.24),(I[0]+.62,I[2]-.16),(I[0]+.38,I[2]+.12)],8,210)
  i.filter(ImageFilter.GaussianBlur(4.5)).save(ruta)
def material(col,ruta,X=(-2.2,2.2),Z=(-1.2,3.2)):
  m=mat('piel',col,.52,.32,(.36,.13,.07),.0);nt=m.node_tree;N=nt.nodes;L=nt.links;b=[x for x in N if x.type=='BSDF_PRINCIPLED'][0]
  tc=N.new('ShaderNodeTexCoord');sp=N.new('ShaderNodeSeparateXYZ');L.new(tc.outputs['Object'],sp.inputs[0])
  def ma(o,a,b_=None,v=None):
    n=N.new('ShaderNodeMath');n.operation=o;L.new(a,n.inputs[0]) if not isinstance(a,(int,float)) else setattr(n.inputs[0],'default_value',a)
    if b_ is not None: L.new(b_,n.inputs[1])
    elif v is not None:n.inputs[1].default_value=v
    return n.outputs[0]
  u=ma('DIVIDE',ma('SUBTRACT',sp.outputs[0],v=X[0]),v=X[1]-X[0]);w=ma('DIVIDE',ma('SUBTRACT',sp.outputs[2],v=Z[0]),v=Z[1]-Z[0])
  c=N.new('ShaderNodeCombineXYZ');L.new(u,c.inputs[0]);L.new(w,c.inputs[1]);im=N.new('ShaderNodeTexImage');im.image=bpy.data.images.load(ruta);im.image.colorspace_settings.name='Non-Color';im.extension='CLIP';L.new(c.outputs[0],im.inputs[0])
  # solo en la cara de la palma (normal hacia -y del objeto)
  g=N.new('ShaderNodeNewGeometry');vt=N.new('ShaderNodeVectorTransform');vt.vector_type='NORMAL';vt.convert_from='WORLD';vt.convert_to='OBJECT';L.new(g.outputs['Normal'],vt.inputs[0]);s2=N.new('ShaderNodeSeparateXYZ');L.new(vt.outputs[0],s2.inputs[0])
  fr=ma('MULTIPLY',s2.outputs[1],v=-2.2);cl=N.new('ShaderNodeClamp');L.new(fr,cl.inputs[0]);k=ma('MULTIPLY',im.outputs[0],cl.outputs[0])
  bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.55;bu.inputs['Distance'].default_value=.05;L.new(ma('SUBTRACT',1.0,k),bu.inputs['Height']);L.new(bu.outputs[0],b.inputs['Normal'])
  # más rosada en las yemas y en los pliegues
  mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs['A'].default_value=lin(col);mx.inputs['B'].default_value=lin('#c9775a');L.new(ma('MULTIPLY',k,v=.42),mx.inputs['Factor']);L.new(mx.outputs['Result'],b.inputs['Base Color'])
  return m
