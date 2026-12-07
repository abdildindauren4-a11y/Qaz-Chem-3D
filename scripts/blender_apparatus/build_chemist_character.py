import os, sys, json, math
import numpy as np
import bpy, bmesh
from mathutils import Vector, Euler, kdtree

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from core import clean, mat, tex_mat
from chemist_skin_and_textures import (
    load_morphed_mh,
    assign_head_cylindrical_uv_and_bake,
    build_fabric_and_hair_textures,
)

GLB_OUT = '/home/antigravity/chemlab_3d/public/models/apparatus/lab_chemist_character.glb'
REN_OUT = '/home/antigravity/chemlab_3d/public/models/apparatus/renders/lab_chemist_character.png'
ART_DIR = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/d0b7027a-7308-48b5-9b2f-4ccb233abd28'
MHSKEL = '/tmp/mh_repo/makehuman/data/rigs/default.mhskel'
MHW = '/tmp/mh_repo/makehuman/data/rigs/default_weights.mhw'
EYE_OBJ = '/tmp/mh_repo/makehuman/data/eyes/high-poly/high-poly.obj'


def build_submesh_from_faces(name, B, UV, face_list, material, col, uv_scale=1.0, filter_fn=None):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')
    v_map = {}
    orig_idx = []
    for f in face_list:
        pts = [B[vi] for vi, _ in f]
        if filter_fn and not filter_fn(pts, [vi for vi, _ in f]):
            continue
        bverts = []
        for vi, ti in f:
            if vi not in v_map:
                v_map[vi] = bm.verts.new(tuple(B[vi]))
                orig_idx.append(vi)
            bverts.append((v_map[vi], UV[ti] * uv_scale))
        try:
            bf = bm.faces.new([bv for bv, _ in bverts])
            for lp, (_, uv_co) in zip(bf.loops, bverts):
                lp[uv_layer].uv = (float(uv_co[0]), float(uv_co[1]))
        except ValueError:
            pass
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    col.objects.link(o)
    if material is not None:
        o.data.materials.append(material)
    return o, orig_idx


def displace_along_normals(obj, dist_fn):
    me = obj.data
    nrms = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, nrms):
        v.co += n * dist_fn(v.co)
    me.update()


def smooth_boundary_loops(obj, iterations=4, factor=0.55, z_snap_fn=None):
    """Smooths open mesh boundary edges so garment/hair hemlines have zero stair-stepping!"""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    for _ in range(iterations):
        moves = {}
        for v in bm.verts:
            if not v.is_boundary:
                continue
            b_nbrs = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
            if len(b_nbrs) >= 2:
                avg = sum((nb.co for nb in b_nbrs), Vector()) / len(b_nbrs)
                moves[v] = v.co.lerp(avg, factor)
        for v, new_co in moves.items():
            v.co = new_co
    if z_snap_fn:
        for v in bm.verts:
            if v.is_boundary:
                z_snap_fn(v.co)
    bm.normal_update()
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def add_solidify_and_subsurf(obj, thickness=0.0, subsurf=1, smooth_iters=0):
    bpy.context.view_layer.objects.active = obj
    if thickness > 0:
        md = obj.modifiers.new('Solid', 'SOLIDIFY')
        md.thickness = thickness
        md.offset = 1.0
        md.use_rim = True
        bpy.ops.object.modifier_apply(modifier=md.name)
    if smooth_iters > 0:
        sm = obj.modifiers.new('Sm', 'SMOOTH')
        sm.factor = 0.50
        sm.iterations = smooth_iters
        bpy.ops.object.modifier_apply(modifier=sm.name)
    if subsurf > 0:
        ms = obj.modifiers.new('Sub', 'SUBSURF')
        ms.levels = subsurf
        ms.render_levels = subsurf
        bpy.ops.object.modifier_apply(modifier=ms.name)
    for p in obj.data.polygons:
        p.use_smooth = True


def box_uv_world(obj, scale=6.0):
    me = obj.data
    uv = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n = p.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = {0: (1, 2), 1: (0, 2), 2: (0, 1)}[ax]
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (co[a] * scale, co[b] * scale)


def build_photoreal_eyes(B, groups, eye_tex_path, col):
    """
    Places MakeHuman high-poly anatomical eyeballs at exact 1-to-1 socket coordinates
    (aligning outer cornea apex BEFORE stripping the invisible cornea shell) so rich
    chestnut-brown irises, dark pupils & wet corneal clearcoat render with zero grey haze!
    """
    l_pts = B[list({vi for f in groups['helper-l-eye'] for vi, _ in f})]
    r_pts = B[list({vi for f in groups['helper-r-eye'] for vi, _ in f})]
    c_l = Vector(0.5 * (l_pts.min(0) + l_pts.max(0)))
    c_r = Vector(0.5 * (r_pts.min(0) + r_pts.max(0)))

    ev, euv, ef = [], [], []
    for ln in open(EYE_OBJ):
        if ln.startswith('v '):
            ev.append([float(x) for x in ln.split()[1:4]])
        elif ln.startswith('vt '):
            euv.append([float(x) for x in ln.split()[1:3]])
        elif ln.startswith('f '):
            ef.append([(int(t.split('/')[0]) - 1, int(t.split('/')[1]) - 1) for t in ln.split()[1:]])
    EV = np.array(ev, dtype=np.float64) * 0.106
    EB = np.column_stack([EV[:, 0], -EV[:, 2], EV[:, 1]])
    EUV = np.array(euv, dtype=np.float64)

    # Align each eyeball using its full cornea apex BEFORE filtering out the outer cornea shell!
    for mask, tgt_pts, tgt_c in [(EB[:, 0] > 0, l_pts, c_l), (EB[:, 0] <= 0, r_pts, c_r)]:
        sub = EB[mask]
        src_cx = 0.5 * (sub[:, 0].min() + sub[:, 0].max())
        src_cz = 0.5 * (sub[:, 2].min() + sub[:, 2].max())
        src_front_y = sub[:, 1].min()
        tgt_front_y = tgt_pts[:, 1].min() - 0.0012
        EB[mask] += np.array([tgt_c.x - src_cx, tgt_front_y - src_front_y, tgt_c.z - src_cz])

    # Keep only the inner high-poly iris + pupil + sclera shell (exclude outer cornea u>0.80, v<0.20)
    inner_ef = [f for f in ef if not all(EUV[ti, 0] > 0.80 and EUV[ti, 1] < 0.20 for _, ti in f)]

    eye_m = tex_mat('MAT_PhotorealEyes', eye_tex_path, rough=0.02, alpha=False)
    bsdf = eye_m.node_tree.nodes['Principled BSDF']
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = 1.0
        bsdf.inputs['Coat Roughness'].default_value = 0.005
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.85

    eyes_obj, _ = build_submesh_from_faces('Chemist_Eyes_HP', EB, EUV, inner_ef, eye_m, col)
    return eyes_obj, c_l, c_r, float(l_pts[:, 1].min())


