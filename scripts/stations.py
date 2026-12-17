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
S['notes']='Three virtual chemistry stations. Approximate dimensions. Positions in metres.'
red=mat('Red',(.8,.021,.016));copper=mat('Copper',(.85,.29,.10),.78,.23);salt=mat('Salt',(.97,.96,.93),0,.64);cyan=mat('BlueWater',(.008,.38,.97))
def wire(p,n,pts,a,r):
 d=D.curves.new(n,'CURVE');d.dimensions='3D';d.resolution_u=12;d.bevel_depth=r*.001;d.bevel_resolution=4
 s=d.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
 for pt,co in zip(s.bezier_points,pts):
  pt.co=V(co)*.001;pt.handle_left_type=pt.handle_right_type='AUTO'
 o=D.objects.new(n,d);S.collection.objects.link(o);put(o,n,p,(0,0,0),a)
 B.ops.object.select_all(action='DESELECT');o.select_set(True);B.context.view_layer.objects.active=o;B.ops.object.convert(target='MESH')
def pos(p,x,y,z):p.location=V((x,y,z))*.001;return p
def station(n,x):
 p=pos(group(n),x,0,0)
 box(p,0,0,-5,310,164,10,green,5);box(p,0,0,-1.5,306,160,4,clay,2)
 return p
p=station('weigh',0)
for x in [-120,-15]:
 for y in [-39,39]:disc(p,9,0,8,rubber,x,y)
box(p,-66,0,23,151,115,38,white,8);box(p,-66,0,15,152,116,6,green,2)
box(p,-66,-57,24,138,6,31,ink,3)
for x,a,n in [(-119,red,'Power'),(-12,green,'Zero')]:
 o=box(p,x,-61,24,21,5,18,a,3);o.name=n
label(p,'ON',-119,-64,24,6,white);label(p,'T',-12,-64,24,9,white)
for r,z,h,a in [(51,42,5,ink),(46,47,4,metal),(47,51,3,metal),(45,54,1,clay)]:disc(p,r,z,h,a,-66,0)
boat=pos(group('Pan',p),-66,0,55)
lathe('Dish',boat,[(1,0),(26,0),(32,3),(40,18),(40,20),(38,20),(30,5),(25,3),(1,3)],white)
lathe('Heap',boat,[(1,0),(28,0),(26,3),(18,7),(12,11),(4,14),(1,14)],salt,(0,0,3))
jar=pos(group('Jar',p),75,22,1)
lathe('JarWall',jar,[(1,0),(34,0),(37,4),(37,67),(35,72),(29,76),(29,81),(26,81),(26,74),(34,66),(34,4),(1,4)],g)
disc(jar,33,3,55,salt);disc(jar,37.3,19,31,green);label(jar,'NaCl',0,-38,35,12,white)
sp=pos(group('Spoon',p),75,22,65)
box(sp,0,0,0,18,26,4,metal,1.9);box(sp,0,0,3,14,21,5,salt,2)
box(sp,18,0,16,45,5,3,metal,1).rotation_euler.y=-.78
box(sp,45,0,43,49,10,9,green,4).rotation_euler.y=-.78
p=station('gasrig',375)
fl=pos(group('Flask',p),-74,0,1)
lathe('Cone',fl,[(1,0),(44,0),(49,3),(50,8),(49,13),(17,84),(16,90),(16,116),(18,117),(18,120),(14,120),(14,88),(47,11),(46,5),(1,4)],g)
lathe('Acid',fl,[(1,4),(46,4),(47,10),(36,34),(1,34)],water)
disc(fl,14,108,13,rubber);disc(fl,19,121,7,rubber)
for i in range(4):
 box(fl,0,-44+i*5.4,24+i*12,14,1,1,ink)
tray=pos(group('Chalk',fl),0,0,74)
for j in range(7):box(tray,7*cos(j),7*sin(j),j*2,7,7,7,white,1.5).rotation_euler.z=j
disc(fl,2.2,94,40,metal,-8,0);disc(fl,9,133,7,red,-8,0).name='Trigger'
wire(p,'Delivery',[(-68,0,115),(-68,0,149),(-56,0,157),(65,0,157),(78,0,148),(78,0,33)],green,3.2)
stand=pos(group('Stand',p),78,0,1)
disc(stand,39,0,7,ink);disc(stand,37,7,3,metal)
disc(stand,3,9,121,metal,30,0);box(stand,26,0,83,16,9,8,rubber)
lathe('Tube',stand,[(1,10),(9,12),(16,19),(18,28),(18,123),(20,125),(20,128),(16,128),(16,29),(14,21),(8,15),(1,13)],g)
lathe('Lime',stand,[(1,14),(9,16),(15.6,24),(15.6,81),(1,81)],water)
disc(stand,19,84,6,green)
box(p,-75,-60,12,80,6,23,ink,2);label(p,'CaCO3 + HCl',-75,-63.2,12,9,white)
box(p,77,-60,12,78,6,23,ink,2);label(p,'Ca(OH)2',77,-63.2,12,10,white)
ball(p,'Bubble',0,0,0,1,white)
p=station('battery',750)
for sign,plate,liquid,tag,n in [(-1,metal,water,'Zn','Black'),(1,copper,cyan,'Cu','Red')]:
 x=83*sign
 cell=pos(group('Cell',p),x,0,1)
 lathe('HalfCell',cell,[(1,0),(40,0),(42,3),(42,80),(44,82),(44,84),(40,84),(39,4),(1,4)],g)
 disc(cell,38.9,4,52,liquid)
 box(cell,16*sign,0,65,26,5,104,plate,1)
 label(cell,tag,16*sign,-3,99,11,white)
 box(cell,0,-41,23,50,5,19,ink,2);label(cell,tag+'SO4',0,-44,23,10,white)
 lead=group(n,p)
 wire(lead,'Lead',[(x+16*sign,0,117),(x+25*sign,0,145),(90*sign,8,163),(58*sign,8,159),(44*sign,8,141)],rubber if sign<0 else red,2.35)
 box(lead,99*sign,0,118,17,10,12,rubber if sign<0 else red,1)
bridge=group('SaltBridge',p)
wire(bridge,'Bridge',[(-64,0,33),(-64,0,86),(-52,0,95),(52,0,95),(64,0,86),(64,0,33)],white,5)
for x in [-64,64]:disc(bridge,5.5,38,7,green,x,0)
box(p,0,29,70,10,10,140,metal);box(p,0,7,140,86,24,49,ink,6)
box(p,0,-5,140,78,3,36,green,3)
for x in [-44,44]:box(p,x,7,140,6,9,10,red if x>0 else rubber,2)
label(bridge,'KNO3',0,-6,95,7,ink)
B.context.object.name='BridgeText'
B.ops.object.select_all(action='SELECT')
B.ops.export_scene.gltf(filepath=out+'stations.glb',export_format='GLB',use_selection=True,export_apply=True,export_yup=True)
B.ops.wm.save_as_mainfile(filepath=out+'Stations.blend',compress=True)
