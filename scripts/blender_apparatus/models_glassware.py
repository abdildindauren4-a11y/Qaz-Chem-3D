import bpy, math
from mathutils import Vector
from core import (glass, liquid_mat, mat, tex_mat, rounded, sphere_pts, vessel, liquid,
                  r_at, vol_to_z, decal_band, spout, box, cyl, lathe, box_uv)

def build_erlenmeyer(tex):
    g = glass('GLASS_boro')
    O = rounded([(0, 0), (0.036, 0), (0.0425, 0.018), (0.017, 0.112), (0.017, 0.140), (0.0195, 0.145)],
                [0, 0.008, 0.014, 0.010, 0.003, 0], n=8)
    _, O, I = vessel('Erlenmeyer_Glass', O, 0.0022, g, seg=72)
    z_liq = vol_to_z(I, 155e-6)
    liquid('Erlenmeyer_Liquid', I, z_liq, liquid_mat('phenolphthalein', (0.92, 0.12, 0.52)), seg=72)
    decal_band('Erlenmeyer_Scale', lambda z: r_at(O, z), 0.022, 0.102, 72,
               tex_mat('MAT_ErlenScale', tex['erlen_scale'], rough=0.35), center=-90)
    # PTFE magnetic stir bar inside bottom
    ptfe = mat('MAT_PTFE', (0.96, 0.97, 0.98), 0.0, 0.22, coat=0.3)
    cyl('StirBar_Core', 0.0038, 0.026, (0, 0, 0.0062), ptfe, rot=(0, math.pi / 2, 0.35), verts=28)

def build_beaker(tex):
    g = glass('GLASS_boro')
    O = rounded([(0, 0), (0.038, 0), (0.0405, 0.008), (0.0405, 0.106), (0.0432, 0.112)],
                [0, 0.006, 0.006, 0.004, 0], n=7)
    sp = spout(-90, 0.094, 0.112, 0.0065, 0.0014)
    _, O, I = vessel('Beaker_Glass', O, 0.0023, g, seg=72, deform=sp)
    z_liq = vol_to_z(I, 260e-6)
    liquid('Beaker_Liquid', I, z_liq, liquid_mat('cuso4_azure', (0.04, 0.44, 0.94)), seg=72)
    decal_band('Beaker_Scale', lambda z: r_at(O, z), 0.018, 0.096, 68,
               tex_mat('MAT_BeakerScale', tex['beaker_scale'], rough=0.35), center=-20)
    # Glass stirring rod resting diagonally on spout
    rod = cyl('Glass_StirRod', 0.0028, 0.165, (0.0, -0.006, 0.078), g, rot=(math.radians(21), 0, 0), verts=28)

def build_burette(tex):
    g = glass('GLASS_boro')
    ptfe = mat('MAT_PTFE_W', (0.96, 0.96, 0.97), 0, 0.25)
    viton = mat('MAT_PTFE_Blu', (0.12, 0.36, 0.78), 0, 0.32)
    steel = mat('MAT_Steel', (0.76, 0.78, 0.81), 0.92, 0.22)
    base_m = mat('MAT_PorcelainBase', (0.93, 0.94, 0.95), 0.0, 0.18, coat=0.6)
    # Porcelain titration stand + rod + double burette clamp
    box('Stand_Base', (0.15, 0.11, 0.014), (0, 0.01, 0.007), base_m, bevel=0.003)
    cyl('Stand_Rod', 0.0048, 0.56, (-0.048, 0.03, 0.285), steel, verts=32)
    box('Clamp_Arm', (0.052, 0.014, 0.014), (-0.022, 0.015, 0.34), steel, bevel=0.002)
    cyl('Clamp_Boss', 0.009, 0.024, (-0.048, 0.03, 0.34), mat('MAT_Anodized', (0.16, 0.18, 0.22), 0.7, 0.35))
    # Burette body: capillary tip z=0.055..0.095, valve barrel z=0.095..0.118, graduated tube z=0.118..0.520
    O = rounded([(0.0014, 0.055), (0.0032, 0.082), (0.0068, 0.102), (0.0068, 0.515), (0.0082, 0.522)],
                [0, 0.003, 0.004, 0.002, 0], n=5)
    _, O, I = vessel('Burette_Tube', O, 0.0014, g, seg=56, open_bottom=True)
    liquid('Burette_KMnO4', [(0, 0.112)] + [p for p in I if p[1] >= 0.112], 0.465,
           liquid_mat('kmno4', (0.42, 0.03, 0.52)), seg=56, men=0.0008)
    decal_band('Burette_Scale', lambda z: r_at(O, z), 0.135, 0.495, 95,
               tex_mat('MAT_BurScale', tex['burette'], rough=0.35), center=-90)
    # PTFE Stopcock assembly at z=0.106
    cyl('Stopcock_Sleeve', 0.0086, 0.026, (0, 0, 0.106), g, rot=(0, math.pi / 2, 0), verts=36)
    cyl('Stopcock_Plug', 0.0068, 0.044, (0, 0, 0.106), ptfe, rot=(0, math.pi / 2, 0), verts=36)
    box('Stopcock_Handle', (0.005, 0.012, 0.036), (0.023, 0, 0.106), viton, bevel=0.0015)
    cyl('Stopcock_Nut', 0.0082, 0.006, (-0.021, 0, 0.106), viton, rot=(0, math.pi / 2, 0), verts=24)
    # Hanging droplet + receiving mini flask on porcelain base
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0021, location=(0, 0, 0.051), segments=24, ring_count=16)
    dr = bpy.context.active_object; dr.name = 'Titration_Drop'; dr.data.materials.append(liquid_mat('kmno4_d', (0.48, 0.04, 0.58)))

