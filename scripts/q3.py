import bpy as B,math as m,random,os
from mathutils import Vector as V
from math import pi,cos,sin,sqrt
D=B.data;S=B.context.scene
B.ops.object.select_all(action='SELECT');B.ops.object.delete(use_global=False)
for mat in list(D.materials):D.materials.remove(mat)
S.unit_settings.system='METRIC';S['notes']='Illustrative apparatus in metres. 100 mL, estimated geometry. Atom models use arbitrary enlarged scale.'
out=os.getenv('Q3_OUT','./')
def mat(n,c,met=0,r=.28):
 a=D.materials.new(n);a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=met;p.inputs['Roughness'].default_value=r
 if n in ('Glass','Fluid','Pearl'):
  p.inputs['Transmission Weight'].default_value=.98;p.inputs['IOR'].default_value=1.47 if n=='Glass' else 1.333
 return a
g=mat('Glass',(.9,1,1),0,.04);water=mat('Fluid',(.3,.84,1),0,.09);metal=mat('Steel',(.42,.48,.52),.91,.2);white=mat('Porcelain',(.83,.87,.87));rubber=mat('Rubber',(.008,.025,.04),0,.57);green=mat('Enamel',(.005,.24,.22));ink=mat('Ink',(.008,.039,.07));blue=mat('Cobalt',(.01,.076,.28));amber=mat('Amber',(.25,.06,.008));clay=mat('Ceramic',(.58,.7,.73),0,.55)
def group(n,p=None):
 o=D.objects.new(n,None);S.collection.objects.link(o);o.parent=p;return o
def put(o,n,p,loc,a):
 o.name=n;o.parent=p;o.location=V(loc)*.001;o.data.materials.append(a)
 return o
def lathe(n,p,prof,a,loc=(0,0,0),spout=False,N=96):
 verts=[];faces=[]
 for j,(r,z) in enumerate(prof):
  for i in range(N):
   t=2*pi*i/N
   v=7*max(0,-cos(t))**90*max(0,(z-57)/11)**2 if spout else 0
   verts.append(((r+v)*cos(t)*.001,(r+v)*sin(t)*.001,(z+.29*v)*.001))
   if j:
    k=(j-1)*N+i;l=(j-1)*N+(i+1)%N;faces.append((k,l,l+N,k+N))
 faces.extend([tuple(reversed(range(N))),tuple(range(len(verts)-N,len(verts)))])
 d=D.meshes.new(n);d.from_pydata(verts,[],faces);d.update()
 for f in d.polygons:f.use_smooth=len(f.vertices)==4
 o=D.objects.new(n,d);S.collection.objects.link(o);return put(o,n,p,loc,a)
def disc(p,r,z,h,a,x=0,y=0,b=.35):
 b=min(b,h*.3,r*.2)
 return lathe('Ring',p,[(r-b,0),(r-.25*b,b*.25),(r,b),(r,h-b),(r-.25*b,h-.25*b),(r-b,h)],a,(x,y,z))
def box(p,x,y,z,w,d,h,a,b=.35):
 B.ops.mesh.primitive_cube_add(size=.001)
 o=B.context.object
 for v in o.data.vertices:v.co.x*=w;v.co.y*=d;v.co.z*=h
 if b:
  mod=o.modifiers.new('Edge','BEVEL');mod.width=b*.001;mod.segments=3;mod.harden_normals=True
 return put(o,'Part',p,(x,y,z),a)
def label(p,text,x,y,z,size,a):
 d=D.curves.new('Mark','FONT');d.body=text;d.size=size*.001;d.align_x='CENTER';d.align_y='CENTER';d.extrude=.000018
 o=D.objects.new('Scale',d);S.collection.objects.link(o);o.rotation_euler.x=pi/2
 put(o,'Scale',p,(x,y,z),a)
 B.context.view_layer.objects.active=o;o.select_set(True);B.ops.object.convert(target='MESH');o.select_set(False)
def ball(p,n,x,y,z,r,a):
 B.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=r*.001)
 o=B.context.object
 for f in o.data.polygons:f.use_smooth=True
 return put(o,n,p,(x,y,z),a)
bench=group('Bench')
box(bench,0,0,-6,570,460,12,clay,2)
for r,z,h,a in [(54,0,2,rubber),(56,2,6,green),(56.3,7,1,metal),(55.8,8,2,white),(49,10,1,metal),(48,11,1,rubber),(47,12,1,white)]:disc(bench,r,z,h,a)
label(bench,'Q A Z   C H E M',0,-56.3,4.6,2.5,white)
cup=group('Vessel');cup.location.z=.013
lathe('Boro',cup,[(1,0),(23,0),(25,.2),(26.2,1),(26.6,2.4),(26.6,64),(26.8,65.7),(27.4,66.4),(27.55,67.2),(27,67.9),(26,68),(25.4,67.6),(25.2,66),(25.2,4.5),(24.7,3.5),(23.8,3),(1,3)],g,spout=True,N=160)
for i in range(21):
 z=3+i*2.506
 box(cup,0,-26.62,z,6 if i%4==0 else 3 if i%2==0 else 1.7,.13,.29,ink,0)
 if i%4==0 and i:label(cup,str(i*5),-6,-26.35,z,3,ink)
