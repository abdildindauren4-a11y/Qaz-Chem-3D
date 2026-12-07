import bpy, math
from mathutils import Vector
from core import (glass, liquid_mat, flame_mat, mat, tex_mat, rounded, sphere_pts,
                  vessel, liquid, lathe, box, cyl, decal_band, r_at, coll)
from models_apparatus import _link_active, _curve_tube, _uv_panel

def build_hoffmann(tex):
    g = glass('GLASS_boro')
    steel = mat('MAT_StandSt', (0.76, 0.79, 0.82), 0.92, 0.22)
    iron = mat('MAT_BaseIron', (0.13, 0.15, 0.19), 0.65, 0.46)
    pt_m = mat('MAT_Platinum', (0.91, 0.92, 0.95), 0.98, 0.10)
    ptfe = mat('MAT_PTFE_Tap', (0.12, 0.38, 0.82), 0, 0.28)
    rub = mat('MAT_StopperBlk', (0.10, 0.11, 0.13), 0, 0.62)
    # Stand + DC Power Supply on right
    box('Hoff_Base', (0.24, 0.14, 0.014), (-0.03, 0, 0.007), iron, bevel=0.003)
    cyl('Hoff_Rod', 0.005, 0.48, (-0.03, 0.042, 0.245), steel, verts=28)
    box('Hoff_ClampBar', (0.14, 0.016, 0.014), (-0.03, 0.018, 0.26), steel, bevel=0.002)
    # Left Cathode H2 tube (x=-0.085, 2 volumes gas -> lower liquid z=0.255) & Right Anode O2 tube (x=+0.025, 1 vol gas -> z=0.335)
    for nm, sx, z_liq in [('Cathode_H2', -0.085, 0.255), ('Anode_O2', 0.025, 0.335)]:
        tb = [(0.0095, 0.058), (0.0095, 0.405), (0.0038, 0.425), (0.0038, 0.455)]
        _, Oo, Ii = vessel(f'GasTube_{nm}', tb, 0.0014, g, seg=44, open_bottom=True, loc=(sx, 0, 0))
        liquid(f'Electrolyte_{nm}', [(0, 0.062)] + [p for p in Ii if p[1] >= 0.062], z_liq,
               liquid_mat('h2so4_aq', (0.72, 0.91, 0.99)), seg=44, loc=(sx, 0, 0))
        decal_band(f'Scale_{nm}', lambda z: 0.0096, 0.11, 0.39, 85,
                   tex_mat(f'MAT_HSc_{nm}', tex['burette'], rough=0.35), center=-90, loc=(sx, 0, 0))
        cyl(f'Stopper_{nm}', 0.0092, 0.018, (sx, 0, 0.056), rub, verts=32)
        box(f'PtFoil_{nm}', (0.0008, 0.009, 0.042), (sx, 0, 0.092), pt_m)
        cyl(f'Tap_{nm}', 0.0048, 0.026, (sx, 0, 0.432), ptfe, rot=(0, math.pi / 2, 0), verts=24)
    # Crossbar at z=0.105 + central reservoir thistle tube + top funnel bulb at x=-0.030
    cyl('Cross_Manifold', 0.0068, 0.112, (-0.030, 0, 0.105), g, rot=(0, math.pi / 2, 0), verts=32)
    res = [(0.0065, 0.105), (0.0065, 0.385)] + sphere_pts(0.432, 0.034, -72, 65, 16) + [(0.014, 0.472), (0.016, 0.478)]
    _, _, Ir = vessel('Central_Reservoir', rounded(res, 0.003, n=4), 0.0016, g, seg=48, open_bottom=True, loc=(-0.030, 0, 0))
    liquid('Reservoir_Liq', [(0, 0.106)] + [p for p in Ir if p[1] >= 0.106], 0.438,
           liquid_mat('h2so4_res', (0.72, 0.91, 0.99)), seg=48, loc=(-0.030, 0, 0))
    # DC Power Supply Box at x=+0.125
    psu = box('DC_PowerSupply', (0.105, 0.13, 0.078), (0.125, 0, 0.039), mat('MAT_PSUDark', (0.15, 0.18, 0.23), 0.25, 0.35), bevel=0.004)
    lcd = box('PSU_LCD', (0.084, 0.004, 0.038), (0.125, -0.064, 0.046),
              tex_mat('MAT_PsuLCD', tex['lcd_power'], rough=0.16, alpha=False, emission=1.2))
    _uv_panel(lcd, 0.084, 0.038)
    _curve_tube('Wire_Cathode', [(-0.085, 0, 0.045), (-0.04, -0.04, 0.018), (0.095, -0.065, 0.016)], 0.0022, mat('MAT_BlkW', (0.08, 0.09, 0.11), 0, 0.45))
    _curve_tube('Wire_Anode', [(0.025, 0, 0.045), (0.065, -0.04, 0.018), (0.145, -0.065, 0.016)], 0.0022, mat('MAT_RedW', (0.84, 0.12, 0.12), 0, 0.45))

