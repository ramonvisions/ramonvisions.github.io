import sys;sys.path.insert(0,'/tmp/m3')
from ren import *
import time
que,out,rx,spp=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);var=sys.argv[5] if len(sys.argv)>5 else ''
limpia()
def cr(P,n=14):
  P=np.array(P,float);Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
  for i in range(1,len(Q)-2):
    for t in np.linspace(0,1,n,endpoint=False):
      a,b,c,d=Q[i-1:i+3];o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
  o.append(P[-1]);return np.array(o)
def torno(n,prof,m,seg=160):
  p=np.array(prof);k=len(p);th=np.linspace(0,2*np.pi,seg,endpoint=False)
  v=np.array([(max(r,1e-4)*np.cos(a),max(r,1e-4)*np.sin(a),z) for a in th for r,z in p]);f=[(i*k+j,((i+1)%seg)*k+j,((i+1)%seg)*k+j+1,i*k+j+1) for i in range(seg) for j in range(k-1)]
  return malla(n,v,np.array(f),m)
def tubo(n,c,r,m,s=28,ell=1.):
  c=np.array(c);k=len(c);v=[];T=np.gradient(c,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]
  for i in range(k):
    B=np.array([0,1,0]);N=np.cross(B,T[i])
    for a in np.linspace(0,2*np.pi,s,endpoint=False):v.append(c[i]+r[i]*(np.cos(a)*N+ell*np.sin(a)*B))
  f=[(i*s+j,i*s+(j+1)%s,(i+1)*s+(j+1)%s,(i+1)*s+j) for i in range(k-1) for j in range(s)]
  return malla(n,np.array(v),np.array(f),m)
E=bpy.data.objects.new('E',None);bpy.context.scene.collection.objects.link(E)
def red(pts,r=.03,n=5):
  # esquinas redondeadas de un perfil
  P=np.array(pts,float);o=[P[0]]
  for a,b,c in zip(P,P[1:],P[2:]):
    u=(a-b);v=(c-b);d=min(r,np.linalg.norm(u)*.45,np.linalg.norm(v)*.45);u=b+u/np.linalg.norm(u)*d;v=b+v/np.linalg.norm(v)*d
    for t in np.linspace(0,1,n):o.append((1-t)**2*u+2*t*(1-t)*b+t*t*v)
  o.append(P[-1]);return np.array(o)
if que=='trofeo':
  oro={'':'#ffc21a','n':'#17181b','p':'#d9dce2'}[var];g=mat('o',oro,.2,metal=1 if var!='n' else .0,coat=.6,cr=.08);ne=mat('n','#141518',.32,coat=.6,cr=.12)
  copa=np.vstack([cr([(0,.18),(.16,.20),(.40,.42),(.56,.80),(.62,1.22),(.64,1.44)]),cr([(.64,1.44),(.675,1.475),(.67,1.52),(.63,1.535),(.595,1.50)],8)[1:],cr([(.595,1.50),(.57,1.2),(.51,.82),(.34,.48),(0,.32)])[1:]])
  pie=red([(0,.24),(.13,.22),(.10,.12),(.15,.08),(.15,.02),(.085,-.03),(.075,-.28),(.13,-.42),(.34,-.50),(.36,-.56),(.36,-.62),(0,-.62)],.03)
  O=[torno('copa',copa,g),torno('pie',pie,g)]
  ba=red([(0,-.60),(.44,-.60),(.47,-.66),(.47,-1.02),(.44,-1.08),(0,-1.08)],.05);O.append(torno('base',ba,ne))
  O.append(torno('aro',red([(0,-.70),(.485,-.70),(.485,-.75),(0,-.75)],.012),mat('l','#cdf500',.4)))
  for s in(1,-1):
    c=cr([(s*.55,0,1.34),(s*.80,0,1.40),(s*.99,0,1.26),(s*.98,0,.98),(s*.80,0,.76),(s*.56,0,.66),(s*.42,0,.60)],16);r=.068+.012*np.cos(np.linspace(0,np.pi*2,len(c)))
    O.append(tubo('asa',c,r,g,ell=.8))
  # estrella en relieve
  import bmesh
  R,r2=.24,.115;A=[(math.sin(i*math.pi/5)*(R if i%2==0 else r2),math.cos(i*math.pi/5)*(R if i%2==0 else r2)) for i in range(10)]
  bm=bmesh.new();fr=[bm.verts.new((x,-.0,z)) for x,z in A];F=bm.faces.new(fr);e=bmesh.ops.extrude_face_region(bm,geom=[F]);[setattr(q,'co',q.co+Vector((0,-.09,0))) for q in e['geom'] if isinstance(q,bmesh.types.BMVert)]
  me=bpy.data.meshes.new('s');bm.to_mesh(me);st=bpy.data.objects.new('s',me);bpy.context.scene.collection.objects.link(st);me.materials.append(mat('es','#cdf500' if var else '#fff0b0',.3,coat=.5,metal=0 if var else 1));bv=st.modifiers.new('b','BEVEL');bv.width=.022;bv.segments=4;bv.limit_method='NONE' if False else 'ANGLE'
  st.location=(0,-.555,1.02);st.rotation_euler=(math.radians(-11),0,0);O.append(st)
  for o in O:o.parent=E
  E.rotation_euler=(math.radians(7),math.radians(8),math.radians(24));cam=((0,-9.5,.4),(0,0,.24),82,rx,int(rx*1.2))
else:
  li=mat('l','#c9f200',.28,coat=.6,cr=.1);ne=mat('n','#15161a',.35,coat=.4)
  a=np.linspace(math.pi/2,-math.radians(38),50);cz,R=.55,.55;ar=[(R*math.cos(x),cz+R*math.sin(x)) for x in a]
  p=np.vstack([ar,cr([ar[-1],(.20,-.28),(.045,-.62),(0,-.66)],12)[1:]]);O=[torno('p',p,li)]
  # hueco: disco hundido por delante
  me=torno('d',red([(0,.0),(.235,.0),(.235,.09),(0,.09)],.03),ne);me.rotation_euler=(math.radians(90),0,0);me.location=(0,-.44,cz);O.append(me)
  an=torno('a',[(.27+.05*math.cos(t),.05*math.sin(t)) for t in np.linspace(0,2*np.pi,24)],mat('w','#c9f200',.25,coat=.6));an.rotation_euler=(math.radians(90),0,0);an.location=(0,-.485,cz);O.append(an)
  for o in O:o.parent=E
  E.rotation_euler=(math.radians(10),math.radians(10),math.radians(-10));cam=((0,-9.5,.3),(0,0,.22),110,rx,int(rx*1.25))
luz('k',(-3.2,-4.2,3.6),3.2,470,'#fff4e6');luz('f',(3.8,-3.4,-.5),3.5,150,'#b9c8ff');luz('r',(3.0,2.8,2.0),2.2,420,'#d2ff02' if que!='trofeo' else '#ffffff');luz('r2',(-3.4,2.4,1.2),2.6,160,'#9fb4ff')
luz('t',(0,-1.5,5),2.4,200,'#ffffff')
mundo('#30343d',.7);camara(*cam)
t0=time.time();render(out,spp);print('s',time.time()-t0)