def build_volumetric(tex):
    g = glass('GLASS_boro')
    frost = glass('GLASS_Frosted', (0.95, 0.97, 0.99), rough=0.34, ior=1.47)
    # Flat bottom -> pear bulb -> long slender calibrated neck -> ground joint
    O = rounded([(0, 0), (0.028, 0), (0.043, 0.036), (0.041, 0.068), (0.0095, 0.122),
                 (0.0095, 0.212), (0.0112, 0.232), (0.0126, 0.236)],
                [0, 0.008, 0.022, 0.024, 0.016, 0.004, 0.002, 0], n=8)
    _, O, I = vessel('Volumetric_Glass', O, 0.0020, g, seg=72)
    liquid('Volumetric_Liquid', I, 0.168, liquid_mat('dichromate', (0.96, 0.36, 0.03)), seg=72, men=0.0009)
    # Ring calibration line at z=0.168
    ring_m = mat('MAT_EtchRing', (0.95, 0.97, 1.0), 0, 0.35, emission=(0.9, 0.95, 1.0), emission_strength=0.15)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.0097, minor_radius=0.00038, location=(0, 0, 0.168), major_segments=64, minor_segments=12)
    rg = bpy.context.active_object; rg.name = 'Calibration_Ring'; rg.data.materials.append(ring_m)
    decal_band('Volumetric_Label', lambda z: r_at(O, z), 0.026, 0.074, 65,
               tex_mat('MAT_VolMark', tex['vol_mark'], rough=0.35), center=-90)
    # Frosted ground sleeve + octagonal PE stopper
    cyl('Ground_Neck_Frost', 0.0113, 0.020, (0, 0, 0.222), frost, verts=48)
    pe = mat('MAT_Stopper_PE', (0.94, 0.95, 0.97), 0, 0.28, sss=0.2)
    cyl('Stopper_Plug', 0.0092, 0.022, (0, 0, 0.228), pe, verts=36)
    cyl('Stopper_FinHead', 0.0165, 0.011, (0, 0, 0.243), pe, verts=8)