def build_seamless_sculpted_hair(B, UV, groups, ey_z, hair_m, col):
    """
    Builds a tailored, layered Kazakh male haircut directly from scalp anatomy:
    - Covers crown, temples, sideburns in front of the ear, and tapered nape (zero gaps!)
    - Boundary loop smoothed & pinned flush (0.0mm) onto scalp skin (zero floating helmet edge!)
    - Interior rises into 18-22mm sculpted side-parted locks & swept natural fringe.
    """
    def is_scalp_face(pts, _):
        c = sum((Vector(p) for p in pts), Vector()) / len(pts)
        if c.z < ey_z - 0.064 or abs(c.x) > 0.125:
            return False
        # Exact ear exclusion box measured on morphed mesh: |x|>0.079, -0.060 <= y <= -0.025, z <= ey_z + 0.009
        if abs(c.x) > 0.079 and -0.060 <= c.y <= -0.025 and c.z <= ey_z + 0.009:
            return False
        forehead_hl = ey_z + 0.049 - 0.005 * math.cos(min(1.0, abs(c.x) / 0.082) * math.pi * 0.5)
        if c.y < -0.088:
            return c.z >= forehead_hl
        if c.y < -0.025:
            # Temples & neat sideburn taper in front of ear!
            if c.z >= ey_z + 0.009:
                return abs(c.x) > 0.062 or c.z >= forehead_hl
            return abs(c.x) > 0.072 and -0.082 <= c.y < -0.059 and c.z >= ey_z - 0.010
        # Back of head & nape
        return c.z >= ey_z - 0.060

    hair_obj, _ = build_submesh_from_faces('Chemist_Hair', B, UV, groups['body'], hair_m, col, filter_fn=is_scalp_face)

    # Snap coarse forehead & temple boundary vertices onto the smooth analytic hairline curve BEFORE subdividing!
    def snap_hairline(co):
        if co.y < -0.082 and co.z > ey_z + 0.032:
            co.z = ey_z + 0.049 - 0.005 * math.cos(min(1.0, abs(co.x) / 0.082) * math.pi * 0.5)

    smooth_boundary_loops(hair_obj, iterations=6, factor=0.65, z_snap_fn=snap_hairline)
    add_solidify_and_subsurf(hair_obj, thickness=0.0, subsurf=2, smooth_iters=1)
    smooth_boundary_loops(hair_obj, iterations=4, factor=0.55)

    bm = bmesh.new()
    bm.from_mesh(hair_obj.data)
    bm.verts.ensure_lookup_table()

    # Compute topological distance from boundary over 8 rings for ultra-gradual feathered hairline!
    dist_ring = {v.index: (0 if v.is_boundary else 99) for v in bm.verts}
    for step in range(1, 9):
        upd = []
        for v in bm.verts:
            if dist_ring[v.index] > step:
                if any(dist_ring[e.other_vert(v).index] == step - 1 for e in v.link_edges):
                    upd.append(v.index)
        for idx in upd:
            dist_ring[idx] = step

    ramp_lut = [0.0, 0.08, 0.20, 0.36, 0.54, 0.72, 0.86, 0.95, 1.0]
    for v in bm.verts:
        co = v.co
        r_step = dist_ring[v.index]
        rim_ramp = ramp_lut[min(8, r_step)]
        top_w = max(0.0, min(1.0, (co.z - (ey_z - 0.01)) / 0.115))
        nape_w = max(0.22, min(1.0, (co.z - (ey_z - 0.062)) / 0.065))
        front_quiff = max(0.0, (-co.y - 0.04) / 0.11) * top_w
        part_groove = -0.0050 * math.exp(-((co.x + 0.038) / 0.009) ** 2) * top_w
        locks = 0.0014 * math.sin(co.x * 95.0 + co.y * 35.0) * top_w * rim_ramp
        swept_x = 0.0040 * front_quiff * rim_ramp if co.x > -0.032 else -0.002 * front_quiff * rim_ramp

        disp = (0.0030 + 0.0145 * top_w + 0.0075 * front_quiff + part_groove + locks) * nape_w * rim_ramp
        v.co += v.normal * disp
        v.co.x += swept_x
        if r_step == 0:
            v.co -= v.normal * 0.0004

    bm.normal_update()
    bm.to_mesh(hair_obj.data)
    bm.free()
    for p in hair_obj.data.polygons:
        p.use_smooth = True
    box_uv_world(hair_obj, scale=5.5)
    return hair_obj


def build_tailored_collar_tie_and_lapels(ckd, shirt_m, tie_m, coat_m, btn_m, badge_m, chrome_m, col):
    """
    Constructs clean tailored menswear + lab coat details:
    - Turned-down Light-Blue Oxford Shirt Collar hugging the neck
    - Silk Academic Tie (knot + tapered blade tucked cleanly inside coat V-opening)
    - Continuous 3D Notched Lab Coat Lapels + Standing Back Collar + 4 Pearl Buttons + Kazakh ID Badge + Pen
    """
    extras = []

    def front_y(x, z, lift=0.004):
        co_hit, _, _ = ckd.find(Vector((x, -0.25, z)))
        return co_hit.y - lift

    # 1. Turned-Down Oxford Shirt Collar (hugs neck at z=1.485..1.522, covers shirt top edge 100%)
    bm_sc = bmesh.new()
    segs = 36
    r_in = []
    r_top = []
    r_out = []
    for k in range(segs + 1):
        # Angle from front-left (-155 deg) around back (0 deg) to front-right (+155 deg)
        ang = math.radians(-162.0 + 324.0 * k / segs)  # 0 = +Y (back), +-pi = -Y (front)
        sx = math.sin(ang)
        cy = math.cos(ang)
        rx = 0.068
        ry = 0.066
        yc_off = -0.018
        x0 = rx * sx
        y0 = yc_off + ry * cy
        frontness = max(0.0, -cy)
        # Inner band base
        v_in = bm_sc.verts.new((x0 * 0.98, y0 * 0.98, 1.486 - 0.014 * frontness))
        # Collar fold ridge
        v_tp = bm_sc.verts.new((x0 * 1.03, y0 * 1.02, 1.520 - 0.012 * frontness))
        # Turned-down outer collar leaf (forms crisp pointed collar tips in front!)
        point_drop = 0.022 * (max(0.0, abs(ang) - math.radians(115)) / math.radians(47)) ** 1.4
        spread = 1.14 + 0.08 * frontness
        v_ot = bm_sc.verts.new((x0 * spread, yc_off + (y0 - yc_off) * spread - 0.004 * frontness, 1.492 - 0.014 * frontness - point_drop))
        r_in.append(v_in)
        r_top.append(v_tp)
        r_out.append(v_ot)

    for k in range(segs):
        bm_sc.faces.new((r_in[k], r_in[k + 1], r_top[k + 1], r_top[k]))
        bm_sc.faces.new((r_top[k], r_top[k + 1], r_out[k + 1], r_out[k]))
    me_sc = bpy.data.meshes.new('Shirt_TurnedCollar')
    bm_sc.normal_update()
    bm_sc.to_mesh(me_sc)
    bm_sc.free()
    sc_o = bpy.data.objects.new('Shirt_TurnedCollar', me_sc)
    col.objects.link(sc_o)
    sc_o.data.materials.append(shirt_m)
    add_solidify_and_subsurf(sc_o, thickness=0.0018, subsurf=1)
    box_uv_world(sc_o, 10.0)
    extras.append((sc_o, 'TORSO'))

    # 2. Silk Academic Tie (Windsor knot at throat + sleek blade tucked into coat V-opening)
    bm_tie = bmesh.new()
    tie_prof = [
        # (z, half_width, thickness_lift)
        (1.486, 0.016, 0.010),  # knot top
        (1.464, 0.019, 0.012),  # knot widest
        (1.444, 0.011, 0.009),  # knot pinch
        (1.380, 0.018, 0.008),  # upper blade
        (1.300, 0.024, 0.007),  # mid blade
        (1.225, 0.027, 0.005),  # tucked behind coat button
    ]
    tie_rings = []
    for tz, hw, lift in tie_prof:
        # Sit just in front of inner shirt, strictly behind coat V-button!
        ty = front_y(0.0, min(1.35, tz), lift=0.0) + 0.010 - lift
        if tz > 1.42:
            ty = -0.092 - (1.49 - tz) * 0.35 - lift * 0.5
        r_vs = [
            bm_tie.verts.new((-hw, ty + 0.004, tz)),
            bm_tie.verts.new((-hw * 0.6, ty, tz)),
            bm_tie.verts.new((hw * 0.6, ty, tz)),
            bm_tie.verts.new((hw, ty + 0.004, tz)),
        ]
        tie_rings.append(r_vs)
    for a, b in zip(tie_rings[:-1], tie_rings[1:]):
        for j in range(3):
            bm_tie.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    me_tie = bpy.data.meshes.new('Chemist_SilkTie')
    bm_tie.normal_update()
    bm_tie.to_mesh(me_tie)
    bm_tie.free()
    tie_o = bpy.data.objects.new('Chemist_SilkTie', me_tie)
    col.objects.link(tie_o)
    tie_o.data.materials.append(tie_m)
    add_solidify_and_subsurf(tie_o, thickness=0.0022, subsurf=1)
    box_uv_world(tie_o, 9.0)
    extras.append((tie_o, 'TORSO'))

    # 3. Standing Back Collar + Continuous Lofted 3D Notched Coat Lapels
    bm_col = bmesh.new()
    csegs = 28
    c_bot, c_top = [], []
    for k in range(csegs + 1):
        ang = math.radians(-128.0 + 256.0 * k / csegs)
        sx, cy = math.sin(ang), math.cos(ang)
        x0 = 0.080 * sx
        y0 = -0.016 + 0.076 * cy
        c_bot.append(bm_col.verts.new((x0, y0, 1.468)))
        c_top.append(bm_col.verts.new((x0 * 1.04, y0 * 1.03, 1.508)))
    for k in range(csegs):
        bm_col.faces.new((c_bot[k], c_bot[k + 1], c_top[k + 1], c_top[k]))
    me_cc = bpy.data.meshes.new('Coat_StandingCollar')
    bm_col.normal_update()
    bm_col.to_mesh(me_cc)
    bm_col.free()
    cc_o = bpy.data.objects.new('Coat_StandingCollar', me_cc)
    col.objects.link(cc_o)
    cc_o.data.materials.append(coat_m)
    add_solidify_and_subsurf(cc_o, thickness=0.0032, subsurf=1)
    box_uv_world(cc_o, 7.0)
    extras.append((cc_o, 'TORSO'))

    # Continuous Sculpted Notched Lapels (left & right) snapped directly onto the coat chest surface!
    for sx in (-1.0, 1.0):
        bm_lp = bmesh.new()
        # (z, inner_x, outer_x) tracing classic notched lab coat lapel from collar down to top button!
        lap_rows = [
            (1.472, 0.066, 0.092),
            (1.430, 0.055, 0.096),
            (1.402, 0.048, 0.080),  # gorge notch!
            (1.388, 0.045, 0.095),  # lower lapel peak!
            (1.330, 0.032, 0.080),
            (1.270, 0.018, 0.056),
            (1.215, 0.006, 0.024),  # tapers cleanly into top button!
        ]
        lp_rings = []
        for lz, ix, ox in lap_rows:
            xi = sx * ix
            xo = sx * ox
            xm = 0.5 * (xi + xo)
            yi = front_y(xi, lz, lift=0.0035)
            ym = front_y(xm, lz, lift=0.0055)
            yo = front_y(xo, lz, lift=0.0040)
            row = [bm_lp.verts.new((xi, yi, lz)), bm_lp.verts.new((xm, ym, lz)), bm_lp.verts.new((xo, yo, lz))]
            if sx < 0:
                row.reverse()
            lp_rings.append(row)
        for a, b in zip(lp_rings[:-1], lp_rings[1:]):
            bm_lp.faces.new((a[0], a[1], b[1], b[0]))
            bm_lp.faces.new((a[1], a[2], b[2], b[1]))
        me_lp = bpy.data.meshes.new(f'Coat_NotchedLapel_{int(sx)}')
        bm_lp.normal_update()
        bm_lp.to_mesh(me_lp)
        bm_lp.free()
        lp_o = bpy.data.objects.new(f'Coat_NotchedLapel_{int(sx)}', me_lp)
        col.objects.link(lp_o)
        lp_o.data.materials.append(coat_m)
        add_solidify_and_subsurf(lp_o, thickness=0.0030, subsurf=1)
        box_uv_world(lp_o, 7.0)
        extras.append((lp_o, 'TORSO'))

    # 4 Pearl Coat Buttons along front placket
    for bz in (1.21, 1.11, 1.01, 0.91):
        by = front_y(0.004, bz, lift=0.0045)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.0085, depth=0.0045, location=(0.004, by, bz), rotation=(math.pi / 2, 0, 0), vertices=24)
        bt = bpy.context.active_object
        bt.name = f'Coat_Btn_{bz:.2f}'
        for c in list(bt.users_collection):
            c.objects.unlink(bt)
        col.objects.link(bt)
        bt.data.materials.append(btn_m)
        extras.append((bt, 'TORSO'))

    # Breast Pocket + Unoccluded Kazakh Photo ID Badge + Chrome Pen on Left Chest (+X)
    py_pock = front_y(0.098, 1.250, lift=0.0055)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.098, py_pock, 1.242), rotation=(math.radians(5), 0, math.radians(-14)))
    bpock = bpy.context.active_object
    bpock.name = 'Coat_BreastPocket'
    bpock.scale = (0.072, 0.0045, 0.078)
    bpy.ops.object.transform_apply(scale=True)
    for c in list(bpock.users_collection):
        c.objects.unlink(bpock)
    col.objects.link(bpock)
    bpock.data.materials.append(coat_m)
    box_uv_world(bpock, 7.0)
    extras.append((bpock, 'TORSO'))

    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.098, py_pock - 0.0052, 1.270), rotation=(math.radians(5), 0, math.radians(-14)))
    bdg = bpy.context.active_object
    bdg.name = 'Chemist_IDBadge'
    bdg.scale = (0.062, 0.0032, 0.040)
    bpy.ops.object.transform_apply(scale=True)
    uv = bdg.data.uv_layers.get('UVMap') or bdg.data.uv_layers.new(name='UVMap')
    xs = [v.co.x for v in bdg.data.vertices]
    zs = [v.co.z for v in bdg.data.vertices]
    x0, x1, z0, z1 = min(xs), max(xs), min(zs), max(zs)
    for p in bdg.data.polygons:
        for li in p.loop_indices:
            co = bdg.data.vertices[bdg.data.loops[li].vertex_index].co
            uv.data[li].uv = ((co.x - x0) / max(1e-5, x1 - x0), (co.z - z0) / max(1e-5, z1 - z0))
    for c in list(bdg.users_collection):
        c.objects.unlink(bdg)
    col.objects.link(bdg)
    bdg.data.materials.append(badge_m)
    extras.append((bdg, 'TORSO'))

    bpy.ops.mesh.primitive_cylinder_add(radius=0.0034, depth=0.050, location=(0.120, py_pock - 0.0038, 1.292), vertices=16)
    pen = bpy.context.active_object
    pen.name = 'Coat_PocketPen'
    for c in list(pen.users_collection):
        c.objects.unlink(pen)
    col.objects.link(pen)
    pen.data.materials.append(chrome_m)
    extras.append((pen, 'TORSO'))

    return extras


