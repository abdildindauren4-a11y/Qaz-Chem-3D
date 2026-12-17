import bpy as b,math
from mathutils import Vector
s=b.context.scene;d=b.data
for n in ['Vessel','Pipette','Tools']:
 for o in d.objects[n].children_recursive:o.hide_render=True
cam=s.camera
cam.location=(0,-.316,.157);cam.rotation_euler=(Vector((0,0,.081))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=24;cam.data.lens=24/(2*math.tan(math.radians(36.6/2)))
cam.data.dof.use_dof=True;cam.data.dof.focus_distance=.324;cam.data.dof.aperture_fstop=2.5
s.render.resolution_x=2160;s.render.resolution_y=900;s.cycles.samples=8;s.cycles.max_bounces=3;s.cycles.sample_clamp_indirect=1.8
s.render.filepath='//baked.png'
s.view_settings.look='AgX - Medium High Contrast'
for o in s.objects:
 if o.type=='LIGHT':o.data.energy*=.78
s.world.color=(.28,.36,.39)
b.ops.render.render(write_still=True)
