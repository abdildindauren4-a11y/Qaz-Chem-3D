import os,sys,glob,math,bpy as B
from mathutils import Vector as V
base=os.path.abspath('.')+'/'
D=B.data
def glb(name,objects):
 B.ops.object.select_all(action='DESELECT')
 for o in objects:o.hide_set(False);o.select_set(True)
 B.ops.export_scene.gltf(filepath=base+'public/studio/'+name+'.glb',use_selection=True,export_apply=True,export_yup=True,export_cameras=False,export_lights=False,export_animations=False)
def camera(s,pt,eye,filename,w=720,h=420,samples=4):
 s.render.engine='CYCLES';s.cycles.samples=samples;s.cycles.use_denoising=False;s.cycles.max_bounces=5;s.cycles.sample_clamp_indirect=2
 s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
 s.render.resolution_percentage=100;s.render.resolution_x=w;s.render.resolution_y=h
 s.render.image_settings.file_format='PNG'
 cam=s.camera;cam.location=eye;cam.rotation_euler=(V(pt)-V(eye)).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=base+filename+'.png';B.ops.render.render(write_still=True)
def rig(s,pt,scale):
 s.world=D.worlds.new('Daylight');s.world.color=(.45,.53,.62)
 B.ops.object.camera_add();s.camera=B.context.object;s.camera.data.lens=47;s.camera.data.clip_start=.003
 for x,y,z,p,a in [(-.28,-.24,.44,4,.33),(.18,.26,.35,6,.21),(.36,-.18,.16,1.6,.25)]:
  B.ops.object.light_add(type='AREA',location=V(pt)+V((x,y,z))*scale)
  l=B.context.object;l.data.energy=p*scale**2;l.data.shape='RECTANGLE';l.data.size=a*scale;l.data.size_y=.39*scale;l.rotation_euler=(V(pt)-l.location).to_track_quat('-Z','Y').to_euler()
if 'room' in sys.argv:
 B.ops.wm.read_factory_settings(use_empty=True)
 B.ops.import_scene.gltf(filepath=base+'public/models/chemlab_room.glb')
 s=B.context.scene
 for m in D.materials:
  if not m.use_nodes:continue
  p=m.node_tree.nodes.get('Principled BSDF')
  if not p:continue
  if 'Counter' in m.name or 'Black' in m.name or 'Epoxy' in m.name:p.inputs['Base Color'].default_value=(.41,.52,.55,1)
  if 'Glass' in m.name:p.inputs['Roughness'].default_value=.12
 for o in s.objects:
  if o.name.startswith(('Station_Flame','Station_Analytical','Station_Electrochem')):
   for a in o.children_recursive:a.hide_render=True
 rig(s,(0,0,1),5)
 s.camera.data.lens=33;s.camera.data.dof.use_dof=True;s.camera.data.dof.focus_distance=.66;s.camera.data.dof.aperture_fstop=1.4
 camera(s,(0,-.49,1.04),(0,-1.11,1.2),'Room',1500,920,10)
 B.ops.wm.save_as_mainfile(filepath=base+'RoomStudio.blend',compress=True)
elif 'tools' in sys.argv:
 import json
 audit={}
 for f in sorted(glob.glob(base+'public/models/apparatus/*.glb')):
  B.ops.wm.read_factory_settings(use_empty=True);B.ops.import_scene.gltf(filepath=f)
  scene=B.context.scene;scene.unit_settings.system='METRIC'
  name=os.path.basename(f)[:-4]
  for o in scene.objects:
   if o.type!='MESH':continue
   mat=o.active_material
   if not mat or not mat.use_nodes:continue
   sh=mat.node_tree.nodes.get('Principled BSDF')
   if not sh:continue
   if mat.name.startswith(('GLASS','LIQ')):
    sh.inputs['Roughness'].default_value=.095
    sh.inputs['IOR'].default_value=1.47 if mat.name.startswith('GLASS') else 1.333
   elif any(a in mat.name.lower() for a in ['steel','brass','chrome','copper','alum','metal']):
    sh.inputs['Roughness'].default_value=.245;sh.inputs['Metallic'].default_value=.86
   elif 'LCD' not in mat.name:sh.inputs['Roughness'].default_value=.36
   if len(o.data.polygons)<=80 and min(o.dimensions)>.001:
    mod=o.modifiers.new('Micro chamfer','BEVEL');mod.width=.00028;mod.segments=3;mod.limit_method='ANGLE'
  audit[name]=[o.name for o in scene.objects]
  glb(name,list(scene.objects))
 open(base+'tools.json','w').write(json.dumps(audit))