def build_soxhlet(tex):
    g = glass('GLASS_boro')
    steel = mat('MAT_SoxSteel', (0.76, 0.78, 0.81), 0.92, 0.22)
    mantle = mat('MAT_SoxMantle', (0.11, 0.32, 0.66), 0.25, 0.35)
    thimble_m = mat('MAT_Cellulose', (0.94, 0.92, 0.86), 0, 0.78)
    # Stand + Heating mantle + Boiling RBF with emerald chlorophyll-ethanol extract
    box('Sox_Base', (0.15, 0.16, 0.014), (0, 0, 0.007), mat('MAT_SoxIron', (0.13, 0.15, 0.19), 0.6, 0.46), bevel=0.003)
    cyl('Sox_Rod', 0.005, 0.56, (-0.055, 0.045, 0.285), steel, verts=28)
    cyl('Sox_Mantle', 0.056, 0.065, (0, 0, 0.046), mantle, verts=48)
    rbf = sphere_pts(0.098, 0.042, -90, 62, 16) + [(0.013, 0.142), (0.014, 0.168)]
    _, _, Ib = vessel('Sox_BoilingFlask', rbf, 0.0020, g, seg=52)
    liquid('Sox_ExtractBoiling', Ib, 0.102, liquid_mat('chlorophyll', (0.05, 0.58, 0.22)), seg=52)
    # Soxhlet Extractor Chamber (z=0.168..0.315) + Cellulose Thimble + Vapor Arm + Siphon Capillary
    ch = [(0.012, 0.168), (0.012, 0.192), (0.022, 0.204), (0.022, 0.305), (0.014, 0.318), (0.014, 0.335)]
    vessel('Sox_Chamber', rounded(ch, 0.003, n=4), 0.0018, g, seg=52, open_bottom=True)
    cyl('Cellulose_Thimble', 0.0155, 0.072, (0, 0, 0.244), thimble_m, verts=36)
    cyl('Botanical_Sample', 0.0135, 0.046, (0, 0, 0.236), mat('MAT_PlantSample', (0.14, 0.42, 0.16), 0, 0.85), verts=28)
    _curve_tube('Vapor_SideArm', [(0.011, 0, 0.180), (0.036, 0, 0.198), (0.036, 0, 0.295), (0.020, 0, 0.308)], 0.0046, g)
    _curve_tube('Siphon_Capillary', [(-0.019, 0, 0.208), (-0.031, 0, 0.215), (-0.031, 0, 0.278),
                                     (-0.024, 0, 0.282), (-0.024, 0, 0.182), (-0.008, 0, 0.175)], 0.0022, g)
    # Allihn 5-Bulb Reflux Condenser (z=0.335..0.535)
    cyl('Allihn_OuterJacket', 0.019, 0.175, (0, 0, 0.432), g, verts=44)
    cyl('Allihn_Coolant', 0.0172, 0.168, (0, 0, 0.432), liquid_mat('sox_cool', (0.62, 0.89, 0.99)), verts=40)
    for k in range(5):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0105, location=(0, 0, 0.368 + k * 0.032), segments=28, ring_count=16)
        _link_active(f'Allihn_Bulb_{k}', g)
    cyl('Allihn_TopNeck', 0.011, 0.036, (0, 0, 0.532), g, verts=32)
    box('Clamp_Sox', (0.056, 0.044, 0.012), (-0.028, 0.022, 0.255), steel, bevel=0.002)
    box('Clamp_Allihn', (0.056, 0.044, 0.012), (-0.028, 0.022, 0.432), steel, bevel=0.002)

