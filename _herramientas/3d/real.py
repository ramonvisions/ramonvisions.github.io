# mano con proporciones reales: malla con esqueleto de WebXR Input Profiles (licencia MIT), suavizada y con piel propia
import sys;sys.path.insert(0,'/tmp/m3')
from ren import *
from mathutils import Matrix,Quaternion
import time
GLB='/tmp/gt/node_modules/@webxr-input-profiles/assets/dist/profiles/generic-hand/left.glb'
def carga(pose,sub=2,grosor=.0):
  bpy.ops.import_scene.gltf(filepath=GLB)
  arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];me=[o for o in bpy.data.objects if o.type=='MESH' and o.find_armature()][0]
  bpy.context.view_layer.update();pb=arm.pose.bones
  M=arm.matrix_world
  def cab(n): return M@pb[n].head
  # ejes de la mano en el mundo: dedos (muñeca -> nudillo del corazón), través (índice -> meñique), palma
  w=cab('wrist');u=(cab('middle-finger-phalanx-proximal')-w).normalized();a=(cab('pinky-finger-phalanx-proximal')-cab('index-finger-phalanx-proximal'));a=(a-u*a.dot(u)).normalized();n=u.cross(a).normalized()
  def gira(b,eje,ang):
    # el esqueleto no tiene jerarquía: se arrastran a mano las falanges que van detrás
    ded=b.split('-')[0];cad=[x for x in ('metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip')]
    pre='thumb-' if ded=='thumb' else ded+'-finger-';i=[k for k,x in enumerate(cad) if b==pre+x][0]
    p=M@pb[b].head;R=Matrix.Translation(p)@Matrix.Rotation(ang,4,eje)@Matrix.Translation(-p)
    for x in cad[i:]:
      if pre+x in pb: q=pb[pre+x];q.matrix=M.inverted()@R@M@q.matrix;bpy.context.view_layer.update()
  pose(gira,u,a,n)
  bpy.context.view_layer.update()
  return arm,me,(w,u,a,n)
def info():
  limpia();arm,me,(w,u,a,n)=carga(lambda *k:None)
  print([b.name for b in arm.pose.bones]);print('w',w,'u',u,'a',a,'n',n,len(me.data.vertices))
if __name__=='__main__': info()
def horneada(pose,mat_,esc=15.5,sub=3,inflar=0.0):
  arm,me,(w,u,a,n)=carga(pose)
  dg=bpy.context.evaluated_depsgraph_get();ev=me.evaluated_get(dg);m=ev.to_mesh();W=me.matrix_world
  # marco propio: x = índice->meñique, y = dorso, z = dedos
  # se usa el marco de la palma sin postura para que la mano no se tuerza al mover los dedos
  R=Matrix((a,n,u));c=Vector(w)
  v=np.array([tuple((R@((W@p.co)-c))*esc) for p in m.vertices]);f=[tuple(p.vertices) for p in m.polygons]
  for o in list(bpy.data.objects):
    if o in(arm,me) or o.parent==arm: bpy.data.objects.remove(o)
  import bmesh
  bm=bmesh.new();vs=[bm.verts.new(p) for p in v];bm.verts.ensure_lookup_table()
  for q in f:
    try: bm.faces.new([vs[i] for i in q])
    except ValueError: pass
  bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0015*esc*.2);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
  bmesh.ops.join_triangles(bm,faces=bm.faces,angle_face_threshold=.9,angle_shape_threshold=.9)
  me2=bpy.data.meshes.new('mano');bm.to_mesh(me2);o=bpy.data.objects.new('mano',me2);bpy.context.scene.collection.objects.link(o);me2.polygons.foreach_set('use_smooth',[True]*len(me2.polygons));me2.materials.append(mat_)
  s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=sub
  if inflar:
    d=o.modifiers.new('d','DISPLACE');d.strength=inflar;d.mid_level=0
    k=o.modifiers.new('k','SMOOTH');k.factor=.5;k.iterations=6
  return o
