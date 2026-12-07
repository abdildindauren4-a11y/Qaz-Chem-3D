import bpy, math
from mathutils import Vector
from core import (glass, liquid_mat, flame_mat, mat, tex_mat, rounded, sphere_pts,
                  vessel, liquid, lathe, box, cyl, coll)

def _link_active(name, m):
    o = bpy.context.active_object; o.name = name
    for c in o.users_collection: c.objects.unlink(o)
    coll().objects.link(o); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o

def _curve_tube(name, pts, r, m):
    cd = bpy.data.curves.new(name, 'CURVE'); cd.dimensions = '3D'
    cd.bevel_depth = r; cd.bevel_resolution = 8; cd.resolution_u = 18
    sp = cd.splines.new('NURBS'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1.0)
    sp.use_endpoint_u = True
    o = bpy.data.objects.new(name, cd); coll().objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object; o.data.name = name
    o.data.materials.append(m); o.select_set(False)
    return o

def build_bunsen(tex):
    iron = mat('MAT_CastIron', (0.11, 0.13, 0.16), 0.72, 0.46)
    brass = mat('MAT_BrassPol', (0.86, 0.69, 0.29), 0.96, 0.17)
    chrome = mat('MAT_Chrome', (0.82, 0.84, 0.87), 0.96, 0.16)
    rubber = mat('MAT_RubberHose', (0.58, 0.16, 0.12), 0.0, 0.68)
    # Stepped cast-iron heavy base
    base_p = rounded([(0, 0), (0.046, 0), (0.044, 0.008), (0.022, 0.020), (0.014, 0.032), (0, 0.032)],
                     [0, 0.002, 0.005, 0.005, 0.002, 0], n=5)
    lathe('Bunsen_Base', base_p, [iron], seg=64)
    # Brass gas manifold + needle thumbwheel + serrated gas barb + red rubber hose
    cyl('Bunsen_Manifold', 0.011, 0.026, (0, 0, 0.038), brass, verts=36)
    cyl('Needle_Stem', 0.0035, 0.024, (0, 0, 0.018), brass, verts=24)
    cyl('Needle_Wheel', 0.012, 0.0045, (0, 0, 0.012), brass, verts=32)
    for i in range(4):
        cyl(f'Gas_Barb_{i}', 0.0052 - i * 0.0003, 0.008, (0.016 + i * 0.006, 0, 0.036), brass, rot=(0, math.pi / 2, 0), verts=24)
    _curve_tube('Gas_Hose', [(0.038, 0, 0.036), (0.068, -0.01, 0.026), (0.095, -0.025, 0.006), (0.125, -0.04, 0.006)], 0.0056, rubber)
    # Rotating air collar with knurling + barrel + crown stabilizer
    cyl('Air_Collar', 0.0118, 0.024, (0, 0, 0.056), brass, verts=40)
    cyl('Burner_Barrel', 0.0088, 0.112, (0, 0, 0.114), chrome, verts=44)
    cyl('Flame_Crown', 0.0104, 0.012, (0, 0, 0.168), brass, verts=36)
    # Dual-zone roaring blue Bunsen flame (inner reducing cyan cone + outer oxidizing violet-blue)
    fl_in = [(0, 0.172), (0.0068, 0.180), (0.0042, 0.205), (0, 0.222)]
    fl_out = [(0, 0.171), (0.0105, 0.186), (0.0086, 0.228), (0.0035, 0.262), (0, 0.278)]
    lathe('Flame_InnerCone', fl_in, [flame_mat('inner', (0.18, 0.88, 1.0), 8.5, 0.78)], seg=40)
    lathe('Flame_OuterMantle', fl_out, [flame_mat('outer', (0.14, 0.42, 1.0), 4.2, 0.42)], seg=40)

