import os, math
import bpy
from mathutils import Vector, Euler

ART_DIR = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/d0b7027a-7308-48b5-9b2f-4ccb233abd28'
PUB = '/home/antigravity/chemlab_3d/public/models'


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)

    sc = bpy.context.scene

    # 1. Import 3D Chemistry Laboratory Room
    bpy.ops.import_scene.gltf(filepath=f'{PUB}/chemlab_room.glb')

    # 2. Import Standalone PBR Apparatus on Central & Rear Benches
    extras = [
        (f'{PUB}/apparatus/uv_vis_spectrophotometer.glb', (0.02, -0.44, 0.932), 0.95),
        (f'{PUB}/apparatus/burette_50ml.glb', (-1.16, -0.48, 0.932), 0.95),
        (f'{PUB}/apparatus/kipps_apparatus.glb', (-1.92, 2.36, 0.932), 0.95),
        (f'{PUB}/apparatus/ghs_reagent_bottles.glb', (-1.64, 2.36, 0.932), 0.92),
    ]
    for path, loc, scl in extras:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=path)
        added = [o for o in bpy.data.objects if o not in before]
        rt = bpy.data.objects.new('AppRoot', None)
        sc.collection.objects.link(rt)
        rt.location = loc
        rt.scale = (scl, scl, scl)
        for o in added:
            if o.parent is None:
                o.parent = rt

    # 3. Import Rigged v4 Chemist Character standing in front of Titration & UV-Vis Bench!
    before_c = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{PUB}/apparatus/lab_chemist_character.glb')
    c_added = [o for o in bpy.data.objects if o not in before_c]
    arm = next(o for o in c_added if o.type == 'ARMATURE')
    for o in c_added:
        if 'Lens' in o.name:
            o.visible_shadow = False

    c_root = bpy.data.objects.new('ChemistLabRoot', None)
    sc.collection.objects.link(c_root)
    # Stand beside Titration/Bunsen bench turned +48 deg INTO the shot toward bench & camera!
    c_root.location = (-1.66, -0.96, 0.0)
    c_root.rotation_euler = Euler((0, 0, math.radians(48.0)))
    for o in c_added:
        if o.parent is None:
            o.parent = c_root

    swirl_act = next((a for a in bpy.data.actions if 'Swirl_And_Pour' in a.name), None)
    if swirl_act:
        arm.animation_data_create()
        arm.animation_data.action = swirl_act
        sc.frame_set(22)
    bpy.context.view_layer.update()

    pb = arm.pose.bones
    bf1 = 'finger3_1_R' if 'finger3_1_R' in pb else 'finger3-1.R'
    bf2 = 'finger3_2_R' if 'finger3_2_R' in pb else 'finger3-2.R'
    grip_w = 0.5 * ((arm.matrix_world @ pb[bf1].head) + (arm.matrix_world @ pb[bf2].tail))

    before_f = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{PUB}/apparatus/erlenmeyer_250ml.glb')
    f_added = [o for o in bpy.data.objects if o not in before_f]
    fl_rt = bpy.data.objects.new('InLabHeldFlask', None)
    sc.collection.objects.link(fl_rt)
    fwd_vec = c_root.matrix_world.to_3x3() @ Vector((0.015, -0.012, 0.0))
    fl_rt.location = grip_w + Vector((fwd_vec.x, fwd_vec.y, -0.118))
    fl_rt.rotation_euler = Euler((math.radians(6), math.radians(-5), c_root.rotation_euler.z))
    for fo in f_added:
        if fo.parent is None:
            fo.parent = fl_rt

    # Configure Crisp Laboratory Lighting + Cycles
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 36
    sc.cycles.use_denoising = False
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.022
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.filter_glossy = 0.65
    sc.cycles.sample_clamp_indirect = 2.4
    sc.cycles.max_bounces = 8
    sc.cycles.transmission_bounces = 8
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 720
    try:
        sc.view_settings.view_transform = 'AgX'
    except Exception:
        sc.view_settings.view_transform = 'Filmic'
    sc.view_settings.exposure = -0.22

    wd = bpy.data.worlds.new('LabWorld')
    sc.world = wd
    wd.use_nodes = True
    nt = wd.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 0.62
    out = nt.nodes.new('ShaderNodeOutputWorld')
    hdri = '/usr/share/blender/datafiles/studiolights/world/interior.exr'
    if not os.path.exists(hdri):
        hdri = '/usr/share/blender/datafiles/studiolights/world/studio.exr'
    if os.path.exists(hdri):
        env = nt.nodes.new('ShaderNodeTexEnvironment')
        env.image = bpy.data.images.load(hdri)
        nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    nt.links.new(bg.outputs['Background'], out.inputs['Surface'])

    def _lgt(nm, loc, tgt, en, sz, col=(1, 1, 1)):
        ld = bpy.data.lights.new(nm, 'AREA')
        ld.energy = en
        ld.size = sz
        ld.color = col
        lo = bpy.data.objects.new(nm, ld)
        sc.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_mode = 'QUATERNION'
        lo.rotation_quaternion = (Vector(tgt) - Vector(loc)).normalized().to_track_quat('-Z', 'Y')

    _lgt('LabOverhead1', (-1.0, -2.2, 2.75), (-1.1, -0.8, 1.25), 115, 2.2, (1.0, 0.97, 0.94))
    _lgt('LabOverhead2', (1.2, 0.8, 2.75), (0.0, 0.4, 1.15), 105, 2.4, (0.94, 0.97, 1.0))
    _lgt('WindowKey', (-2.6, -2.6, 1.85), (-1.4, -1.0, 1.42), 75, 1.8, (0.88, 0.95, 1.0))

    cd = bpy.data.cameras.new('CamInLab')
    cd.lens = 40
    cam = bpy.data.objects.new('CamInLab', cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.location = (-0.42, -2.92, 1.48)
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = (Vector((-1.18, -0.78, 1.24)) - cam.location).normalized().to_track_quat('-Z', 'Y')

    out_path = os.path.join(ART_DIR, 'chemist_in_3d_lab_render.png')
    sc.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print('[OK-INLAB] Saved', out_path, flush=True)


if __name__ == '__main__':
    main()