def build_sep_funnel(tex):
    g = glass('GLASS_boro')
    brass = mat('MAT_RingBrass', (0.85, 0.68, 0.28), 0.94, 0.20)
    steel = mat('MAT_SepSteel', (0.76, 0.78, 0.81), 0.92, 0.22)
    ptfe = mat('MAT_SepPTFE', (0.95, 0.96, 0.98), 0, 0.24)
    # Retort stand + brass ring support + receiving beaker below
    box('Sep_StandBase', (0.16, 0.15, 0.014), (0, 0.01, 0.007), mat('MAT_SepIron', (0.13, 0.15, 0.19), 0.65, 0.45), bevel=0.003)
    cyl('Sep_Rod', 0.005, 0.46, (-0.058, 0.042, 0.235), steel, verts=28)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.042, minor_radius=0.0035, location=(0, 0, 0.255), major_segments=48, minor_segments=14)
    _link_active('Brass_SupportRing', brass)
    box('Ring_Stem', (0.042, 0.042, 0.007), (-0.032, 0.021, 0.255), brass, bevel=0.001)
    # Receiving beaker (z=0.014..0.096) with violet extracted CCl4/I2 layer
    bk = rounded([(0, 0.014), (0.028, 0.014), (0.030, 0.020), (0.030, 0.092), (0.032, 0.096)], 0.003, n=5)
    _, _, Ibk = vessel('Receiving_Beaker', bk, 0.0018, g, seg=48)
    liquid('Extracted_Organic', Ibk, 0.038, liquid_mat('i2_ccl4', (0.58, 0.05, 0.68)), seg=48)
    # Squibb Pear Separatory Funnel: stem z=0.115..0.175, pear cone z=0.175..0.345, neck z=0.345..0.378
    sf = [(0.0035, 0.115), (0.0055, 0.168), (0.046, 0.278), (0.044, 0.312), (0.013, 0.352), (0.0145, 0.376)]
    _, _, Isf = vessel('SepFunnel_Body', rounded(sf, [0, 0.004, 0.022, 0.018, 0.008, 0], n=7), 0.0020, g, seg=64, open_bottom=True)
    # Two immiscible layers! Lower violet I2 in CCl4 (z=0.172..0.248), upper golden aqueous KI/I3- (z=0.249..0.302)
    low_pts = [(0, 0.172)] + [p for p in Isf if 0.172 <= p[1] <= 0.255]
    liquid('Phase_Lower_CCl4_I2', low_pts, 0.248, liquid_mat('phase_org', (0.56, 0.04, 0.66)), seg=64, men=0.0005)
    up_pts = [(r_at(Isf, 0.249) - 0.0005, 0.249), (0, 0.249)]
    up_wall = [(0, 0.249), (r_at(Isf, 0.249) - 0.0005, 0.249)] + [p for p in Isf if p[1] > 0.249]
    liquid('Phase_Upper_Aqueous', up_wall, 0.302, liquid_mat('phase_aq', (0.92, 0.66, 0.12)), seg=64)
    # PTFE Stopcock at z=0.156 + PE Stopper at z=0.382
    cyl('Sep_StopcockPlug', 0.0072, 0.042, (0, 0, 0.156), ptfe, rot=(0, math.pi / 2, 0), verts=32)
    box('Sep_StopcockHandle', (0.005, 0.011, 0.032), (0.022, 0, 0.156), mat('MAT_SepBlu', (0.12, 0.38, 0.82), 0, 0.28), bevel=0.0015)
    cyl('Sep_TopStopper', 0.0125, 0.022, (0, 0, 0.380), ptfe, verts=32)
    cyl('Sep_StopperGrip', 0.019, 0.009, (0, 0, 0.394), ptfe, verts=8)