def build_liebig(tex):
    g = glass('GLASS_boro')
    steel = mat('MAT_StandSteel', (0.75, 0.78, 0.81), 0.92, 0.24)
    iron = mat('MAT_StandBase', (0.13, 0.15, 0.19), 0.65, 0.48)
    mantle_m = mat('MAT_MantleBlue', (0.10, 0.30, 0.62), 0.25, 0.36)
    sil = mat('MAT_Silicone', (0.92, 0.46, 0.14), 0.0, 0.52)
    # Two laboratory retort stands
    for i, sx in enumerate((-0.145, 0.135)):
        box(f'StandBase_{i}', (0.12, 0.15, 0.012), (sx, 0, 0.006), iron, bevel=0.002)
        cyl(f'StandRod_{i}', 0.0048, 0.44, (sx, -0.048, 0.225), steel, verts=28)
    # Electric heating mantle + round-bottom boiling flask at x=-0.145
    cyl('Heating_Mantle', 0.058, 0.068, (-0.145, 0, 0.046), mantle_m, verts=48)
    rbf = sphere_pts(0.102, 0.044, -90, 62, 18) + [(-0.145 * 0 + 0.013, 0.148), (0.013, 0.195), (0.015, 0.198)]
    _, _, I_rbf = vessel('Boiling_RBF', rbf, 0.0022, g, seg=56, loc=(-0.145, 0, 0))
    liquid('Boiling_Liquid', I_rbf, 0.104, liquid_mat('wine_mix', (0.72, 0.14, 0.26)), seg=56, loc=(-0.145, 0, 0))
    # Stillhead + Thermometer at x=-0.145, z=0.195..0.34
    cyl('Stillhead_Stem', 0.0115, 0.075, (-0.145, 0, 0.232), g, verts=36)
    cyl('Thermometer_Stem', 0.0038, 0.135, (-0.145, 0, 0.312), g, verts=24)
    cyl('Thermometer_Capillary', 0.0012, 0.11, (-0.145, 0, 0.295), mat('MAT_RedSpirit', (0.88, 0.08, 0.10), 0, 0.2), verts=16)
    # Liebig angled condenser from (-0.135, 0, 0.245) down to (0.115, 0, 0.145)
    ang = math.atan2(0.100, 0.250)  # slope ~21.8 deg
    rot = (0, math.pi / 2 + ang, 0)
    mid = (-0.010, 0, 0.195)
    cyl('Condenser_InnerTube', 0.0065, 0.30, mid, g, rot=rot, verts=36)
    cyl('Condenser_WaterJacket', 0.0155, 0.20, mid, g, rot=rot, verts=44)
    cyl('Condenser_Coolant', 0.0138, 0.194, mid, liquid_mat('coolant', (0.55, 0.86, 0.99)), rot=rot, verts=40)
    # Coolant hoses
    _curve_tube('Hose_WaterIn', [(0.068, 0.015, 0.164), (0.09, 0.055, 0.11), (0.11, 0.075, 0.01)], 0.0042, sil)
    _curve_tube('Hose_WaterOut', [(-0.088, 0.015, 0.226), (-0.11, 0.055, 0.15), (-0.13, 0.075, 0.01)], 0.0042, sil)
    # Receiving adapter + distillate Erlenmeyer at x=0.145
    _curve_tube('Vacuum_Takeoff', [(0.115, 0, 0.145), (0.142, 0, 0.132), (0.148, 0, 0.108)], 0.007, g)
    er = rounded([(0, 0.012), (0.032, 0.012), (0.036, 0.025), (0.014, 0.098), (0.0155, 0.116)],
                 [0, 0.006, 0.010, 0.006, 0], n=6)
    _, _, I_rec = vessel('Receiving_Flask', er, 0.0020, g, seg=56, loc=(0.148, 0, 0))
    liquid('Distillate_Pure', I_rec, 0.042, liquid_mat('pure_h2o', (0.86, 0.96, 1.0)), seg=56, loc=(0.148, 0, 0))
    # Support clamps connecting rods to condenser & flask
    box('Clamp_Flask', (0.018, 0.048, 0.012), (-0.145, -0.024, 0.165), steel, bevel=0.002)
    box('Clamp_Condenser', (0.145, 0.048, 0.012), (0.065, -0.024, 0.168), steel, bevel=0.002)