def build_chemist_wardrobe_and_anatomy(V_mh, B, UV, groups, tx, col):
    lash_m = mat('MAT_Eyelashes', (0.012, 0.010, 0.009), 0.0, 0.42)
    teeth_m = mat('MAT_Teeth', (0.82, 0.80, 0.75), 0.0, 0.20, coat=0.6)
    tongue_m = mat('MAT_Tongue', (0.42, 0.12, 0.12), 0.0, 0.35)
    hair_m = tex_mat('MAT_HairStrands', tx['hair'], rough=0.36, alpha=False)
    bsdf_h = hair_m.node_tree.nodes['Principled BSDF']
    if 'Coat Weight' in bsdf_h.inputs:
        bsdf_h.inputs['Coat Weight'].default_value = 0.22
        bsdf_h.inputs['Coat Roughness'].default_value = 0.28

    coat_m = tex_mat('MAT_CoatTwill', tx['coat'], rough=0.58, alpha=False)
    shirt_m = tex_mat('MAT_ShirtOxford', tx['shirt'], rough=0.48, alpha=False)
    tie_m = tex_mat('MAT_SilkTie', tx['tie'], rough=0.30, alpha=False)
    trouser_m = tex_mat('MAT_TrouserWool', tx['trouser'], rough=0.55, alpha=False)
    glove_m = mat('MAT_BlueNitrile', (0.035, 0.28, 0.72), 0.0, 0.26, coat=0.28)
    shoe_m = mat('MAT_LeatherShoe', (0.020, 0.023, 0.030), 0.06, 0.26, coat=0.38)
    sole_m = mat('MAT_RubberSole', (0.14, 0.16, 0.19), 0.0, 0.68)
    badge_m = tex_mat('MAT_IDBadgeHD', tx['badge'], rough=0.22, alpha=False)
    btn_m = mat('MAT_PearlButton', (0.68, 0.72, 0.78), 0.08, 0.20, coat=0.7)
    chrome_m = mat('MAT_SteelClip', (0.80, 0.84, 0.88), 0.95, 0.15)
    glass_frame_m = mat('MAT_SafetyFrame', (0.025, 0.032, 0.045), 0.35, 0.22)
    glass_teal_m = mat('MAT_SafetyAccent', (0.03, 0.40, 0.46), 0.12, 0.25)
    # Anti-reflective ultra-clear polycarbonate lens: dark specular base + alpha=0.045 -> zero milky haze!
    glass_lens_m = mat('GLASS_SafetyClear', (0.04, 0.09, 0.12), 0.0, 0.01, coat=1.0, coat_rough=0.005, alpha=0.045)

    out_objs = []

    # 1. ANATOMICAL HEAD & NECK + DEDICATED 2048x2048 CYLINDRICAL SKIN BAKE!
    head_obj, _ = build_submesh_from_faces(
        'Chemist_HeadNeck', B, UV, groups['body'], None, col,
        filter_fn=lambda pts, _: any(p[2] > 1.385 and abs(p[0]) < 0.22 for p in pts),
    )
    add_solidify_and_subsurf(head_obj, thickness=0.0, subsurf=1)
    skin_path = assign_head_cylindrical_uv_and_bake(head_obj, groups, B)
    skin_m = tex_mat('MAT_Skin2K', skin_path, rough=0.37, alpha=False)
    bsdf_s = skin_m.node_tree.nodes['Principled BSDF']
    if 'Subsurface Weight' in bsdf_s.inputs:
        bsdf_s.inputs['Subsurface Weight'].default_value = 0.22
    if 'Subsurface Scale' in bsdf_s.inputs:
        bsdf_s.inputs['Subsurface Scale'].default_value = 0.008
    if 'Subsurface Radius' in bsdf_s.inputs:
        bsdf_s.inputs['Subsurface Radius'].default_value = (1.0, 0.36, 0.22)
    if 'Coat Weight' in bsdf_s.inputs:
        bsdf_s.inputs['Coat Weight'].default_value = 0.07
        bsdf_s.inputs['Coat Roughness'].default_value = 0.32
    head_obj.data.materials.append(skin_m)
    out_objs.append((head_obj, 'BODY'))

    # Photorealistic Chestnut-Brown Eyes aligned 1-to-1 to eyelid aperture!
    eyes_obj, c_l, c_r, eye_front_y = build_photoreal_eyes(B, groups, tx['eye_brown'], col)
    out_objs.append((eyes_obj, 'HEAD_RIGID'))

    lash_faces = (
        groups.get('helper-l-eyelashes-1', [])
        + groups.get('helper-l-eyelashes-2', [])
        + groups.get('helper-r-eyelashes-1', [])
        + groups.get('helper-r-eyelashes-2', [])
    )
    if lash_faces:
        lash_o, _ = build_submesh_from_faces('Chemist_Eyelashes', B, UV, lash_faces, lash_m, col)
        out_objs.append((lash_o, 'HEAD_RIGID'))

    teeth_faces = groups.get('helper-upper-teeth', []) + groups.get('helper-lower-teeth', [])
    if teeth_faces:
        t_o, _ = build_submesh_from_faces('Chemist_Teeth', B, UV, teeth_faces, teeth_m, col)
        out_objs.append((t_o, 'HEAD_RIGID'))
    if groups.get('helper-tongue'):
        tg_o, _ = build_submesh_from_faces('Chemist_Tongue', B, UV, groups['helper-tongue'], tongue_m, col)
        out_objs.append((tg_o, 'HEAD_RIGID'))

    # 2. SEAMLESS SCULPTED KAZAKH MALE HAIRCUT (zero temple gap, zero jagged edge!)
    ey_z = (c_l.z + c_r.z) * 0.5
    hair_obj = build_seamless_sculpted_hair(B, UV, groups, ey_z, hair_m, col)
    out_objs.append((hair_obj, 'HEAD_RIGID'))

    # 3. SLEEK ANTI-REFLECTIVE LAB SAFETY SPECTACLES (zero milky haze, eyebrows & brown irises 100% clear!)
    ey_y = eye_front_y - 0.011
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, ey_y, ey_z - 0.001))
    lens = bpy.context.active_object
    lens.name = 'SafetyGlasses_ClearLens'
    lens.scale = (0.130, 0.0007, 0.028)
    bpy.ops.object.transform_apply(scale=True)
    md = lens.modifiers.new('s', 'SUBSURF')
    md.levels = 2
    md.render_levels = 2
    md.subdivision_type = 'SIMPLE'
    bpy.context.view_layer.objects.active = lens
    bpy.ops.object.modifier_apply(modifier='s')
    for v in lens.data.vertices:
        v.co.y += 1.85 * (v.co.x ** 2)
    for p in lens.data.polygons:
        p.use_smooth = True
    lens.visible_shadow = False
    for c in list(lens.users_collection):
        c.objects.unlink(lens)
    col.objects.link(lens)
    lens.data.materials.append(glass_lens_m)
    out_objs.append((lens, 'HEAD_RIGID'))

    # Thin sculpted graphite brow bar (below eyebrows at ey_z + 0.0138!)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, ey_y, ey_z + 0.0138))
    brow_bar = bpy.context.active_object
    brow_bar.name = 'SafetyGlasses_BrowBar'
    brow_bar.scale = (0.134, 0.0035, 0.0026)
    bpy.ops.object.transform_apply(scale=True)
    ms = brow_bar.modifiers.new('s', 'SUBSURF')
    ms.levels = 2
    ms.subdivision_type = 'SIMPLE'
    bpy.context.view_layer.objects.active = brow_bar
    bpy.ops.object.modifier_apply(modifier='s')
    for v in brow_bar.data.vertices:
        v.co.y += 1.85 * (v.co.x ** 2)
    brow_bar.visible_shadow = False
    for c in list(brow_bar.users_collection):
        c.objects.unlink(brow_bar)
    col.objects.link(brow_bar)
    brow_bar.data.materials.append(glass_frame_m)
    out_objs.append((brow_bar, 'HEAD_RIGID'))

    # Ergonomic temple arms curving cleanly back to the ear root
    for sx in (-1, 1):
        x_front = sx * 0.066
        y_front_g = ey_y + 1.85 * (0.066 ** 2)
        x_ear = sx * 0.083
        y_ear = -0.040
        mid = Vector(((x_front + x_ear) * 0.5, (y_front_g + y_ear) * 0.5, ey_z + 0.011))
        ln_t = math.hypot(x_ear - x_front, y_ear - y_front_g)
        ang_z = math.atan2(x_ear - x_front, y_ear - y_front_g)
        bpy.ops.mesh.primitive_cube_add(size=1, location=mid, rotation=(0, 0, -ang_z))
        arm_g = bpy.context.active_object
        arm_g.name = f'SafetyGlasses_Temple_{sx}'
        arm_g.scale = (0.0026, ln_t, 0.0032)
        bpy.ops.object.transform_apply(scale=True)
        arm_g.visible_shadow = False
        for c in list(arm_g.users_collection):
            c.objects.unlink(arm_g)
        col.objects.link(arm_g)
        arm_g.data.materials.append(glass_teal_m)
        out_objs.append((arm_g, 'HEAD_RIGID'))

    # 4. 5-FINGER ARTICULATED BLUE NITRILE GLOVES
    wdata = json.load(open(MHW))['weights']
    hand_vset = {
        vi
        for bnm, pairs in wdata.items()
        if bnm.startswith(('wrist.', 'metacarpal', 'finger'))
        for vi, wt in pairs
        if wt > 0.08
    }
    gloves_obj, _ = build_submesh_from_faces(
        'Chemist_NitrileGloves', B, UV, groups['body'], glove_m, col,
        filter_fn=lambda _, vis: any(vi in hand_vset for vi in vis),
    )
    displace_along_normals(gloves_obj, lambda _: 0.0008)
    smooth_boundary_loops(gloves_obj, iterations=3, factor=0.50)
    add_solidify_and_subsurf(gloves_obj, thickness=0.0, subsurf=1)
    out_objs.append((gloves_obj, 'HANDS'))

    # 5. INNER LIGHT-BLUE OXFORD SHIRT V-BIB (top edge tucked completely under Shirt_TurnedCollar!)
    shirt_obj, _ = build_submesh_from_faces(
        'Chemist_DressShirt', B, UV, groups['helper-tights'], shirt_m, col,
        filter_fn=lambda pts, _: all(1.18 < p[2] < 1.505 and abs(p[0]) < 0.125 and p[1] < 0.01 for p in pts),
    )
    displace_along_normals(shirt_obj, lambda _: 0.0028)
    smooth_boundary_loops(shirt_obj, iterations=4, factor=0.55)
    add_solidify_and_subsurf(shirt_obj, thickness=0.0015, subsurf=1)
    box_uv_world(shirt_obj, scale=10.0)
    out_objs.append((shirt_obj, 'TORSO'))

    # 6. TAILORED WHITE LAB COAT (Smooth V-neck edge + Continuous Skirt + 3D Notched Lapels!)
    def is_coat_upper(pts, _):
        c = sum((Vector(p) for p in pts), Vector()) / len(pts)
        if not (c.z > 0.955 or (abs(c.x) > 0.18 and c.z > 0.88)):
            return False
        if c.y < -0.055 and c.z > 1.22:
            vw = 0.010 + 0.062 * ((c.z - 1.22) / 0.27)
            if abs(c.x) < vw:
                return False
        return True

    coat_up, _ = build_submesh_from_faces('Chemist_CoatUpper', B, UV, groups['helper-tights'], coat_m, col, filter_fn=is_coat_upper)
    # Snap front V-opening boundary vertices onto the exact V-line so there is zero jaggedness!
    bm_cu = bmesh.new()
    bm_cu.from_mesh(coat_up.data)
    for v in bm_cu.verts:
        if v.is_boundary and v.co.y < -0.055 and 1.21 < v.co.z < 1.49 and abs(v.co.x) < 0.095:
            sx = 1.0 if v.co.x >= 0 else -1.0
            v.co.x = sx * (0.008 + 0.060 * max(0.0, (v.co.z - 1.215) / 0.27))
    bm_cu.normal_update()
    bm_cu.to_mesh(coat_up.data)
    bm_cu.free()
    smooth_boundary_loops(coat_up, iterations=4, factor=0.50)

    def coat_up_disp(co):
        arm_relax = 0.006 if abs(co.x) > 0.20 else 0.0
        cuff = 0.004 if abs(co.x) > 0.48 else 0.0
        wrinkle = 0.0014 * math.sin(co.z * 48.0 + co.x * 26.0)
        return 0.0088 + arm_relax + cuff + wrinkle

    displace_along_normals(coat_up, coat_up_disp)
    add_solidify_and_subsurf(coat_up, thickness=0.0032, subsurf=1, smooth_iters=1)
    box_uv_world(coat_up, scale=7.0)
    out_objs.append((coat_up, 'COAT_UPPER'))

    coat_sk, _ = build_submesh_from_faces(
        'Chemist_CoatSkirt', B, UV, groups['helper-skirt'], coat_m, col,
        filter_fn=lambda pts, _: all(0.54 <= p[2] <= 1.03 for p in pts),
    )
    smooth_boundary_loops(coat_sk, iterations=4, factor=0.55)
    displace_along_normals(coat_sk, lambda co: 0.0082 + 0.0018 * math.sin(math.atan2(co.y, co.x) * 6.0) * max(0.0, 0.98 - co.z))
    add_solidify_and_subsurf(coat_sk, thickness=0.0032, subsurf=1)
    box_uv_world(coat_sk, scale=7.0)
    out_objs.append((coat_sk, 'COAT_SKIRT'))

    coat_verts = [v.co.copy() for v in coat_up.data.vertices if v.co.y < -0.05] + [
        v.co.copy() for v in coat_sk.data.vertices if v.co.y < -0.05
    ]
    ckd = kdtree.KDTree(len(coat_verts))
    for idx_c, cv in enumerate(coat_verts):
        ckd.insert(cv, idx_c)
    ckd.balance()

    extras = build_tailored_collar_tie_and_lapels(ckd, shirt_m, tie_m, coat_m, btn_m, badge_m, chrome_m, col)
    out_objs.extend(extras)

    # 7. STRAIGHT-LEG CHARCOAL TROUSERS WITH LEVEL SNAP HEM (tucked strictly under CoatSkirt above z=0.56!)
    trousers, _ = build_submesh_from_faces(
        'Chemist_Trousers', B, UV, groups['helper-tights'], trouser_m, col,
        filter_fn=lambda pts, _: all(0.046 <= p[2] <= 0.74 and abs(p[0]) < 0.26 for p in pts),
    )
    for v in trousers.data.vertices:
        co = v.co
        if co.z < 0.56:
            sx = 1.0 if co.x >= 0 else -1.0
            t_ank = max(0.0, min(1.0, (0.52 - co.z) / 0.46))
            cx = sx * (0.145 + 0.048 * t_ank)
            cy = -0.015
            dx, dy = co.x - cx, co.y - cy
            r = math.hypot(dx, dy)
            target_r = 0.065 - 0.002 * t_ank
            if r > 1e-4 and r < target_r:
                blend = 0.82 * t_ank + 0.18
                new_r = r * (1 - blend) + target_r * blend
                co.x = cx + dx * (new_r / r)
                co.y = cy + dy * (new_r / r)
    smooth_boundary_loops(
        trousers,
        iterations=4,
        factor=0.60,
        z_snap_fn=lambda co: setattr(co, 'z', 0.048) if co.z < 0.085 else None,
    )
    displace_along_normals(trousers, lambda co: (0.0045 + 0.0014 * math.sin(co.z * 58.0)) * min(1.0, max(0.1, (0.68 - co.z) / 0.16)))
    add_solidify_and_subsurf(trousers, thickness=0.0020, subsurf=1)
    box_uv_world(trousers, scale=8.0)
    out_objs.append((trousers, 'LEGS'))

    # 8. ROUNDED ERGONOMIC LEATHER LAB SHOES & RUBBER SOLES
    foot_vset = {vi for bnm, pairs in wdata.items() if bnm.startswith(('foot.', 'toe')) for vi, wt in pairs if wt > 0.10}
    for sx, side in [(-1, 'R'), (1, 'L')]:
        f_pts = np.array([B[vi] for vi in foot_vset if (B[vi, 0] * sx) > 0.02])
        xmin, ymin, _ = f_pts.min(0)
        xmax, ymax, _ = f_pts.max(0)
        cx = 0.5 * (xmin + xmax)
        bm = bmesh.new()
        segs = 28
        ys = np.linspace(ymax + 0.010, ymin - 0.008, 16)
        loops = []
        for idx_y, yy in enumerate(ys):
            u = idx_y / 15.0
            hw = 0.046 * (1.0 - 0.55 * max(0.0, (u - 0.78) / 0.22) ** 2) * (0.82 + 0.18 * math.sin(math.pi * min(1.0, u * 1.2)))
            hz = 0.082 * (1 - u) ** 1.5 + 0.036 * (1.0 - 0.45 * max(0.0, (u - 0.82) / 0.18) ** 2)
            ring = []
            for k in range(segs):
                th = 2.0 * math.pi * k / segs
                px = cx + hw * math.cos(th)
                pz = max(0.010, 0.011 + hz * (0.5 + 0.5 * math.sin(th)))
                ring.append(bm.verts.new((px, yy, pz)))
            loops.append(ring)
        for a, b in zip(loops[:-1], loops[1:]):
            for k in range(segs):
                kn = (k + 1) % segs
                bm.faces.new((a[k], a[kn], b[kn], b[k]))
        for end_ring, rev in [(loops[0], True), (loops[-1], False)]:
            c_end = sum((v.co for v in end_ring), Vector()) / segs
            vc = bm.verts.new(c_end)
            for k in range(segs):
                kn = (k + 1) % segs
                bm.faces.new((vc, end_ring[kn], end_ring[k]) if rev else (vc, end_ring[k], end_ring[kn]))
        me_sh = bpy.data.meshes.new(f'Chemist_Shoe_{side}')
        bm.normal_update()
        bm.to_mesh(me_sh)
        bm.free()
        sh_o = bpy.data.objects.new(f'Chemist_Shoe_{side}', me_sh)
        col.objects.link(sh_o)
        sh_o.data.materials.append(shoe_m)
        add_solidify_and_subsurf(sh_o, thickness=0.0, subsurf=1)
        out_objs.append((sh_o, f'FOOT_{side}'))

        bm_s = bmesh.new()
        s_loops = []
        for idx_y, yy in enumerate(ys):
            u = idx_y / 15.0
            hw = 0.049 * (1.0 - 0.55 * max(0.0, (u - 0.78) / 0.22) ** 2) * (0.82 + 0.18 * math.sin(math.pi * min(1.0, u * 1.2)))
            r_bot = [bm_s.verts.new((cx + hw * math.cos(2 * math.pi * k / 20), yy, 0.0)) for k in range(20)]
            r_top = [bm_s.verts.new((cx + hw * math.cos(2 * math.pi * k / 20), yy, 0.012)) for k in range(20)]
            s_loops.append((r_bot, r_top))
        for (b1, t1), (b2, t2) in zip(s_loops[:-1], s_loops[1:]):
            for k in range(20):
                kn = (k + 1) % 20
                bm_s.faces.new((b1[k], b2[k], t2[k], t1[k]))
                bm_s.faces.new((t1[k], t2[k], t2[kn], t1[kn]))
                bm_s.faces.new((b1[kn], b2[kn], b2[k], b1[k]))
        me_sl = bpy.data.meshes.new(f'Chemist_Sole_{side}')
        bm_s.normal_update()
        bm_s.to_mesh(me_sl)
        bm_s.free()
        for p in me_sl.polygons:
            p.use_smooth = True
        sl_o = bpy.data.objects.new(f'Chemist_Sole_{side}', me_sl)
        col.objects.link(sl_o)
        sl_o.data.materials.append(sole_m)
        out_objs.append((sl_o, f'FOOT_{side}'))

    return out_objs