else:
 B.ops.wm.open_mainfile(filepath=base+'Stations.blend')
 S=B.context.scene
 exec('from math import *')
 exec("def mat"+open("scripts/q3.py").read().split("def mat")[1].split("g=mat")[0])
 exec(open('scripts/q3.py').read().split('def group')[1].split('bench=group')[0].join(['def group','']))
 g,water,metal,white,rubber,green,ink=[D.materials[n] for n in ('Glass','Fluid','Steel','Porcelain','Rubber','Enamel','Ink')]
 battery=D.objects['battery']
 for k,n in [(-1,'Black'),(1,'Red')]:
  lead=D.objects[n]
  for j in range(4):box(lead,k*99,0,124+j*1.6,7.2,7.2,.75,rubber, .27)
  box(lead,k*99,-.1,111,12,8,6,metal,1)
  for j in [-1,1]:
   box(lead,k*99,j*3.1,105,9,1.5,10,metal,.45)
  for j in range(1,11):
   box(D.objects['Cell' if k<0 else 'Cell.001'],-14, -39.7,6+j*6.6,7 if j%2 else 4,.55,.51,ink,0)
  for j in [-1,1]:
   disc(battery,2.3,1,1,metal,141*k,67*j)
   box(battery,141*k,67*j,2,2.8,.46,.12,ink,0)
  label(battery,'-' if k<0 else '+',k*34,-7.25,140,6,white)
 label(battery,'Q C   /   E - 1',0,-5.2,161,3,white)
 for name in ['battery','weigh','gasrig']:
  p=D.objects[name]
  for a in [-1,1]:
   for b in [-1,1]:disc(p,8,-13,3,rubber,127*a,59*b)
  for x in range(-6,7):box(p,x*4,-82,-5,1,1,4,rubber,.4)
 for n in ['Cell','Cell.001']:
  p=D.objects[n]
  for o in list(p.children):
   if o.name.startswith('Ring'):o.name='Anolyte' if n=='Cell' else 'Catholyte'
   if o.name.startswith('Part') and o.dimensions.z>.09:o.name='ZincPlate' if n=='Cell' else 'CopperPlate'
 # glTF imports the complete assembled geometry, preserving pivots
 B.ops.import_scene.gltf(filepath=base+'public/q3/apparatus.glb')
 extra=group('Accessories')
 bottle=group('PourBottle',extra);bottle.location=V((1.1,0,0))
 lathe('BottleGlass',bottle,[(1,0),(24,0),(26,3),(26,61),(25.5,64),(24,66),(12,74),(10,77),(10,90),(11,90),(11,92),(8,92),(8,77),(23.7,64),(23.7,3),(1,3)],g)
 lathe('StockFluid',bottle,[(1,0),(23,0),(23,48),(1,48)],water,(0,0,3))
 disc(bottle,26.2,20,29,white);disc(bottle,26.4,46,4,green)
 for j in [78,81,84,87]:disc(bottle,10.6,j,1,metal)
 label(bottle,'Q C',0,-26.5,33,7,ink)
 rod=group('MeterProbe',extra);rod.location.x=1.2
 for r,z,h,a in [(3,0,76,metal),(6,75,38,white),(6.2,110,5,green),(5.5,115,4,rubber)]:disc(rod,r,z,h,a)
 ball(rod,'Tip',0,0,0,3,g)
 flask=group('Measuring',extra);flask.location.x=1.3
 lathe('Receiver',flask,[(1,0),(23,0),(28,3),(32,11),(32,22),(29,33),(20,44),(8,54),(7,62),(7,108),(8,108),(8,110),(5.8,110),(5.8,59),(6.8,54),(18,43),(28,32),(30,21),(30,11),(27,4),(22,2),(1,2)],g)
 label(flask,'100 mL',0,-32,19,6,ink)
 lathe('Mark100',flask,[(6.99,0),(7.15,0),(7.15,.65),(6.99,.65)],green,(0,0,81))
 tester=group('Tester',extra);tester.location.x=1.66
 box(tester,0,0,-6,301,172,12,green,5);box(tester,0,0,0,299,171,4,white,2)
 for sign in [-1,1]:
  box(tester,sign*56,-26,12,32,48,19,ink,3)
  box(tester,sign*56,-26,24,28,36,7,metal,2)
  disc(tester,6,27,4,metal,sign*62,-35)
  box(tester,sign*62,-35,31,7,1,.7,rubber,0)
 box(tester,-77,42,23,103,57,42,ink,6)
 box(tester,-77,13,23,84,4,30,rubber,2)
 label(tester,'3 V   DC',-77,10.8,24,11,white)
 for i in range(6):box(tester,-115+i*7,39,44,2,30,1,rubber,.4)
 disc(tester,30,2,10,ink,71,43)
 for z in range(12,32,4):disc(tester,17,z,4,metal,71,43)
 ball(tester,'Lamp',71,43,51,25,g)
 for i,(x,y,x1,y1,a) in enumerate([(-116,33,-66,-27,rubber),(-39,45,53,45,green),(84,46,68,-28,D.materials['Red'])]):
  d=D.curves.new('Line','CURVE');d.dimensions='3D';d.bevel_depth=.003;d.bevel_resolution=3
  curve=d.splines.new('BEZIER');curve.bezier_points.add(2)
  for pt,co in zip(curve.bezier_points,[(x,y,14 if i==2 else 31),((x+x1)/2+(-57 if i==0 else 50 if i==2 else 0),65 if i==1 else 6,43),(x1,y1,14)]):
   pt.co=V(co)*.001;pt.handle_left_type=pt.handle_right_type='AUTO'
  o=D.objects.new('Cable',d);S.collection.objects.link(o);put(o,'Cable',tester,(0,0,0),a)
 for n,c in [('Graphite',rubber),('CuStrip',D.materials['Copper']),('Sulfur',mat('Sulfur',(.96,.66,.024),0,.46))]:
  box(tester,0,-21,32,113,23,9,c,1.5).name=n
 box(tester,0,-66,3,106,23,4,ink,2)
 label(tester,'Q C    03',0,-86,-5,5,white)
 sel=[]
 for n in ['Tester','weigh','gasrig','battery','PourBottle','MeterProbe','Measuring','Vessel','Pipette']:
  a=D.objects[n];sel.extend([a,*a.children_recursive])
 glb('instruments',sel)
 S.unit_settings.system='METRIC';S['notes']='QazChem. Illustrative scale in metres. Nominal vessels. Calibration computed in web app.'
 rig(S,(.75,0,.07),1)
 B.ops.wm.save_as_mainfile(filepath=base+'Workbench.blend',compress=True)
 B.ops.wm.open_mainfile(filepath=base+'Workbench.blend')
 for j,eye in enumerate([(.75,-.48,.23),(1.08,-.4,.25),(.75,.49,.2)]):camera(B.context.scene,(.75,0,.076),eye,'QA'+str(j),600,360,6)
