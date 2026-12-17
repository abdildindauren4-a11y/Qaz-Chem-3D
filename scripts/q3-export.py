import os
out=os.getenv("Q3_OUT","./")
import bpy as b
from mathutils import Vector
s=b.context.scene;d=b.data
s.camera.location=(0,-.316,.157);s.camera.rotation_euler=(Vector((0,0,.081))-s.camera.location).to_track_quat('-Z','Y').to_euler()
s.camera.data.sensor_fit='VERTICAL';s.camera.data.sensor_height=24;s.camera.data.lens=36.3
s.cycles.max_bounces=12;s.cycles.transmission_bounces=10
b.ops.object.select_all(action='DESELECT')
for name in ['Vessel','Pipette','Tools']:
 obj=d.objects[name];obj.select_set(True)
 for o in obj.children_recursive:o.hide_set(False);o.select_set(True)
b.ops.export_scene.gltf(filepath=out+'apparatus.glb',export_format='GLB',use_selection=True,export_apply=True,export_yup=True)
for o in d.objects['Tools'].children_recursive:o.hide_set(True)
b.ops.wm.save_as_mainfile(filepath=out+'Q3.blend',compress=True)