def build_buchner(tex):
    g = glass('GLASS_HeavyBoro')
    porc = mat('MAT_PorcelainGlaze', (0.96, 0.97, 0.98), 0, 0.12, coat=0.75)
    neo = mat('MAT_NeopreneCone', (0.09, 0.10, 0.12), 0, 0.58)
    vac_hose = mat('MAT_VacRubber', (0.68, 0.14, 0.12), 0, 0.62)
    # Heavy-wall side-arm Büchner vacuum flask (z=0..0.155)
    bf = rounded([(0, 0), (0.044, 0), (0.048, 0.018), (0.020, 0.125), (0.020, 0.154), (0.023, 0.158)],
                 [0, 0.008, 0.014, 0.008, 0.003, 0], n=7)
    _, _, Ibf = vessel('Vacuum_Flask', bf, 0.0034, g, seg=64)
    liquid('Clear_Filtrate', Ibf, 0.044, liquid_mat('filtrate_kno3', (0.88, 0.96, 1.0)), seg=64)
    # Side vacuum barb + heavy vacuum tubing
    cyl('Vacuum_SideBarb', 0.0052, 0.034, (0.032, 0, 0.126), g, rot=(0, math.pi / 2, 0), verts=28)
    _curve_tube('Vacuum_Hose', [(0.046, 0, 0.126), (0.082, -0.015, 0.095), (0.115, -0.03, 0.012), (0.145, -0.04, 0.008)], 0.0062, vac_hose)
    # Conical neoprene rubber seal + Glazed Porcelain Büchner Funnel (z=0.145..0.248)
    cyl('Neoprene_Adapter', 0.022, 0.024, (0, 0, 0.156), neo, verts=40)
    pf = [(0.0065, 0.112), (0.0085, 0.168), (0.044, 0.194), (0.046, 0.246), (0.0485, 0.250)]
    vessel('Buchner_PorcelainFunnel', rounded(pf, 0.004, n=5), 0.0035, porc, seg=64, open_bottom=True)
    cyl('Perforated_Plate', 0.0415, 0.003, (0, 0, 0.198), porc, verts=56)
    cyl('Filter_Paper', 0.0405, 0.0012, (0, 0, 0.2005), mat('MAT_FilterPaper', (0.98, 0.98, 0.97), 0, 0.85), verts=56)
    # Bright golden-yellow PbI2 ("Golden Rain") crystalline precipitate cake on filter paper!
    pbi2 = mat('MAT_PbI2_Gold', (0.98, 0.78, 0.04), 0.18, 0.24, coat=0.4)
    cyl('PbI2_FilterCake', 0.035, 0.0045, (0, 0, 0.203), pbi2, verts=48)

def build_calorimeter(tex):
    steel = mat('MAT_CalorSteel', (0.78, 0.81, 0.85), 0.94, 0.22)
    copper = mat('MAT_CalorCu', (0.88, 0.45, 0.24), 0.95, 0.18)
    ebonite = mat('MAT_CalorLid', (0.13, 0.15, 0.19), 0.15, 0.34)
    # Outer brushed stainless thermal jacket + insulating air/foam ring + inner copper vessel visible
    out_p = rounded([(0, 0), (0.062, 0), (0.064, 0.006), (0.064, 0.148), (0.066, 0.152)], 0.003, n=5)
    vessel('Calorimeter_OuterJacket', out_p, 0.003, steel, seg=64)
    in_p = rounded([(0, 0.018), (0.046, 0.018), (0.048, 0.024), (0.048, 0.146)], 0.003, n=5)
    _, _, Icu = vessel('Calorimeter_InnerCopperCup', in_p, 0.002, copper, seg=56)
    liquid('Calorimeter_WaterBath', Icu, 0.118, liquid_mat('calor_h2o', (0.68, 0.89, 0.99)), seg=56)
    # Offset precision insulating lid (raised slightly / half-covering or mounted on posts to reveal copper cup + water!)
    cyl('Calorimeter_InsulatedLid', 0.067, 0.014, (0, 0, 0.160), ebonite, verts=64)
    # Stirrer loop rod + Precision Digital Thermometer console
    cyl('Stirrer_Shaft', 0.0022, 0.145, (-0.024, 0, 0.155), steel, verts=20)
    cyl('Stirrer_Grip', 0.007, 0.024, (-0.024, 0, 0.228), mat('MAT_RedGrip', (0.82, 0.14, 0.14), 0, 0.35), verts=24)
    cyl('Temp_SensorProbe', 0.0032, 0.155, (0.020, 0, 0.152), steel, verts=24)
    head = box('Thermometer_Head', (0.088, 0.036, 0.048), (0.020, -0.012, 0.242), ebonite, bevel=0.004)
    lcd = box('Calorimeter_LCD', (0.076, 0.003, 0.034), (0.020, -0.030, 0.242),
              tex_mat('MAT_CalLCD', tex['lcd_calor'], rough=0.16, alpha=False, emission=1.2))
    _uv_panel(lcd, 0.076, 0.034)
    for sx, col in [(-0.004, (0.84, 0.12, 0.12)), (0.004, (0.12, 0.38, 0.86))]:
        cyl(f'Ignition_Post_{sx}', 0.0045, 0.018, (sx, 0.028, 0.174), mat(f'MAT_Post_{sx}', col, 0.2, 0.3), verts=20)

