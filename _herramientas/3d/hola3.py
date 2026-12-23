from piel import *
out,rx,spp,pose_,capa=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5]
PIEL='#edb794'
def pose_hola(g,u,a,n):
  g('index-finger-phalanx-proximal',n,r(-1.5));g('ring-finger-phalanx-proximal',n,r(1));g('pinky-finger-phalanx-proximal',n,r(3));g('thumb-phalanx-proximal',n,r(-4))
  g('pinky-finger-phalanx-proximal',a,r(S*6));g('index-finger-phalanx-proximal',a,r(S*4))
def pose_ok(g,u,a,n):
  for f,k in(('index',1.0),('middle',1.03),('ring',1.05),('pinky',1.05)):
    g(f+'-finger-phalanx-proximal',a,r(S*84*k));g(f+'-finger-phalanx-intermediate',a,r(S*103*k));g(f+'-finger-phalanx-distal',a,r(S*58*k))
  g('thumb-metacarpal',n,r(TH[0]));g('thumb-phalanx-proximal',n,r(TH[1]));g('thumb-phalanx-distal',n,r(TH[2]))
S=1;TH=(0,0,0)
if len(sys.argv)>6: S=float(sys.argv[6])
if len(sys.argv)>7: TH=tuple(map(float,sys.argv[7].split(',')))
P={'hola':pose_hola,'ok':pose_ok}[pose_]
limpia();J={};ESC=15.5
def con(g,u,a,n):
  P(g,u,a,n);arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];R=Matrix((a,n,u));w=arm.matrix_world@arm.pose.bones['wrist'].head
  for b in arm.pose.bones:J[b.name]=np.array(tuple((R@((arm.matrix_world@b.head)-w))*ESC))
o=horneada(con,mat('x','#888888'),esc=ESC,inflar=.055)
ruta=f'/tmp/m3/tx_{pose_}.png';textura(J,ruta,lineas=pose_=='hola');o.data.materials.clear();o.data.materials.append(material(PIEL,ruta))
E=bpy.data.objects.new('E',None);bpy.context.scene.collection.objects.link(E);o.parent=E
z=np.load('/tmp/m3/hola.npz');K=1.07
def man(v): v=np.array(v);v[:,2]+=.86;v*=K;v[:,2]+=-.13;v[:,1]+=.02;v[:,0]+=.035;v[:,1]*=1.08;return v
b=malla('ban',man(z['bv']),z['bf'],mat('b','#cdf500',.62,sheen=.2));t=malla('tela',man(z['tv']),z['tf'],mat('t','#1c1d21',.82,sheen=.5))
b.parent=t.parent=E
if capa=='mano': b.visible_camera=t.visible_camera=False
if capa=='manga': o.hide_render=True
if capa=='frente': o.is_holdout=True
if capa=='sola': b.hide_render=t.hide_render=True
C0=(0,0,1.0)
if pose_=='hola': E.rotation_euler=(r(-4),r(7),r(-16))
else: E.rotation_euler=Euler((r(4),r(62),r(0)),'XYZ');C0=(.6,0,.6)
luz('k',(-3.2,-4.4,3.8),4.2,420,'#fff3e6',C0);luz('f',(4.2,-3.6,.6),4.5,140,'#e3e8ff',C0);luz('r',(3.0,3.0,2.6),2.4,260,'#fff6e0',C0);luz('r2',(-3.4,2.6,1.6),2.6,50,'#9fb4ff',C0)
mundo('#4a4f5a',.7)
if pose_=='hola': camara((0,-10,1.0),(.05,0,.72),70,rx,int(rx*1.4))
else: camara((.45,-10,.6),(.45,0,.55),74,rx,int(rx*1.0))
render(out,spp)
