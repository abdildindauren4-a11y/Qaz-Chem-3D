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
S['notes']='Q3 teaching models. Apparatus proportions approximate. Molecular models enlarged.'
random.seed(27)
gold=mat('Brass',(.95,.53,.12),.61);orange=mat('Orange',(.96,.28,.02));dark=mat('Carbon',(.025,.037,.05));rust=mat('Oxide',(.45,.087,.014),0,.75)
def sign(p,x,y,z,w,t):
 box(p,x,y,z,w,4,20,ink,2);label(p,t,x,y-2.2,z,9,white)
def screen(p,x,y,z,w,h):
 box(p,x,y,z,w+8,9,h+8,ink,4);box(p,x,y-4.6,z,w,1,h,dark,1)
def cyl(p,n,a,b,r,ma):
 v=V(b)-V(a);o=disc(p,r,0,v.length,ma);o.name=n;o.location=V(a)*.001;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
def vial(p,x):
 lathe('Tube',p,[(1,6),(11,9),(17,17),(18,26),(18,119),(20,120),(20,123),(16,123),(16,25),(15,18),(9,11),(1,9)],g,(x,0,0),N=48)
 disc(p,24,1,6,ink,x);disc(p,22,7,3,metal,x)
def fluid(p,x,z=68):
 return lathe('Aqua',p,[(1,10),(10,12),(15.65,20),(15.65,z),(1,z)],water,(x,0,0),N=48)
p=station('isotopes',0)
box(p,0,15,73,255,45,144,white,9);box(p,0,-10,74,244,10,131,ink,5)
for i in range(6):
 box(p,0,-15.6,27+18*i,216,1,.4,clay,0)
 label(p,str(i*20),-113,-16.1,27+18*i,5,white)
for x,name,c in [(-53,'LightCl',green),(53,'HeavyCl',orange)]:
 box(p,x,-21,72,38,8,90,c,2).name=name
 label(p,'35 Cl' if x<0 else '37 Cl',x,-16,17,9,white)
box(p,0,-38,7,259,41,13,green,4)
for x,c in [(-80,green),(80,orange)]:
 disc(p,15,14,5,metal,x,-38);disc(p,13,19,5,c,x,-38).name='ButtonA' if x<0 else 'ButtonB'
sign(p,0,-57,13,96,'Cl  /  %')
p=station('soluble',375)
box(p,-33,0,20,174,124,39,white,7);box(p,-33,-61,20,162,7,31,ink,3)
disc(p,59,39,8,metal,-33);disc(p,54,47,3,rubber,-33)
for x in [-95,29]:
 cyl(p,'Dial',(x,-63,20),(x,-75,20),12,green);cyl(p,'Mark',(x,-75,27),(x,-76,27),1.5,white)
lathe('Beaker',p,[(1,0),(39,0),(42,3),(42,94),(44,96),(44,99),(40,99),(39,4),(1,4)],g,(-33,0,50))
disc(p,38.8,54,55,water,-33)
for i in range(7):box(p,-33,-42,65+i*11,12 if i%2==0 else 6,.5,.8,ink,0)
bed=pos(group('SaltBed',p),-33,0,55)
for i in range(85):
 a=i*2.4;r=32*sqrt(random.random());o=box(bed,r*cos(a),r*sin(a),random.random()*9+3,6,6,8,salt,.35);o.rotation_euler=(a,a*2,a/3)
disc(p,24,0,6,ink,95);disc(p,2.6,6,161,metal,95)
box(p,44,0,156,111,10,8,metal,2);disc(p,2.2,74,93,metal,-5)
box(p,94,0,153,16,14,18,green,2)
sign(p,96,-27,18,67,'KNO3')
p=station('solar',750)
panel=pos(group('Silicon',p),0,0,75)
box(panel,0,0,0,144,8,105,metal,3)
for i in range(4):
 for j in range(3):
  x=-51+i*34;z=-34+j*34
  box(panel,x,-4,z,33,2,33,blue,1)
  for k in range(5):box(panel,x-12+6*k,-5.1,z,.38,.3,32,clay,0)