def build_mh_armature_and_bind(B, out_objs, col):
    sk = json.load(open(MHSKEL))
    w_raw = json.load(open(MHW))['weights']

    def keep_bone(bnm):
        return not bnm.startswith(
            ('oris', 'levator', 'oculi', 'orbicularis', 'risorius', 'temporalis', 'tongue', 'special', 'breast', 'jaw', 'eye.')
        )

    active_bones = [b for b in sk['bones'] if keep_bone(b)]

    arm_data = bpy.data.armatures.new('Chemist_Armature')
    arm_obj = bpy.data.objects.new('Chemist_Rig', arm_data)
    col.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm_data.edit_bones

    for bnm in active_bones:
        bd = sk['bones'][bnm]
        hd = Vector(B[sk['joints'][bd['head']]].mean(0))
        tl = Vector(B[sk['joints'][bd['tail']]].mean(0))
        if (tl - hd).length < 0.004:
            tl = hd + Vector((0, -0.02, 0))
        b = eb.new(bnm)
        b.head = hd
        b.tail = tl
        if bnm.startswith('finger'):
            sx_f = -1.0 if bnm.endswith('.R') else 1.0
            b.align_roll(Vector((sx_f * 0.7, 0.2, 0.7)).normalized())
        else:
            dz = tl.z - hd.z
            if abs(dz) > 0.015:
                b.align_roll(Vector((0, -1, 0)) if dz > 0 else Vector((0, 1, 0)))
            else:
                b.align_roll(Vector((0, 0, 1)))

    for bnm in active_bones:
        par = sk['bones'][bnm]['parent']
        while par and par not in eb:
            par = sk['bones'][par]['parent'] if par in sk['bones'] else None
        if par and par in eb:
            eb[bnm].parent = eb[par]

    for side in ('R', 'L'):
        wr = eb[f'wrist.{side}']
        hs = eb.new(f'Hand_{side}')
        hs.head = wr.tail.copy()
        hs.tail = wr.tail + Vector((0, -0.06, 0))
        hs.align_roll(Vector((0, 0, 1)))
        hs.parent = wr

    bpy.ops.object.mode_set(mode='OBJECT')

    body_N = 13380
    v_weights = [{} for _ in range(body_N)]
    for bnm, pairs in w_raw.items():
        target_b = bnm if bnm in active_bones else ('spine02' if bnm.startswith('breast') else 'head')
        if target_b not in active_bones:
            target_b = 'head'
        for vi, wt in pairs:
            if vi < body_N and wt > 1e-4:
                v_weights[vi][target_b] = v_weights[vi].get(target_b, 0.0) + wt

    kd = kdtree.KDTree(body_N)
    for i in range(body_N):
        kd.insert(Vector(B[i]), i)
    kd.balance()

    torso_allowed = {
        'root', 'pelvis.L', 'pelvis.R', 'spine01', 'spine02', 'spine03', 'spine04', 'spine05',
        'neck01', 'neck02', 'neck03', 'clavicle.L', 'clavicle.R',
    }
    arm_allowed = {
        'clavicle.L', 'clavicle.R', 'shoulder01.L', 'shoulder01.R',
        'upperarm01.L', 'upperarm01.R', 'upperarm02.L', 'upperarm02.R',
        'lowerarm01.L', 'lowerarm01.R', 'lowerarm02.L', 'lowerarm02.R', 'wrist.L', 'wrist.R',
    }
    skirt_allowed = {
        'root', 'pelvis.L', 'pelvis.R', 'spine04', 'spine05',
        'upperleg01.L', 'upperleg01.R', 'upperleg02.L', 'upperleg02.R',
    }
    leg_allowed = skirt_allowed | {'lowerleg01.L', 'lowerleg01.R', 'lowerleg02.L', 'lowerleg02.R', 'foot.L', 'foot.R'}

    # Separate glasses lens into its own child object or keep shadow-free in Cycles?
    # Note: joining objects merges visible_shadow, so we keep SafetyGlasses_ClearLens as a separate skinned mesh!
    lens_objs = [o for o, _ in out_objs if o.name == 'SafetyGlasses_ClearLens']

    for obj, mode in out_objs:
        for bnm in active_bones:
            obj.vertex_groups.new(name=bnm)
        for v in obj.data.vertices:
            if mode == 'HEAD_RIGID':
                obj.vertex_groups['head'].add([v.index], 1.0, 'REPLACE')
                continue
            if mode == 'FOOT_R':
                obj.vertex_groups['foot.R'].add([v.index], 1.0, 'REPLACE')
                continue
            if mode == 'FOOT_L':
                obj.vertex_groups['foot.L'].add([v.index], 1.0, 'REPLACE')
                continue

            hits = kd.find_n(v.co, 6)
            acc = {}
            for _, bi, dist in hits:
                inv = 1.0 / (dist + 0.006) ** 2
                for bnm, wt in v_weights[bi].items():
                    if mode == 'TORSO' and bnm not in torso_allowed:
                        continue
                    if mode == 'COAT_UPPER':
                        if abs(v.co.x) < 0.165 and bnm not in torso_allowed:
                            continue
                        if abs(v.co.x) >= 0.165 and bnm not in (torso_allowed | arm_allowed):
                            continue
                    if mode == 'COAT_SKIRT' and bnm not in skirt_allowed:
                        continue
                    if mode == 'LEGS' and bnm not in leg_allowed:
                        continue
                    acc[bnm] = acc.get(bnm, 0.0) + wt * inv
            if not acc:
                acc['head' if v.co.z > 1.48 else ('spine03' if v.co.z > 0.95 else 'pelvis.L')] = 1.0
            top = sorted(acc.items(), key=lambda kv: kv[1], reverse=True)[:4]
            tot = sum(val for _, val in top)
            for bnm, val in top:
                obj.vertex_groups[bnm].add([v.index], val / tot, 'REPLACE')

    main_objs = [o for o, _ in out_objs if o not in lens_objs]
    bpy.ops.object.select_all(action='DESELECT')
    for o in main_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = main_objs[0]
    bpy.ops.object.join()
    merged = bpy.context.active_object
    merged.name = 'Chemist_CharacterMesh'
    merged.data.name = 'Chemist_CharacterMesh'
    merged.parent = arm_obj
    md = merged.modifiers.new('Armature', 'ARMATURE')
    md.object = arm_obj

    for lo in lens_objs:
        lo.parent = arm_obj
        lo.visible_shadow = False
        mdl = lo.modifiers.new('Armature', 'ARMATURE')
        mdl.object = arm_obj

    return arm_obj, [merged] + lens_objs