def build_centrifuge(tex):
    body_w = mat('MAT_CentWhite', (0.93, 0.94, 0.96), 0.05, 0.24, coat=0.45)
    dark = mat('MAT_CentDark', (0.14, 0.17, 0.22), 0.2, 0.36)
    rotor_m = mat('MAT_RotorAnod', (0.08, 0.36, 0.78), 0.86, 0.24)
    poly_g = glass('GLASS_PolyLid', (0.94, 0.97, 1.0), rough=0.02, ior=1.58)
    g = glass('GLASS_boro')
    # Sleek benchtop housing + sloped front console + stainless rotor bowl
    box('Centrifuge_Chassis', (0.23, 0.25, 0.105), (0, 0.01, 0.052), body_w, bevel=0.008)
    box('Centrifuge_Console', (0.21, 0.058, 0.046), (0, -0.126, 0.026), dark, bevel=0.005)
    lcd = box('Centrifuge_LCD', (0.112, 0.004, 0.036), (0, -0.155, 0.028),
              tex_mat('MAT_CentLCD', tex['lcd_centri'], rough=0.15, alpha=False, emission=1.2))
    _uv_panel(lcd, 0.112, 0.036)
    cyl('Rotor_ChamberRim', 0.088, 0.016, (0, 0.015, 0.108), dark, verts=56)
    cyl('Rotor_Hub_6Place', 0.058, 0.038, (0, 0.015, 0.102), rotor_m, verts=48)
    cyl('Rotor_CenterNut', 0.014, 0.018, (0, 0.015, 0.126), mat('MAT_SilverNut', (0.85, 0.87, 0.90), 0.95, 0.18), verts=28)
    # 6 angled 15 mL conical Falcon centrifuge tubes (tilted 32 deg outward) with yellow pellet + azure supernatant
    cap_m = mat('MAT_FalconCap', (0.94, 0.42, 0.08), 0, 0.3)
    for k in range(6):
        a = k * math.pi / 3
        tx, ty = 0.042 * math.cos(a), 0.015 + 0.042 * math.sin(a)
        rot = (-0.52 * math.sin(a), 0.52 * math.cos(a), 0)
        cyl(f'FalconTube_{k}', 0.0078, 0.068, (tx, ty, 0.118), g, rot=rot, verts=28)
        cyl(f'Supernatant_{k}', 0.0066, 0.044, (tx, ty, 0.114), liquid_mat(f'sup_{k}', (0.08, 0.52, 0.94)), rot=rot, verts=24)
        cyl(f'FalconCap_{k}', 0.0092, 0.010, (tx * 1.35, 0.015 + (ty - 0.015) * 1.35, 0.146), cap_m, rot=rot, verts=24)
    # Hinged clear polycarbonate safety dome lid tilted open at 52 deg at the back!
    lid = cyl('Safety_DomeLid', 0.090, 0.018, (0, 0.095, 0.182), poly_g, rot=(math.radians(-52), 0, 0), verts=56)

