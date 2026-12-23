import sys;sys.path.insert(0,'/tmp/m3')
from ren import *
import time
# pose piel salida ancho muestras capa(todo|mano|manga|frente)
pose,piel,out,rx,spp=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]);capa=sys.argv[6] if len(sys.argv)>6 else 'todo'
limpia();z=np.load(f'/tmp/m3/{pose}.npz');E=bpy.data.objects.new('E',None);bpy.context.scene.collection.objects.link(E)
a=malla('mano',z['v'],z['f'],mat('p',piel,.38,.22,(.5,.3,.06),.3,cr=.3))
b=malla('ban',z['bv'],z['bf'],mat('b','#cdf500',.6,sheen=.2))
t=malla('tela',z['tv'],z['tf'],mat('t','#1b1c20',.8,sheen=.5))
for o in(a,b,t):o.parent=E
if pose=='hola': E.rotation_euler=(math.radians(-6),math.radians(11),math.radians(-26));kx=1.3
else: E.rotation_euler=Euler((math.radians(4),math.radians(90-30),0),'XYZ');kx=1.0
if capa=='mano': b.visible_camera=t.visible_camera=False
if capa=='manga': a.hide_render=True
if capa=='frente': a.is_holdout=True
luz('k',(-3.2,-4.2,3.6),3.2,470,'#fff4e6');luz('f',(3.8,-3.4,-.5),3.5,110,'#b9c8ff');luz('r',(3.0,2.8,2.0),2.2,480,'#d2ff02');luz('r2',(-3.4,2.4,1.2),2.6,60,'#9fb4ff')
mundo('#30343d',.55)
if pose=='hola': camara((0,-9.2,.25),(.05,0,-.08),76,rx,int(rx*kx))
else: camara((0,-9.2,.25),(-.20,0,.22),66,rx,int(rx*kx))
t0=time.time();render(out,spp);print('s',time.time()-t0)