def _reset_pose(arm_obj):
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = 'XYZ'
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)


def _kf_rot(pb, frame, rx, ry, rz):
    pb.rotation_mode = 'XYZ'
    pb.rotation_euler = Euler((math.radians(rx), math.radians(ry), math.radians(rz)), 'XYZ')
    pb.keyframe_insert(data_path='rotation_euler', frame=frame)


def _kf_loc(pb, frame, x, y, z):
    pb.location = Vector((x, y, z))
    pb.keyframe_insert(data_path='location', frame=frame)


def _push_action(arm_obj, act_name, f_end):
    act = arm_obj.animation_data.action
    act.name = act_name
    act.use_fake_user = True
    tr = arm_obj.animation_data.nla_tracks.new()
    tr.name = act_name
    st = tr.strips.new(act_name, 1, act)
    st.action_frame_start = 1
    st.action_frame_end = f_end
    arm_obj.animation_data.action = None


def _calibrate_finger_axis(arm_obj, side):
    pb = arm_obj.pose.bones
    best = (0, 1.0, 999.0)
    for ax in (0, 2):
        for sgn in (1.0, -1.0):
            _reset_pose(arm_obj)
            for ph in (1, 2, 3):
                e = [0.0, 0.0, 0.0]
                e[ax] = math.radians(45.0 * sgn)
                pb[f'finger3-{ph}.{side}'].rotation_euler = Euler(e, 'XYZ')
            bpy.context.view_layer.update()
            tip = arm_obj.matrix_world @ pb[f'finger3-3.{side}'].tail
            palm = arm_obj.matrix_world @ pb[f'wrist.{side}'].head
            d = (tip - palm).length + 0.5 * abs(tip.x)
            if d < best[2]:
                best = (ax, sgn, d)
    _reset_pose(arm_obj)
    bpy.context.view_layer.update()
    return best[0], best[1]