def build_spectrophotometer(tex):
    case_w = mat('MAT_SpecBody', (0.92, 0.93, 0.96), 0.06, 0.25, coat=0.4)
    dark = mat('MAT_SpecDark', (0.12, 0.14, 0.18), 0.22, 0.36)
    quartz = glass('GLASS_QuartzUV', (0.98, 0.99, 1.0), rough=0.008, ior=1.46)
    # Optical bench chassis + open sample compartment in center + angled touchscreen display
    box('Spectro_Base', (0.28, 0.22, 0.088), (0, 0, 0.044), case_w, bevel=0.006)
    box('Sample_ChamberWell', (0.115, 0.125, 0.052), (-0.035, -0.01, 0.072), dark, bevel=0.003)
    box('Spectro_DisplayTower', (0.115, 0.085, 0.068), (0.075, 0.025, 0.105), dark, bevel=0.004)
    lcd = box('Spectro_LCD', (0.102, 0.004, 0.046), (0.075, -0.018, 0.108),
              tex_mat('MAT_SpecLCD', tex['lcd_spectro'], rough=0.14, alpha=False, emission=1.25))
    _uv_panel(lcd, 0.102, 0.046)
    # 4-cell 10 mm Square Quartz Cuvette Carriage with Beer-Lambert concentration series (0.0, 0.2, 0.5, 1.0 mM KMnO4!)
    box('Cuvette_Carriage', (0.086, 0.024, 0.022), (-0.035, -0.01, 0.096), mat('MAT_AnodBlk', (0.18, 0.20, 0.24), 0.8, 0.28), bevel=0.001)
    concs = [(0.92, 0.97, 1.0), (0.78, 0.32, 0.86), (0.58, 0.10, 0.72), (0.36, 0.02, 0.48)]
    for i, col in enumerate(concs):
        cx = -0.065 + i * 0.020
        box(f'Quartz_Cuvette_{i}', (0.0125, 0.0125, 0.045), (cx, -0.01, 0.114), quartz, bevel=0.0005)
        box(f'Cuvette_Sol_{i}', (0.0102, 0.0102, 0.034), (cx, -0.01, 0.109), liquid_mat(f'beer_{i}', col))
    # Monochromator 525 nm emerald optical laser beam passing through sample cell!
    cyl('Optical_Beam_525nm', 0.0016, 0.108, (-0.035, -0.01, 0.112),
        flame_mat('beam525', (0.12, 1.0, 0.45), 9.0, 0.75), rot=(0, math.pi / 2, 0), verts=16)

def build_rotavap(tex):
    g = glass('GLASS_boro')
    steel = mat('MAT_RotaSteel', (0.80, 0.83, 0.86), 0.94, 0.18)
    dark = mat('MAT_RotaDark', (0.14, 0.17, 0.21), 0.25, 0.34)
    bath_w = mat('MAT_RotaWhite', (0.93, 0.94, 0.96), 0.05, 0.24)
    # Base console + motorized vertical lift column + thermostatic water bath on right (x=+0.085)
    box('Rotavap_Base', (0.26, 0.18, 0.028), (0, 0, 0.014), dark, bevel=0.004)
    box('Lift_Column', (0.042, 0.052, 0.34), (-0.045, 0.035, 0.184), dark, bevel=0.004)
    lcd = box('Rotavap_LCD', (0.088, 0.004, 0.036), (-0.065, -0.089, 0.022),
              tex_mat('MAT_RotaLCD', tex['lcd_rota'], rough=0.15, alpha=False, emission=1.2))
    _uv_panel(lcd, 0.088, 0.036)
    # Stainless Heated Water Bath at x=+0.088
    cyl('WaterBath_Housing', 0.068, 0.072, (0.088, 0, 0.062), bath_w, verts=52)
    cyl('WaterBath_Basin', 0.060, 0.068, (0.088, 0, 0.067), steel, verts=48)
    cyl('WaterBath_Water', 0.058, 0.052, (0.088, 0, 0.068), liquid_mat('bath_h2o', (0.68, 0.90, 0.99)), verts=44)
    # Motor drive unit at z=0.255 + angled vapor duct + rotating pear flask dipping into water bath
    box('Motor_DriveHead', (0.078, 0.058, 0.054), (-0.015, 0, 0.255), bath_w, bevel=0.005)
    tilt = math.radians(32)
    cyl('Vapor_Duct', 0.0105, 0.155, (0.038, 0, 0.212), g, rot=(0, math.pi / 2 + tilt, 0), verts=32)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.038, location=(0.092, 0, 0.145), segments=36, ring_count=22)
    _link_active('Evaporating_Flask', g)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.033, location=(0.092, 0, 0.138), segments=32, ring_count=18)
    _link_active('Evap_SolventGold', liquid_mat('evap_sol', (0.94, 0.56, 0.08)))
    # Diagonal Condenser rising to upper-left (-0.095, 0, 0.365) with internal helical cooling spiral!
    c_rot = (0, -math.radians(34), 0)
    cyl('Diag_CondenserJacket', 0.022, 0.185, (-0.075, 0, 0.335), g, rot=c_rot, verts=44)
    spiral_pts = []
    for i in range(42):
        t = i / 41.0; zc = -0.072 + t * 0.144
        ang = i * 1.25; rx = 0.011 * math.cos(ang); ry = 0.011 * math.sin(ang)
        # Rotate along c_rot (-34 deg around Y)
        ca, sa = math.cos(-math.radians(34)), math.sin(-math.radians(34))
        spiral_pts.append((-0.075 + rx * ca + zc * sa, ry, 0.335 - rx * sa + zc * ca))
    _curve_tube('Condenser_HelixCoil', spiral_pts, 0.0024, liquid_mat('rota_cool', (0.22, 0.78, 0.98)))
    # Spherical Receiving Flask hanging below condenser manifold at x=-0.068, z=0.145
    cyl('Condenser_Downspout', 0.0085, 0.085, (-0.055, 0, 0.215), g, verts=28)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.036, location=(-0.055, 0, 0.142), segments=36, ring_count=22)
    _link_active('Receiving_SphereFlask', g)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.028, location=(-0.055, 0, 0.132), segments=28, ring_count=16)
    _link_active('Recovered_Distillate', liquid_mat('rec_etoh', (0.85, 0.96, 1.0)))

