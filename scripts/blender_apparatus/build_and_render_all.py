import os, sys, math
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from core import clean, coll, mat
from textures import build_all_textures
from models_glassware import (build_erlenmeyer, build_beaker, build_burette,
                              build_volumetric, build_test_tube_rack, build_ghs_bottles)
from models_apparatus import (build_bunsen, build_liebig, build_daniell,
                              build_balance, build_ph_meter, build_kipps)
from models_advanced import (build_hoffmann, build_soxhlet, build_sep_funnel,
                             build_buchner, build_calorimeter, build_centrifuge,
                             build_spectrophotometer, build_rotavap, build_dewar,
                             build_porcelain_set)

GLB_DIR = '/home/antigravity/chemlab_3d/public/models/apparatus'
REN_DIR = '/home/antigravity/chemlab_3d/public/models/apparatus/renders'
ART_DIR = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/d0b7027a-7308-48b5-9b2f-4ccb233abd28'
os.makedirs(GLB_DIR, exist_ok=True)
os.makedirs(REN_DIR, exist_ok=True)

ASSETS = [
    ('erlenmeyer_250ml', build_erlenmeyer, (-32, 18)),
    ('beaker_400ml', build_beaker, (-28, 20)),
    ('burette_50ml', build_burette, (-26, 14)),
    ('volumetric_flask_250ml', build_volumetric, (-30, 17)),
    ('test_tube_rack', build_test_tube_rack, (-24, 20)),
    ('ghs_reagent_bottles', build_ghs_bottles, (-22, 18)),
    ('bunsen_burner', build_bunsen, (-30, 18)),
    ('liebig_distillation', build_liebig, (-22, 17)),
    ('daniell_cell', build_daniell, (-24, 21)),
    ('analytical_balance', build_balance, (-26, 20)),
    ('ph_meter', build_ph_meter, (-25, 20)),
    ('kipps_apparatus', build_kipps, (-28, 17)),
    ('hoffmann_voltameter', build_hoffmann, (-24, 16)),
    ('soxhlet_extractor', build_soxhlet, (-26, 16)),
    ('separatory_funnel_500ml', build_sep_funnel, (-28, 18)),
    ('buchner_vacuum_filtration', build_buchner, (-26, 22)),
    ('bomb_calorimeter', build_calorimeter, (-25, 21)),
    ('lab_centrifuge', build_centrifuge, (-24, 23)),
    ('uv_vis_spectrophotometer', build_spectrophotometer, (-22, 22)),
    ('rotary_evaporator', build_rotavap, (-24, 18)),
    ('dewar_liquid_nitrogen', build_dewar, (-28, 19)),
    ('mortar_pestle_crucible_set', build_porcelain_set, (-26, 24)),
]

def _bounds(objs):
    mn = Vector((1e9, 1e9, 1e9)); mx = Vector((-1e9, -1e9, -1e9))
    deps = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        if o.type != 'MESH': continue
        eo = o.evaluated_get(deps)
        for c in eo.bound_box:
            w = eo.matrix_world @ Vector(c)
            for i in range(3):
                mn[i] = min(mn[i], w[i]); mx[i] = max(mx[i], w[i])
    return mn, mx