def build_daniell(tex):
    g = glass('GLASS_boro')
    zn_m = mat('MAT_ZincMetal', (0.72, 0.75, 0.79), 0.94, 0.28)
    cu_m = mat('MAT_CopperMetal', (0.88, 0.46, 0.26), 0.96, 0.19)
    body_m = mat('MAT_MeterCase', (0.14, 0.16, 0.20), 0.2, 0.38)
    bk = rounded([(0, 0), (0.036, 0), (0.038, 0.008), (0.038, 0.098), (0.040, 0.103)], [0, 0.005, 0.005, 0.003, 0], n=6)
    # Left half-cell: Zn | ZnSO4 (colorless-faint) ; Right half-cell: Cu | CuSO4 (rich azure)
    for nm, sx, lcol, emat in [('Anode_Zn', -0.068, (0.88, 0.95, 0.99), zn_m),
                               ('Cathode_Cu', 0.068, (0.04, 0.46, 0.96), cu_m)]:
        _, _, I = vessel(f'HalfCell_{nm}', bk, 0.0022, g, seg=60, loc=(sx, 0, 0))
        liquid(f'Electrolyte_{nm}', I, 0.076, liquid_mat(nm, lcol), seg=60, loc=(sx, 0, 0))
        ex = sx - 0.016 if sx < 0 else sx + 0.016
        box(f'Electrode_Plate_{nm}', (0.0035, 0.026, 0.098), (ex, 0, 0.062), emat, bevel=0.0008)
        cyl(f'Binding_Post_{nm}', 0.0045, 0.014, (ex, 0, 0.116), mat('MAT_BrassTerm', (0.85, 0.68, 0.28), 0.95, 0.2))
    # U-shaped KCl Agar Salt Bridge linking the two beakers
    _curve_tube('SaltBridge_Glass', [(-0.048, 0, 0.042), (-0.048, 0, 0.122), (0, 0, 0.138),
                                     (0.048, 0, 0.122), (0.048, 0, 0.042)], 0.0072, g)
    _curve_tube('SaltBridge_Agar', [(-0.048, 0, 0.044), (-0.048, 0, 0.121), (0, 0, 0.137),
                                    (0.048, 0, 0.121), (0.048, 0, 0.044)], 0.0052,
                mat('MAT_AgarGel', (0.92, 0.95, 0.88), 0, 0.25, alpha=0.65))
    # Digital Voltmeter unit behind/between with tilted face & LCD +1.102 V
    box('Voltmeter_Housing', (0.105, 0.068, 0.072), (0, 0.095, 0.036), body_m, bevel=0.004)
    scr = box('Voltmeter_LCD', (0.086, 0.003, 0.038), (0, 0.060, 0.046),
              tex_mat('MAT_VoltLCD', tex['lcd_volt'], rough=0.18, alpha=False, emission=1.15))
    # UV map front face of LCD cleanly
    me = scr.data; uv = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = ((co.x + 0.043) / 0.086, (co.z + 0.019) / 0.038)
    _curve_tube('Lead_Black_Anode', [(-0.084, 0, 0.120), (-0.095, 0.045, 0.135), (-0.032, 0.062, 0.018)], 0.0024,
                mat('MAT_WireBlk', (0.08, 0.09, 0.11), 0, 0.45))
    _curve_tube('Lead_Red_Cathode', [(0.084, 0, 0.120), (0.095, 0.045, 0.135), (0.032, 0.062, 0.018)], 0.0024,
                mat('MAT_WireRed', (0.82, 0.12, 0.12), 0, 0.45))