def build_dewar(tex):
    alu = mat('MAT_BrushedAlu', (0.80, 0.83, 0.87), 0.93, 0.24)
    blu = mat('MAT_CryoBlue', (0.09, 0.38, 0.80), 0.35, 0.30)
    dark = mat('MAT_CryoCollar', (0.13, 0.15, 0.19), 0.3, 0.42)
    # Ribbed cylindrical cryogenic Liquid Nitrogen Dewar vessel (z=0..0.34)
    dw = rounded([(0, 0), (0.076, 0), (0.082, 0.012), (0.082, 0.235), (0.032, 0.285), (0.032, 0.335)],
                 [0, 0.006, 0.008, 0.018, 0.010, 0], n=7)
    lathe('Dewar_AluminumBody', dw, [alu], seg=64)
    # Reinforcing cryo ribs + blue anodized shoulder band + Kazakh LN2 GHS hazard label
    for rz in (0.065, 0.125, 0.185):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.0825, minor_radius=0.0028, location=(0, 0, rz), major_segments=64, minor_segments=12)
        _link_active(f'Dewar_Rib_{rz:.2f}', alu)
    cyl('Cryo_ShoulderBand', 0.0828, 0.026, (0, 0, 0.218), blu, verts=64)
    decal_band('Dewar_LN2_Label', lambda z: 0.0826, 0.075, 0.175, 95,
               tex_mat('MAT_LN2Lbl', tex['lbl_ln2'], rough=0.38, alpha=False), center=-90)
    # Dual curved side handles + Insulated blue neck cap + stainless canister dipper handles + cold vapor plume!
    for sx in (-1, 1):
        _curve_tube(f'Dewar_Handle_{sx}', [(sx * 0.062, 0, 0.258), (sx * 0.102, 0, 0.285), (sx * 0.098, 0, 0.328), (sx * 0.042, 0, 0.322)], 0.0048, dark)
    cyl('Neck_Collar', 0.035, 0.018, (0, 0, 0.332), dark, verts=44)
    cyl('Insulated_Stopper', 0.038, 0.028, (0, 0, 0.354), blu, verts=44)
    for k in range(3):
        a = k * 2.09
        cyl(f'Canister_Stem_{k}', 0.0022, 0.055, (0.016 * math.cos(a), 0.016 * math.sin(a), 0.372), alu, verts=16)
    # Translucent cryogenic nitrogen vapor mist rolling down neck
    mist = mat('MAT_CryoVapor', (0.86, 0.94, 1.0), 0, 0.6, emission=(0.70, 0.88, 1.0), emission_strength=0.45, alpha=0.26)
    for k in range(7):
        a = k * 0.9; r = 0.036 + (k % 3) * 0.014
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.018 + (k % 2) * 0.006,
                                            location=(r * math.cos(a), r * math.sin(a), 0.336 - (k % 3) * 0.016), segments=20, ring_count=14)
        _link_active(f'Cryo_Mist_{k}', mist)