def _curl_hand(pb, side, f, amount, f_ax, f_sgn):
    for fn_i in (2, 3, 4, 5):
        for ph_i, deg in [(1, 48), (2, 58), (3, 42)]:
            bnm = f'finger{fn_i}-{ph_i}.{side}'
            if bnm in pb:
                r = [0.0, 0.0, 0.0]
                r[f_ax] = deg * amount * f_sgn
                _kf_rot(pb[bnm], f, r[0], r[1], r[2])
    for ph_i, deg in [(1, 28), (2, 34), (3, 28)]:
        bnm = f'finger1-{ph_i}.{side}'
        if bnm in pb:
            r = [0.0, 0.0, 0.0]
            r[f_ax] = deg * amount * f_sgn
            _kf_rot(pb[bnm], f, r[0], r[1], r[2])


def build_natural_animations(arm_obj):
    arm_obj.animation_data_create()
    pb = arm_obj.pose.bones

    _reset_pose(arm_obj)
    y0 = (arm_obj.matrix_world @ pb['wrist.R'].head).y
    pb['lowerarm01.R'].rotation_euler = Euler((math.radians(30), 0, 0))
    bpy.context.view_layer.update()
    F = 1.0 if (arm_obj.matrix_world @ pb['wrist.R'].head).y < y0 else -1.0

    _reset_pose(arm_obj)
    x0 = abs((arm_obj.matrix_world @ pb['wrist.R'].head).x)
    pb['upperarm01.R'].rotation_euler = Euler((0, 0, math.radians(25)))
    bpy.context.view_layer.update()
    IN = 1.0 if abs((arm_obj.matrix_world @ pb['wrist.R'].head).x) < x0 else -1.0
    UF = -F

    f_ax_R, f_sgn_R = _calibrate_finger_axis(arm_obj, 'R')
    f_ax_L, f_sgn_L = _calibrate_finger_axis(arm_obj, 'L')
    print(f'[MH-V4] F={F}, IN={IN}, FingerCurl R=({f_ax_R},{f_sgn_R}) L=({f_ax_L},{f_sgn_L})', flush=True)

    REST_ADDUCT = 24.0

    # 1. Idle_Breathe (1..60)
    arm_obj.animation_data.action = bpy.data.actions.new('Idle_Breathe')
    _reset_pose(arm_obj)
    for f, ph in [(1, 0.0), (16, 0.5 * math.pi), (31, math.pi), (46, 1.5 * math.pi), (60, 2.0 * math.pi)]:
        s, c = math.sin(ph), math.cos(ph)
        _kf_loc(pb['root'], f, 0.004 * s, 0, 0.004 * c)
        _kf_rot(pb['spine03'], f, UF * 1.2 * c, 0, 0.8 * s)
        _kf_rot(pb['spine01'], f, UF * 1.4 * c, 1.5 * s, 0)
        _kf_rot(pb['head'], f, UF * 1.5 * c, 4.5 * s, 0)
        _kf_rot(pb['upperarm01.R'], f, F * 2 * s, 0, IN * REST_ADDUCT)
        _kf_rot(pb['lowerarm01.R'], f, F * (12 + 2 * c), 0, 0)
        _kf_rot(pb['upperarm01.L'], f, -F * 2 * s, 0, -IN * REST_ADDUCT)
        _kf_rot(pb['lowerarm01.L'], f, F * (12 - 2 * c), 0, 0)
        _curl_hand(pb, 'R', f, 0.28, f_ax_R, f_sgn_R)
        _curl_hand(pb, 'L', f, 0.28, f_ax_L, f_sgn_L)
    _push_action(arm_obj, 'Idle_Breathe', 60)

    # 2. Walk_Cycle (1..33)
    arm_obj.animation_data.action = bpy.data.actions.new('Walk_Cycle')
    _reset_pose(arm_obj)
    for f in range(1, 34, 4):
        ph = 2.0 * math.pi * (f - 1) / 32.0
        s, c = math.sin(ph), math.cos(ph)
        _kf_loc(pb['root'], f, 0.010 * s, 0, 0.016 * abs(c) - 0.010)
        _kf_rot(pb['spine05'], f, UF * 1.5, -4.5 * s, 2.0 * c)
        _kf_rot(pb['spine02'], f, UF * 1.8, 3.5 * s, 0)
        _kf_rot(pb['spine01'], f, UF * 1.5, 4.5 * s, 0)
        _kf_rot(pb['head'], f, -UF * 2.0, -3.0 * s, 0)

        _kf_rot(pb['upperleg01.R'], f, F * 26 * s, 0, IN * 3.5)
        _kf_rot(pb['lowerleg01.R'], f, -F * (8 + 32 * max(0.0, c)), 0, 0)
        _kf_rot(pb['foot.R'], f, F * (12 * c - 6 * s), 0, 0)
        _kf_rot(pb['upperleg01.L'], f, -F * 26 * s, 0, -IN * 3.5)
        _kf_rot(pb['lowerleg01.L'], f, -F * (8 + 32 * max(0.0, -c)), 0, 0)
        _kf_rot(pb['foot.L'], f, F * (-12 * c + 6 * s), 0, 0)

        _kf_rot(pb['upperarm01.R'], f, -F * 20 * s, 0, IN * REST_ADDUCT)
        _kf_rot(pb['lowerarm01.R'], f, F * (16 + 14 * max(0.0, -s)), 0, 0)
        _kf_rot(pb['upperarm01.L'], f, F * 20 * s, 0, -IN * REST_ADDUCT)
        _kf_rot(pb['lowerarm01.L'], f, F * (16 + 14 * max(0.0, s)), 0, 0)
        _curl_hand(pb, 'R', f, 0.38, f_ax_R, f_sgn_R)
        _curl_hand(pb, 'L', f, 0.38, f_ax_L, f_sgn_L)
    _push_action(arm_obj, 'Walk_Cycle', 33)

    # 3. Grab_And_Hold (1..40)
    arm_obj.animation_data.action = bpy.data.actions.new('Grab_And_Hold')
    _reset_pose(arm_obj)
    for f, k, grp in [(1, 0.0, 0.25), (15, 0.85, 0.08), (26, 0.96, 0.85), (40, 1.0, 0.88)]:
        _kf_rot(pb['spine03'], f, UF * 4 * k, 0, 0)
        _kf_rot(pb['head'], f, UF * 5 * k, -4 * k, 0)
        _kf_rot(pb['upperarm01.R'], f, F * 30 * k, 0, IN * (REST_ADDUCT + 7 * k))
        _kf_rot(pb['lowerarm01.R'], f, F * 46 * k, 0, IN * 12 * k)
        _kf_rot(pb['lowerarm02.R'], f, 0, -18 * k, 0)
        _curl_hand(pb, 'R', f, grp, f_ax_R, f_sgn_R)

        _kf_rot(pb['upperarm01.L'], f, F * 22 * k, 0, -IN * (REST_ADDUCT + 5 * k))
        _kf_rot(pb['lowerarm01.L'], f, F * 42 * k, 0, -IN * 10 * k)
        _curl_hand(pb, 'L', f, 0.72 * k + 0.2, f_ax_L, f_sgn_L)
    _push_action(arm_obj, 'Grab_And_Hold', 40)

    # 4. Swirl_And_Pour (1..61)
    arm_obj.animation_data.action = bpy.data.actions.new('Swirl_And_Pour')
    _reset_pose(arm_obj)
    for f in range(1, 62, 5):
        t = (f - 1) / 60.0
        sw, swc = math.sin(t * 4 * math.pi), math.cos(t * 4 * math.pi)
        pour = math.sin(math.pi * max(0.0, (t - 0.55) / 0.45)) if t > 0.55 else 0.0
        _kf_rot(pb['spine03'], f, UF * (5 + 3 * pour), 0, 0)
        _kf_rot(pb['head'], f, UF * (7 + 4 * pour), -5, 0)
        _kf_rot(pb['upperarm01.R'], f, F * (32 + 6 * pour), 0, IN * (REST_ADDUCT + 8))
        _kf_rot(pb['lowerarm01.R'], f, F * (50 + 5 * swc), 0, IN * 14)
        _kf_rot(pb['lowerarm02.R'], f, 0, -18 + 36 * pour + 12 * sw, 0)
        _kf_rot(pb['wrist.R'], f, F * 10 * sw, 0, 10 * swc)
        _curl_hand(pb, 'R', f, 0.88, f_ax_R, f_sgn_R)

        _kf_rot(pb['upperarm01.L'], f, F * 24, 0, -IN * (REST_ADDUCT + 6))
        _kf_rot(pb['lowerarm01.L'], f, F * 46, 0, -IN * 12)
        _curl_hand(pb, 'L', f, 0.78, f_ax_L, f_sgn_L)
    _push_action(arm_obj, 'Swirl_And_Pour', 61)

    # 5. Inspect_Notes (1..50)
    arm_obj.animation_data.action = bpy.data.actions.new('Inspect_Notes')
    _reset_pose(arm_obj)
    for f, k in [(1, 0.25), (18, 1.0), (36, 1.0), (50, 0.25)]:
        _kf_rot(pb['head'], f, UF * (-3 * k + 5), -6 * k, 0)
        _kf_rot(pb['upperarm01.R'], f, F * (30 + 24 * k), 0, IN * (REST_ADDUCT + 8))
        _kf_rot(pb['lowerarm01.R'], f, F * (48 + 18 * k), 0, IN * 15)
        _curl_hand(pb, 'R', f, 0.88, f_ax_R, f_sgn_R)
        _kf_rot(pb['upperarm01.L'], f, F * (20 + 14 * k), 0, -IN * (REST_ADDUCT + 4))
        _kf_rot(pb['lowerarm01.L'], f, F * (40 + 18 * k), 0, -IN * 10)
        _curl_hand(pb, 'L', f, 0.72, f_ax_L, f_sgn_L)
    _push_action(arm_obj, 'Inspect_Notes', 50)

    return F, IN, UF, REST_ADDUCT, (f_ax_R, f_sgn_R), (f_ax_L, f_sgn_L)