def build_test_tube_rack(tex):
    wood_m = tex_mat('MAT_OakWood', tex['wood'], rough=0.42, alpha=False)
    brass = mat('MAT_Brass', (0.85, 0.68, 0.28), 0.94, 0.20)
    g = glass('GLASS_boro')
    # Rack frame: bottom deck, upper hole deck, 2 side pillars, 2 brass tie rods
    b0 = box('Rack_Bottom', (0.215, 0.062, 0.012), (0, 0, 0.006), wood_m, bevel=0.002); box_uv(b0, 6)
    b1 = box('Rack_TopDeck', (0.215, 0.062, 0.010), (0, 0, 0.088), wood_m, bevel=0.002); box_uv(b1, 6)
    for sx in (-0.098, 0.098):
        p = box(f'Rack_Pillar_{sx:+.2f}', (0.014, 0.058, 0.118), (sx, 0, 0.059), wood_m, bevel=0.002); box_uv(p, 6)
    for sy in (-0.022, 0.022):
        cyl(f'Rack_BrassPin_{sy:+.2f}', 0.0026, 0.222, (0, sy, 0.048), brass, rot=(0, math.pi / 2, 0), verts=24)
    colors = [
        ('Cu2_Blue', (0.05, 0.46, 0.96), 0.096),
        ('Fe3_Amber', (0.82, 0.34, 0.04), 0.088),
        ('MnO4_Violet', (0.48, 0.04, 0.62), 0.102),
        ('Cr2O7_Orange', (0.95, 0.38, 0.03), 0.092),
        ('Ni2_Emerald', (0.06, 0.72, 0.36), 0.098),
        ('Co2_Rose', (0.88, 0.16, 0.32), 0.085),
    ]
    base_prof = sphere_pts(0.020, 0.0080, -90, 0, 12) + [(0.0080, 0.148), (0.0094, 0.152)]
    for i, (nm, col, lvl) in enumerate(colors):
        x = -0.075 + i * 0.030
        cyl(f'Rack_WellRim_{i}', 0.0096, 0.0115, (x, 0, 0.088), brass, verts=32)
        _, _, I = vessel(f'TestTube_{i}_{nm}', base_prof, 0.0011, g, seg=44, loc=(x, 0, 0))
        liquid(f'TestTube_Liq_{i}', I, lvl, liquid_mat(nm, col), seg=44, men=0.0009, loc=(x, 0, 0))

def build_ghs_bottles(tex):
    clear_g = glass('GLASS_boro')
    amber_g = glass('GLASS_Amber', (0.48, 0.20, 0.03), rough=0.02, ior=1.48)
    cap_blue = mat('MAT_GL45_Blue', (0.08, 0.32, 0.76), 0.0, 0.28)
    cap_red = mat('MAT_GL45_Red', (0.76, 0.12, 0.14), 0.0, 0.28)
    ring_pp = mat('MAT_PourRing', (0.85, 0.92, 0.98), 0.0, 0.32)
    O = rounded([(0, 0), (0.034, 0), (0.038, 0.008), (0.038, 0.105), (0.018, 0.132), (0.018, 0.152)],
                [0, 0.005, 0.006, 0.014, 0.008, 0], n=7)
    specs = [
        ('H2SO4', -0.092, amber_g, cap_red, 'lbl_h2so4', (0.95, 0.94, 0.88), 0.088),
        ('CuSO4', 0.0, clear_g, cap_blue, 'lbl_cuso4', (0.04, 0.45, 0.95), 0.096),
        ('KMnO4', 0.092, amber_g, cap_blue, 'lbl_kmno4', (0.38, 0.02, 0.48), 0.092),
    ]
    for nm, x, gm, cm, lk, lcol, lvl in specs:
        _, Oo, Ii = vessel(f'Bottle_{nm}', O, 0.0024, gm, seg=60, loc=(x, 0, 0))
        liquid(f'Bottle_Liq_{nm}', Ii, lvl, liquid_mat(f'bot_{nm}', lcol), seg=60, loc=(x, 0, 0))
        decal_band(f'Bottle_Label_{nm}', lambda z: r_at(Oo, z), 0.022, 0.094, 125,
                   tex_mat(f'MAT_{lk}', tex[lk], rough=0.42, alpha=False), center=-90, loc=(x, 0, 0))
        # Pouring ring + knurled GL45 screw cap
        cyl(f'PourRing_{nm}', 0.0195, 0.004, (x, 0, 0.136), ring_pp, verts=40)
        cyl(f'GL45_Cap_{nm}', 0.0218, 0.024, (x, 0, 0.149), cm, verts=32)
        for k in range(24):
            a = 2 * math.pi * k / 24
            cyl(f'Knurl_{nm}_{k}', 0.0011, 0.022, (x + 0.0218 * math.cos(a), 0.0218 * math.sin(a), 0.149), cm, verts=10)