def build_porcelain_set(tex):
    porc = mat('MAT_LabPorcelain', (0.96, 0.97, 0.98), 0, 0.13, coat=0.75)
    clay = mat('MAT_Pipeclay', (0.86, 0.83, 0.77), 0, 0.72)
    steel = mat('MAT_TongsSteel', (0.76, 0.79, 0.83), 0.94, 0.22)
    iron = mat('MAT_TripodIron', (0.14, 0.16, 0.20), 0.72, 0.44)
    # 1. Heavy Glazed Porcelain Mortar & Pestle at x=-0.085 with ground blue CuSO4 powder
    mp = rounded([(0, 0), (0.038, 0), (0.042, 0.008), (0.056, 0.058), (0.059, 0.064)], [0, 0.004, 0.006, 0.008, 0], n=6)
    _, _, Imp = vessel('Porcelain_Mortar', mp, 0.0075, porc, seg=56, deform=None, loc=(-0.085, 0, 0))
    liquid('CuSO4_PowderBed', Imp, 0.024, mat('MAT_CuPowder', (0.08, 0.52, 0.96), 0, 0.68), seg=48, men=0.0, loc=(-0.085, 0, 0))
    ps = rounded([(0, 0), (0.012, 0.004), (0.008, 0.045), (0.011, 0.115), (0, 0.122)], 0.004, n=5)
    pestle = lathe('Porcelain_Pestle', ps, [porc], seg=36, loc=(-0.085, 0, 0.016))
    pestle.rotation_euler = (math.radians(26), math.radians(18), 0)
    # 2. Iron Tripod + Pipeclay Triangle + High-form Porcelain Crucible & slightly ajar Lid at x=+0.065
    bpy.ops.mesh.primitive_torus_add(major_radius=0.046, minor_radius=0.0042, location=(0.065, 0, 0.112), major_segments=48, minor_segments=14)
    _link_active('Tripod_Ring', iron)
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.3
        _curve_tube(f'Tripod_Leg_{k}', [(0.065 + 0.045 * math.cos(a), 0.045 * math.sin(a), 0.110),
                                        (0.065 + 0.060 * math.cos(a), 0.060 * math.sin(a), 0.003)], 0.0038, iron)
        a2 = (k + 1) * 2 * math.pi / 3 + 0.3
        p1 = Vector((0.065 + 0.044 * math.cos(a), 0.044 * math.sin(a), 0.116))
        p2 = Vector((0.065 + 0.044 * math.cos(a2), 0.044 * math.sin(a2), 0.116))
        mid = (p1 + p2) * 0.5; d = (p2 - p1).normalized()
        tube = cyl(f'Pipeclay_Sleeve_{k}', 0.0042, 0.048, tuple(mid), clay, verts=20)
        tube.rotation_mode = 'QUATERNION'; tube.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    cr = rounded([(0, 0.104), (0.016, 0.104), (0.025, 0.150), (0.026, 0.153)], 0.003, n=5)
    vessel('Porcelain_Crucible', cr, 0.0026, porc, seg=48, loc=(0.065, 0, 0))
    lid_p = [(0, 0.160), (0.028, 0.154), (0.028, 0.1565), (0.005, 0.163), (0.006, 0.170), (0, 0.170)]
    cl = lathe('Crucible_Lid', lid_p, [porc], seg=44, loc=(0.070, 0, 0))
    cl.rotation_euler = (0, math.radians(8), 0)
    # 3. Glazed Porcelain Evaporating Dish in front-center (x=-0.01, y=-0.075) + Stainless Crucible Tongs
    ev = rounded([(0, 0), (0.018, 0), (0.042, 0.018), (0.046, 0.028)], 0.005, n=6)
    vessel('Evaporating_Dish', ev, 0.0028, porc, seg=52, loc=(-0.010, -0.072, 0))
    for s in (-1, 1):
        _curve_tube(f'Crucible_Tongs_{s}', [(0.015, -0.115, 0.006), (0.055, -0.085 + s * 0.012, 0.006),
                                            (0.095, -0.055 - s * 0.014, 0.008), (0.125, -0.035 - s * 0.008, 0.012)], 0.0024, steel)