for x in [-76,76]:
 box(p,x,0,39,6,10,77,metal);disc(p,17,1,5,ink,x);cyl(p,'Hinge',(x-5,0,75),(x+5,0,75),7,green)
box(p,0,-46,21,113,35,41,green,5);screen(p,0,-64,21,91,24)
for s in [-1,1]:wire(p,'Wire',[(s*58,2,53),(s*83,-15,32),(s*86,-39,13),(s*50,-45,16)],red if s==1 else rubber,2)
for i in range(3):
 cyl(p,'Beam'+str(i),(-145,-9,110+i*21),(-93,-9,90+i*21),1.6,gold)
p=station('isomer',1125)
for branched in [0,1]:
 rack=pos(group('Fork' if branched else 'Chain',p),0,0,83)
 if branched:
  coords=[(0,0,0),(-51,-17,-18),(51,-17,-18),(0,56,0)]
 else:coords=[(-84,0,-20),(-28,0,20),(28,0,-20),(84,0,20)]
 links=[(0,1),(0,2),(0,3)] if branched else [(0,1),(1,2),(2,3)]
 for i,j in links:cyl(rack,'CC',coords[i],coords[j],4,metal)
 for i,v in enumerate(coords):
  a=V(v);ball(rack,'Carbon',*a,16,dark)
  nbr=[(V(coords[u if v1==i else v1])-a).normalized() for u,v1 in links if i in (u,v1)]
  axis=-sum(nbr,V()).normalized()
  if len(nbr)==3:dirs=[axis]
  elif len(nbr)==2:
   perp=nbr[0].cross(nbr[1]).normalized();dirs=[axis*.577+perp*j*.816 for j in [-1,1]]
  else:
   u=axis.orthogonal().normalized();w=axis.cross(u);dirs=[axis/3+(u*cos(t)+w*sin(t))*.943 for t in [.2,2.2944,4.38879]]
  for d in dirs:
   b=a+d*37;ball(rack,'Hydrogen',*b,9,white);cyl(rack,'CH',a,b,2.6,metal)
sign(p,0,-56,14,88,'C4H10')
p=station('rusting',1500)
for i,(x,name) in enumerate([(-90,'DRY'),(0,'H2O'),(90,'NaCl')]):
 vial(p,x);sign(p,x,-40,14,66,name)
 if i:fluid(p,x)
 else:
  disc(p,17,118,12,rubber,x)
  for j in range(14):ball(p,'Dry',x+10*cos(j),8*sin(j),17+j*.65,3,white)
 disc(p,3.4,26,71,metal,x);disc(p,8,97,3,metal,x)
 spots=pos(group('Oxide'+str(i),p),x,0,65)
 for j in range(22):
  a=j*2.4;ball(spots,'Rust',3*cos(a),3*sin(a),random.uniform(-30,23),random.uniform(1.8,3.8),rust)
p=station('spectra',1875)
box(p,0,0,17,273,110,34,white,7)
box(p,24,10,90,206,39,123,green,7)
screen(p,24,-12,93,187,99)
for x,c in [(-106,orange),(-36,green),(36,blue)]:
 disc(p,14,34,4,metal,x,-33);disc(p,12,38,6,c,x,-33).name='Sample'+str(int((x+106)/70))
disc(p,17,35,58,metal,-106,15);disc(p,20,93,22,ink,-106,15)
sign(p,0,-55,17,98,'IR  /  cm-1')
p=station('cleaning',2250)
for i,(x,name) in enumerate([(-90,'A'),(0,'B'),(90,'C')]):
 vial(p,x);fluid(p,x);sign(p,x,-40,14,54,name)
 strip=pos(group('Test'+str(i),p),x,0,137)
 box(strip,0,0,0,13,1,57,white);box(strip,0,-1,-17,13,1,19,white).name='Tint'+str(i)
 box(strip,0,0,24,15,5,10,green)
B.ops.object.select_all(action='SELECT')
B.ops.export_scene.gltf(filepath=out+'topics.glb',export_format='GLB',use_selection=True,export_apply=True,export_yup=True)
B.ops.wm.save_as_mainfile(filepath=out+'Topics.blend',compress=True)