label(cup,'100 mL',0,-26.85,60,3.25,ink)
lathe('Solution',cup,[(1,0),(23.7,0),(25.05,1),(25.05,24.5),(24.9,25.7),(24.5,25.5),(23.8,25.1),(21,25),(1,25)],water,(0,0,3))
pip=group('Pipette');pip.location=(.042,0,.088)
lathe('Stem',pip,[(.68,0),(1,0),(1.35,7),(4,17),(4.45,20),(4.45,53),(4,55),(3.7,56),(3.2,55),(3.4,20),(.46,6),(.4,0)],g)
lathe('Dose',pip,[(.32,1),(.62,7),(3.32,20),(3.32,47),(3.1,48),(.5,47.4)],water)
for i in range(12):box(pip,0,-4.46,21+2.5*i,3 if i%2 else 1.5,.09,.29,ink,0)
for r,z,h,a in [(5.2,53,4,metal),(6,57,9,green),(6.15,58,.7,white),(6.15,64,.7,white),(5.8,66,1,metal)]:disc(pip,r,z,h,a)
lathe('Bulb',pip,[(4,67),(5,69),(6.4,74),(6.8,80),(6.6,85),(5.8,88),(4.5,89.5),(2,90.4),(.5,90.5)],green)
drop=ball(pip,'Drop',0,0,-1,1.35,water);drop.scale.z=1.45
for x,y,r,h,a in [(-73,47,18,66,amber),(78,68,22,80,blue),(-119,94,25,95,green),(130,70,17,70,amber)]:
 p=group('Bottle',bench);p.location=V((x,y,0))*.001
 lathe('Stock',p,[(1,0),(r-3,0),(r-1,.8),(r,3),(r,h*.66),(r-.5,h*.7),(.93*r,.74*h),(.62*r,.81*h),(.5*r,.83*h),(.5*r,.92*h)],a)
 disc(p,r*.61,h*.86,h*.14,rubber)
 for i in range(32):
  t=i*pi/16;disc(p,.42,h*.87,.115*h,rubber,r*.61*cos(t),r*.61*sin(t))
 disc(p,r+.06,h*.21,h*.37,white)
 disc(p,r+.12,h*.49,h*.05,green)
 label(p,'QAZ',0,-r-.5,h*.4,5,ink)
 label(p,'LAB',0,-r-.5,h*.3,2.8,ink)
for x in [-131,-77,-23,31,85,139]:
 box(bench,x,160,85,53.5,10,190,white,1)
 box(bench,x,150,98,35,4,2,metal)
box(bench,0,141,49,400,40,4,green)
for i in range(11):
 x=(i-5)*26
 disc(bench,10,51,40,clay,x,135);disc(bench,10.5,91,8,blue if i%3 else green,x,135)
box(bench,0,182,140,1200,8,550,clay)
tools=group('Tools')
box(tools,10,3,14,12,2,28,metal,1).name='Strip'
ball(tools,'Particle',0,0,8,1,mat('Pearl',(.89,.95,1),0,.03))
ball(tools,'Grain',0,0,6,1,white)
lathe('Deposit',tools,[(1,0),(22,0),(24,1),(23,2),(20,2.2),(1,2)],white)
atom=ball(tools,'Atom',0,0,10,9,white)
bond=disc(tools,1.6,0,20,metal);bond.name='Bond'
tools.hide_render=True
for ob in tools.children:ob.hide_render=True
B.ops.object.select_all(action='DESELECT')
for ob in list(S.objects):
 if ob.type in ['MESH','EMPTY']:ob.select_set(True)
B.ops.export_scene.gltf(filepath=out+'studio.glb',export_format='GLB',use_selection=True,export_apply=True,export_yup=True)
for ob in tools.children:ob.hide_set(True)
def aim(o,pos):
 o.location=pos;o.rotation_euler=(V((0,0,.071))-o.location).to_track_quat('-Z','Y').to_euler()
for pos,en,sz in [((-.2,-.18,.26),1.55,.18),((.16,-.1,.15),.55,.09),((.1,.09,.24),1.4,.16)]:
 d=D.lights.new('Softbox','AREA');d.energy=en;d.size=sz;o=D.objects.new('Light',d);S.collection.objects.link(o);aim(o,pos)
d=D.cameras.new('Lens');o=D.objects.new('Hero',d);S.collection.objects.link(o);S.camera=o;d.lens=54;d.clip_start=.001;aim(o,(.07,-.39,.189))
S.world.color=(.46,.53,.56);S.render.engine='CYCLES';S.cycles.samples=24;S.cycles.use_denoising=False;S.view_settings.view_transform='AgX'
S.render.resolution_x=1280;S.render.resolution_y=960;S.render.resolution_percentage=100
B.ops.wm.save_as_mainfile(filepath=out+'Q3.blend',compress=True)
print(len(S.objects),'objects')
