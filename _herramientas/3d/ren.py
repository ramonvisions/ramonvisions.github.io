import bpy,numpy as np,sys,math,json
from mathutils import Vector,Euler
C=bpy.context
def limpia():
  bpy.ops.wm.read_factory_settings(use_empty=True)
def lin(h):
  h=h.lstrip('#');return [((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)/255>.04045 else int(h[i:i+2],16)/255/12.92 for i in(0,2,4)]+[1]
def mat(n,col,rough=.45,sss=0,srad=(.3,.12,.05),coat=0,metal=0,sheen=0,cr=.2):
  m=bpy.data.materials.new(n);m.use_nodes=True;b=[x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'][0]
  I=b.inputs;I['Base Color'].default_value=lin(col);I['Roughness'].default_value=rough;I['Metallic'].default_value=metal
  I['Subsurface Weight'].default_value=sss;I['Subsurface Radius'].default_value=srad;I['Subsurface Scale'].default_value=.25
  I['Coat Weight'].default_value=coat;I['Coat Roughness'].default_value=cr;I['Sheen Weight'].default_value=sheen
  return m
def malla(n,v,f,m):
  me=bpy.data.meshes.new(n);me.from_pydata(v.tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.update()
  o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o);me.materials.append(m);return o
def luz(n,loc,tam,W,col,to=(0,0,0)):
  l=bpy.data.lights.new(n,'AREA');l.size=tam;l.energy=W;l.color=lin(col)[:3];o=bpy.data.objects.new(n,l);o.location=loc
  o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o);return o
def camara(loc,to,lente,rx,ry):
  s=bpy.context.scene;c=bpy.data.cameras.new('c');c.lens=lente;o=bpy.data.objects.new('c',c);o.location=loc
  o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();s.collection.objects.link(o);s.camera=o
  s.render.resolution_x=rx;s.render.resolution_y=ry
def mundo(col,f):
  w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'] if 'Background' in w.node_tree.nodes else w.node_tree.nodes.new('ShaderNodeBackground')
  b.inputs[0].default_value=lin(col);b.inputs[1].default_value=f
def render(out,spp):
  s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=spp;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=6
  s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
  s.view_settings.view_transform='AgX' if False else 'Standard';s.render.threads_mode='AUTO';s.render.filepath=out;bpy.ops.render.render(write_still=True)