def render_studio_portraits(arm_obj, F, IN):
    pb = arm_obj.pose.bones
    sc = bpy.context.scene

    arm_obj.animation_data.action = bpy.data.actions['Grab_And_Hold']
    sc.frame_set(40)
    pb['upperleg01_R'].rotation_euler = Euler((math.radians(F * 5), 0, math.radians(IN * 3)))
    pb['lowerleg01_R'].rotation_euler = Euler((math.radians(-F * 6), 0, 0))
    pb['upperleg01_L'].rotation_euler = Euler((math.radians(-F * 5), 0, math.radians(-IN * 3)))
    pb['lowerleg01_L'].rotation_euler = Euler((math.radians(-F * 4), 0, 0))
    bpy.context.view_layer.update()

    grip_r = 0.5 * ((arm_obj.matrix_world @ pb['finger3_1_R'].head) + (arm_obj.matrix_world @ pb['finger3_2_R'].tail))
    grip_l = 0.5 * ((arm_obj.matrix_world @ pb['finger3_1_L'].head) + (arm_obj.matrix_world @ pb['finger3_2_L'].tail))

    bpy.ops.import_scene.gltf(filepath='/home/antigravity/chemlab_3d/public/models/apparatus/erlenmeyer_250ml.glb')
    fl_objs = [o for o in bpy.context.selected_objects]
    fl_root = bpy.data.objects.new('HeldFlask', None)
    sc.collection.objects.link(fl_root)
    fl_root.location = grip_r + Vector((0.015, -0.012, -0.118))
    fl_root.rotation_euler = Euler((math.radians(-5), math.radians(6), 0))
    for fo in fl_objs:
        if fo.parent is None:
            fo.parent = fl_root

    bpy.ops.import_scene.gltf(filepath='/home/antigravity/chemlab_3d/public/models/apparatus/beaker_400ml.glb')
    bk_objs = [o for o in bpy.context.selected_objects]
    bk_root = bpy.data.objects.new('HeldBeaker', None)
    sc.collection.objects.link(bk_root)
    bk_root.location = grip_l + Vector((-0.025, -0.018, -0.072))
    bk_root.scale = (0.78, 0.78, 0.78)
    bk_root.rotation_euler = Euler((math.radians(-4), math.radians(-6), 0))
    for bo in bk_objs:
        if bo.parent is None:
            bo.parent = bk_root

    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 32
    sc.cycles.use_denoising = False
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.022
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.filter_glossy = 0.6
    sc.cycles.sample_clamp_indirect = 2.6
    sc.cycles.max_bounces = 8
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 8
    sc.render.resolution_x = 960
    sc.render.resolution_y = 720
    try:
        sc.view_settings.view_transform = 'AgX'
    except Exception:
        sc.view_settings.view_transform = 'Filmic'
    sc.view_settings.exposure = -0.12

    wd = bpy.data.worlds.new('PortraitWorld')
    sc.world = wd
    wd.use_nodes = True
    nt = wd.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 0.65
    out = nt.nodes.new('ShaderNodeOutputWorld')
    hdri = '/usr/share/blender/datafiles/studiolights/world/studio.exr'
    if os.path.exists(hdri):
        env = nt.nodes.new('ShaderNodeTexEnvironment')
        env.image = bpy.data.images.load(hdri)
        nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    nt.links.new(bg.outputs['Background'], out.inputs['Surface'])

    bpy.ops.mesh.primitive_cylinder_add(radius=9.0, depth=0.02, location=(0, 0, -0.01), vertices=64)
    fl = bpy.context.active_object
    fl.data.materials.append(mat('MAT_FloorEp', (0.042, 0.054, 0.076), 0.08, 0.28, coat=0.25))
    bpy.ops.mesh.primitive_plane_add(size=20.0, location=(0, 4.2, 2.5), rotation=(math.pi / 2, 0, 0))
    wl = bpy.context.active_object
    wl.data.materials.append(mat('MAT_BackWall', (0.028, 0.038, 0.056), 0, 0.65))

    def _lgt(nm, loc, tgt, en, sz, lcol=(1, 1, 1)):
        ld = bpy.data.lights.new(nm, 'AREA')
        ld.energy = en
        ld.size = sz
        ld.color = lcol
        lo = bpy.data.objects.new(nm, ld)
        sc.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_mode = 'QUATERNION'
        lo.rotation_quaternion = (Vector(tgt) - Vector(loc)).normalized().to_track_quat('-Z', 'Y')

    _lgt('Key', (-1.45, -2.35, 2.15), (0, -0.08, 1.48), 118, 1.7, (1.0, 0.96, 0.92))
    _lgt('Rim', (1.80, 1.70, 2.15), (0, 0, 1.42), 175, 1.5, (0.72, 0.88, 1.0))
    _lgt('Fill', (1.25, -2.15, 1.58), (0, -0.08, 1.44), 58, 2.0, (0.94, 0.97, 1.0))

    cd = bpy.data.cameras.new('CamPortrait')
    cd.lens = 46
    cam = bpy.data.objects.new('CamPortrait', cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.rotation_mode = 'QUATERNION'

    # Render 1: Full-body head-to-shoes 3/4 shot
    if '--closeup-only' not in sys.argv:
        cam.location = (-1.10, -3.55, 1.15)
        cam.rotation_quaternion = (Vector((0.0, -0.05, 0.92)) - cam.location).normalized().to_track_quat('-Z', 'Y')
        sc.render.filepath = REN_OUT
        bpy.ops.render.render(write_still=True)

    # Render 2: Close-up Portrait (full hair crown down to gloved hands holding Erlenmeyer flask!)
    cd.lens = 68
    cam.location = (-0.36, -1.68, 1.56)
    cam.rotation_quaternion = (Vector((0.0, -0.10, 1.48)) - cam.location).normalized().to_track_quat('-Z', 'Y')
    sc.render.filepath = os.path.join(ART_DIR, 'chemist_v4_closeup_portrait.png')
    bpy.ops.render.render(write_still=True)

    # Render 3: Dynamic Walking Stride Action Shot inside Studio!
    if '--closeup-only' not in sys.argv:
        arm_obj.animation_data.action = bpy.data.actions['Walk_Cycle']
        sc.frame_set(9)
        bpy.context.view_layer.update()
        b_f1 = 'finger3_1_R' if 'finger3_1_R' in pb else 'finger3-1.R'
        b_f2 = 'finger3_2_R' if 'finger3_2_R' in pb else 'finger3-2.R'
        grip_walk = 0.5 * ((arm_obj.matrix_world @ pb[b_f1].head) + (arm_obj.matrix_world @ pb[b_f2].tail))
        fl_root.location = grip_walk + Vector((0.015, -0.012, -0.118))
        bk_root.hide_render = True
        for bo in bk_objs:
            bo.hide_render = True
        cd.lens = 48
        cam.location = (-1.65, -3.15, 1.12)
        cam.rotation_quaternion = (Vector((0.0, -0.05, 0.92)) - cam.location).normalized().to_track_quat('-Z', 'Y')
        sc.render.filepath = os.path.join(ART_DIR, 'chemist_v4_walking_action.png')
        bpy.ops.render.render(write_still=True)
    print('[OK-V4] Photoreal v4 Chemist renders saved!', flush=True)


def sanitize_rig_for_threejs(arm_obj, meshes):
    """Replaces '.' and '-' with '_' in all bone names, vertex groups & action fcurves so Three.js PropertyBinding binds 100% of tracks!"""
    rmap = {}
    for b in arm_obj.data.bones:
        clean_nm = b.name.replace('.', '_').replace('-', '_')
        if clean_nm != b.name:
            rmap[b.name] = clean_nm
            b.name = clean_nm
    for m in meshes:
        for vg in m.vertex_groups:
            if vg.name in rmap:
                vg.name = rmap[vg.name]
    for act in bpy.data.actions:
        for fc in act.fcurves:
            for old_nm, new_nm in rmap.items():
                q_old = f'pose.bones["{old_nm}"]'
                if q_old in fc.data_path:
                    fc.data_path = fc.data_path.replace(q_old, f'pose.bones["{new_nm}"]')


def main():
    clean()
    col = bpy.data.collections.new('CHEMIST_V4')
    bpy.context.scene.collection.children.link(col)
    V_mh, B, UV, groups = load_morphed_mh()
    tx = build_fabric_and_hair_textures()

    out_objs = build_chemist_wardrobe_and_anatomy(V_mh, B, UV, groups, tx, col)
    arm_obj, export_meshes = build_mh_armature_and_bind(B, out_objs, col)
    F, IN, _, _, _, _ = build_natural_animations(arm_obj)

    sanitize_rig_for_threejs(arm_obj, export_meshes)

    _reset_pose(arm_obj)
    arm_obj.animation_data.action = None
    bpy.ops.object.select_all(action='DESELECT')
    arm_obj.select_set(True)
    for m_o in export_meshes:
        m_o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        use_selection=True,
        export_format='GLB',
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_animations=True,
        export_animation_mode='NLA_TRACKS',
        export_materials='EXPORT',
    )
    print(f'[GLB-V4] Exported realistic Chemist: {os.path.getsize(GLB_OUT)//1024} KB', flush=True)
    if '--glb-only' not in sys.argv:
        render_studio_portraits(arm_obj, F, IN)


if __name__ == '__main__':
    main()