def _uv_panel(o, w, h):
    me = o.data; uv = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    xs = [v.co.x for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    x0, x1 = min(xs), max(xs); z0, z1 = min(zs), max(zs)
    for p in me.polygons:
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = ((co.x - x0) / max(1e-6, x1 - x0), (co.z - z0) / max(1e-6, z1 - z0))

def build_balance(tex):
    body = mat('MAT_BalWhite', (0.92, 0.93, 0.95), 0.05, 0.26, coat=0.4)
    dark = mat('MAT_BalDark', (0.13, 0.15, 0.19), 0.25, 0.36)
    steel = mat('MAT_PanSteel', (0.84, 0.86, 0.89), 0.96, 0.15)
    g = glass('GLASS_Shield', (0.96, 0.99, 1.0), rough=0.015, ior=1.50)
    # Main precision housing + sloped front console + rear electronics tower
    box('Balance_Chassis', (0.20, 0.26, 0.062), (0, 0.01, 0.035), body, bevel=0.005)
    box('Balance_FrontConsole', (0.19, 0.065, 0.038), (0, -0.135, 0.022), dark, bevel=0.004)
    box('Balance_RearTower', (0.196, 0.052, 0.225), (0, 0.112, 0.145), dark, bevel=0.004)
    for sx in (-0.082, 0.082):
        for sy in (-0.10, 0.11):
            cyl(f'LevelFoot_{sx}_{sy}', 0.012, 0.008, (sx, sy, 0.004), dark, verts=24)
    # Backlit LCD display
    lcd = box('Balance_LCD', (0.115, 0.004, 0.042), (0, -0.166, 0.026),
              tex_mat('MAT_BalLCD', tex['lcd_balance'], rough=0.15, alpha=False, emission=1.2))
    _uv_panel(lcd, 0.115, 0.042)
    # Draft shield glass panels (left, right, top, front) with aluminum rails + handles
    box('Shield_Left', (0.0035, 0.168, 0.175), (-0.088, 0.002, 0.154), g)
    box('Shield_Right', (0.0035, 0.168, 0.175), (0.088, 0.002, 0.154), g)
    box('Shield_Front', (0.174, 0.0035, 0.175), (0, -0.082, 0.154), g)
    box('Shield_Top', (0.178, 0.170, 0.0035), (0, 0.002, 0.242), g)
    # Stainless weighing chamber floor + circular weighing pan + watch glass + CuSO4 crystals
    cyl('Weighing_Ring', 0.056, 0.004, (0, 0.002, 0.068), dark, verts=48)
    cyl('Weighing_Pan', 0.045, 0.005, (0, 0.002, 0.076), steel, verts=56)
    wg = [(0, 0.080), (0.022, 0.082), (0.034, 0.088), (0.032, 0.0895), (0, 0.0815)]
    lathe('Watch_Glass', wg, [g], seg=48, loc=(0, 0.002, 0))
    cryst_m = mat('MAT_CuSO4_Crystal', (0.05, 0.42, 0.96), 0.0, 0.18, ior=1.54, transmission=0.65)
    for k in range(18):
        a = k * 2.399; r = 0.004 + (k % 5) * 0.0032
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.0036,
                                              location=(r * math.cos(a), 0.002 + r * math.sin(a), 0.0845 + (k % 3) * 0.002))
        _link_active(f'Crystal_{k}', cryst_m)

def build_ph_meter(tex):
    case_m = mat('MAT_PhCase', (0.15, 0.18, 0.23), 0.2, 0.34)
    white_m = mat('MAT_StirTop', (0.94, 0.95, 0.97), 0.0, 0.20, coat=0.5)
    arm_m = mat('MAT_ArmDark', (0.22, 0.25, 0.30), 0.55, 0.38)
    g = glass('GLASS_boro')
    # Meter console on left (x=-0.075)
    box('PhMeter_Console', (0.115, 0.155, 0.048), (-0.075, 0, 0.024), case_m, bevel=0.005)
    lcd = box('PhMeter_LCD', (0.092, 0.004, 0.040), (-0.075, -0.076, 0.030),
              tex_mat('MAT_PhLCD', tex['lcd_ph'], rough=0.16, alpha=False, emission=1.2))
    _uv_panel(lcd, 0.092, 0.040)
    # Articulated pantograph electrode arm reaching over to x=+0.072
    cyl('Arm_BasePivot', 0.014, 0.026, (-0.025, 0.045, 0.056), arm_m, verts=28)
    box('Arm_LowerSeg', (0.012, 0.016, 0.135), (-0.010, 0.045, 0.125), arm_m, bevel=0.002)
    box('Arm_UpperSeg', (0.105, 0.016, 0.012), (0.032, 0.022, 0.192), arm_m, bevel=0.002)
    cyl('Electrode_Holder', 0.016, 0.014, (0.072, 0, 0.192), arm_m, verts=32)
    # Magnetic stirrer + 250mL beaker with pH 7.00 emerald buffer at x=+0.072
    box('Stirrer_Body', (0.118, 0.125, 0.032), (0.072, 0, 0.016), case_m, bevel=0.004)
    cyl('Stirrer_CeramicPlate', 0.048, 0.004, (0.072, 0, 0.034), white_m, verts=48)
    bk = rounded([(0, 0.036), (0.033, 0.036), (0.035, 0.044), (0.035, 0.126), (0.037, 0.130)],
                 [0, 0.004, 0.004, 0.003, 0], n=6)
    _, _, I = vessel('Buffer_Beaker', bk, 0.0020, g, seg=56, loc=(0.072, 0, 0))
    liquid('Buffer_pH7', I, 0.102, liquid_mat('ph7_buf', (0.06, 0.72, 0.42)), seg=56, loc=(0.072, 0, 0))
    # Glass combination pH electrode + internal Ag/AgCl reference wire + sensing glass bulb
    cyl('Ph_ProbeBody', 0.0062, 0.138, (0.072, 0, 0.134), g, verts=36)
    cyl('Ph_ProbeCap', 0.0078, 0.028, (0.072, 0, 0.208), mat('MAT_CapBlue', (0.10, 0.38, 0.82), 0, 0.3), verts=32)
    cyl('AgAgCl_RefWire', 0.0009, 0.125, (0.072, 0, 0.128), mat('MAT_Silver', (0.90, 0.91, 0.93), 0.98, 0.12), verts=16)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0056, location=(0.072, 0, 0.063), segments=28, ring_count=18)
    _link_active('Ph_GlassSensingBulb', glass('GLASS_PhMembrane', (0.82, 0.93, 1.0), rough=0.01, ior=1.49))
    _curve_tube('Ph_CoaxCable', [(0.072, 0, 0.222), (0.035, 0.04, 0.245), (-0.055, 0.075, 0.11), (-0.075, 0.08, 0.038)],
                0.0026, mat('MAT_CableGray', (0.28, 0.31, 0.35), 0, 0.48))