def setup_studio(mn, mx, az_deg=-28, el_deg=19, w=800, h=600, samples=28):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.018
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.filter_glossy = 0.65
    sc.cycles.sample_clamp_direct = 8.0
    sc.cycles.sample_clamp_indirect = 2.8
    sc.cycles.max_bounces = 5
    sc.cycles.transmission_bounces = 5
    sc.cycles.glossy_bounces = 3
    sc.cycles.transparent_max_bounces = 4
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100
    try: sc.view_settings.view_transform = 'AgX'
    except Exception: sc.view_settings.view_transform = 'Filmic'
    sc.view_settings.exposure = 0.30

    # World HDRI
    wd = bpy.data.worlds.new('StudioWorld'); sc.world = wd; wd.use_nodes = True
    nt = wd.node_tree; nt.nodes.clear()
    bg = nt.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = 1.05
    out = nt.nodes.new('ShaderNodeOutputWorld')
    hdri = '/usr/share/blender/datafiles/studiolights/world/studio.exr'
    if os.path.exists(hdri):
        env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(hdri)
        nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    else:
        bg.inputs['Color'].default_value = (0.18, 0.22, 0.28, 1)
    nt.links.new(bg.outputs['Background'], out.inputs['Surface'])

    ctr = (mn + mx) * 0.5
    span = max((mx - mn).x, (mx - mn).y, (mx - mn).z, 0.08)

    # Wide seamless dark lab epoxy tabletop + backdrop wall
    bench_m = mat('MAT_LabEpoxy', (0.048, 0.060, 0.082), 0.08, 0.28, coat=0.25)
    bpy.ops.mesh.primitive_cylinder_add(radius=span * 14.0, depth=0.02, location=(ctr.x, ctr.y, mn.z - 0.0102), vertices=64)
    fl = bpy.context.active_object; fl.name = 'Studio_Bench'; fl.data.materials.append(bench_m)
    bpy.ops.mesh.primitive_plane_add(size=span * 24.0, location=(ctr.x, ctr.y + span * 5.5, ctr.z + span * 4.0), rotation=(math.pi / 2, 0, 0))
    wl = bpy.context.active_object; wl.name = 'Studio_BackWall'
    wl.data.materials.append(mat('MAT_LabWall', (0.035, 0.045, 0.065), 0.0, 0.65))

    # 3-point laboratory area lights
    def _area(nm, loc, energy, sz, col=(1, 1, 1)):
        ld = bpy.data.lights.new(nm, 'AREA'); ld.energy = energy; ld.size = sz; ld.color = col
        lo = bpy.data.objects.new(nm, ld); sc.collection.objects.link(lo); lo.location = loc
        d = (ctr - Vector(loc)).normalized()
        lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = d.to_track_quat('-Z', 'Y')
    _area('Key_Light', (ctr.x - span * 1.9, ctr.y - span * 2.1, ctr.z + span * 2.2), 26 * (span / 0.22) ** 2, span * 2.2, (1.0, 0.98, 0.95))
    _area('Rim_Light', (ctr.x + span * 2.0, ctr.y + span * 1.6, ctr.z + span * 1.7), 30 * (span / 0.22) ** 2, span * 1.8, (0.76, 0.90, 1.0))
    _area('Fill_Top', (ctr.x + span * 0.4, ctr.y - span * 1.8, ctr.z + span * 2.6), 16 * (span / 0.22) ** 2, span * 2.6, (0.92, 0.96, 1.0))

    # Framed level camera
    cd = bpy.data.cameras.new('StudioCam'); cd.lens = 58
    cam = bpy.data.objects.new('StudioCam', cd); sc.collection.objects.link(cam); sc.camera = cam
    dist = span * 2.45
    az, el = math.radians(az_deg), math.radians(el_deg)
    cam.location = (ctr.x + dist * math.sin(az) * math.cos(el),
                    ctr.y - dist * math.cos(az) * math.cos(el),
                    ctr.z + dist * math.sin(el))
    d = (ctr - cam.location).normalized()
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = d.to_track_quat('-Z', 'Y')

def run():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    glb_only = '--glb-only' in args
    force = '--force' in args
    flt = set(a for a in args if not a.startswith('--'))
    for slug, fn, (az, el) in ASSETS:
        if flt and slug not in flt: continue
        glb_path = os.path.join(GLB_DIR, f'{slug}.glb')
        out_png = os.path.join(REN_DIR, f'{slug}.png')
        if not force and not glb_only and os.path.exists(glb_path) and os.path.exists(out_png) and os.path.getsize(out_png) > 10000:
            print(f'[SKIP] {slug} already done', flush=True)
            continue
        clean()
        tex = build_all_textures()
        fn(tex)
        objs = list(coll().objects)
        mn, mx = _bounds(objs)
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=glb_path,
            use_selection=True,
            export_format='GLB',
            export_yup=True,
            export_apply=True,
            export_materials='EXPORT',
        )
        if glb_only:
            print(f'[GLB] {slug}: {os.path.getsize(glb_path)//1024} KB', flush=True)
            continue
        setup_studio(mn, mx, az, el, w=800, h=600, samples=22)
        bpy.context.scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f'[OK] {slug}: {os.path.getsize(glb_path)//1024} KB GLB + render saved', flush=True)

if __name__ == '__main__':
    run()