def build_kipps(tex):
    g = glass('GLASS_boro')
    frost = glass('GLASS_Joint', (0.95, 0.97, 0.99), rough=0.34, ior=1.47)
    ptfe = mat('MAT_Stopcock_Kipp', (0.14, 0.42, 0.84), 0, 0.28)
    # Three-globe Kipp's gas generator: base hemisphere + middle reaction globe + top reservoir funnel globe
    O = ([(0, 0), (0.056, 0), (0.062, 0.012)] +
         sphere_pts(0.054, 0.056, -35, 58, 14) +
         [(0.024, 0.106)] +
         sphere_pts(0.158, 0.054, -62, 62, 16) +
         [(0.022, 0.212), (0.022, 0.236)] +
         sphere_pts(0.286, 0.050, -64, 65, 16) +
         [(0.018, 0.338), (0.020, 0.356)])
    O = rounded(O, 0.004, n=4)
    _, Oo, Ii = vessel('Kipps_ThreeGlobe', O, 0.0026, g, seg=64)
    # Long internal thistle stem from upper reservoir reaching down into bottom acid chamber
    cyl('Kipps_InternalStem', 0.0075, 0.218, (0, 0, 0.128), g, verts=36)
    cyl('Kipps_GroundNeck', 0.0235, 0.022, (0, 0, 0.224), frost, verts=44)
    # Dilute HCl acid in lower hemisphere + upper reservoir
    liquid('Kipps_AcidLower', [p for p in Ii if p[1] <= 0.105], 0.078, liquid_mat('hcl_dil', (0.86, 0.96, 0.99)), seg=64)
    liquid('Kipps_AcidUpper', [(0.008, 0.240)] + [p for p in Ii if p[1] >= 0.240], 0.296,
           liquid_mat('hcl_up', (0.86, 0.96, 0.99)), seg=64)
    # Granular marble CaCO3 / Zn chunks resting on perforated ring in middle globe (z ~ 0.125..0.155)
    marble = mat('MAT_MarbleCaCO3', (0.91, 0.90, 0.86), 0.0, 0.46)
    Zn_m = mat('MAT_ZincGranule', (0.68, 0.72, 0.76), 0.92, 0.30)
    for k in range(22):
        a = k * 2.399; r = 0.020 + (k % 4) * 0.007
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.0068,
                                              location=(r * math.cos(a), r * math.sin(a), 0.126 + (k % 3) * 0.008))
        _link_active(f'Granule_{k}', Zn_m if k % 2 == 0 else marble)
    # Side gas-outlet tubulature + glass stopcock on middle globe (z=0.168)
    cyl('Gas_SideArm', 0.0068, 0.062, (0.072, 0, 0.168), g, rot=(0, math.pi / 2, 0), verts=32)
    cyl('Gas_Stopcock', 0.0058, 0.032, (0.082, 0, 0.168), ptfe, rot=(math.pi / 2, 0, 0), verts=28)
    box('Gas_ValveHandle', (0.022, 0.006, 0.009), (0.082, -0.018, 0.168), ptfe, bevel=0.0015)
