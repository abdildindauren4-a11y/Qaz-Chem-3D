"""
QazChem 3D — Photorealistic Architectural 3D Chemistry Laboratory Builder
Executed inside live Blender 4.0 over BlenderMCP TCP bridge (127.0.0.1:9876).
Generates named, interactive PBR 3D stations and exports public/models/chemlab_room.glb
plus high-resolution Cycles/OpenGL preview renders.
"""

import bpy
import bmesh
import math
import os

os.makedirs("/home/antigravity/chemlab_3d/public/models", exist_ok=True)
os.makedirs("/home/antigravity/chemlab_3d/qa_evidence", exist_ok=True)

# ---------------------------------------------------------------------------
# 1. Clean Scene Setup
# ---------------------------------------------------------------------------
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

for block in list(bpy.data.meshes):
    if block.users == 0:
        bpy.data.meshes.remove(block)
for block in list(bpy.data.materials):
    if block.users == 0:
        bpy.data.materials.remove(block)

scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0


# ---------------------------------------------------------------------------
# 2. PBR Material Factory (glTF 2.0 & Cycles compatible)
# ---------------------------------------------------------------------------
def make_pbr_mat(
    name,
    color=(0.8, 0.8, 0.8, 1.0),
    metallic=0.0,
    roughness=0.4,
    alpha=1.0,
    emission=None,
    emission_strength=0.0,
    ior=1.45,
    transmission=0.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (320, 0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (0, 0)

    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = ior
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    elif "Transmission" in bsdf.inputs:
        bsdf.inputs["Transmission"].default_value = transmission

    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND"
        mat.shadow_method = "HASHED"

    if emission is not None and emission_strength > 0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission[:3], 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength

    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_tile_floor_mat():
    mat = bpy.data.materials.new(name="Mat_LabFloorTiles")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    brick = nodes.new("ShaderNodeTexBrick")
    coord = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")

    mapping.inputs["Scale"].default_value = (4.5, 4.5, 1.0)
    brick.offset = 0.0
    brick.inputs["Color1"].default_value = (0.85, 0.88, 0.91, 1.0)
    brick.inputs["Color2"].default_value = (0.81, 0.85, 0.89, 1.0)
    brick.inputs["Mortar"].default_value = (0.62, 0.67, 0.73, 1.0)
    brick.inputs["Scale"].default_value = 3.0
    brick.inputs["Mortar Size"].default_value = 0.015
    brick.inputs["Brick Width"].default_value = 0.6
    brick.inputs["Row Height"].default_value = 0.6

    bsdf.inputs["Roughness"].default_value = 0.22
    bsdf.inputs["Metallic"].default_value = 0.02

    links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
    links.new(mapping.outputs["Vector"], brick.inputs["Vector"])
    links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


# Core Palette Materials
M_FLOOR = make_tile_floor_mat()
M_WALL_UPPER = make_pbr_mat("Mat_WallUpper", (0.76, 0.80, 0.85, 1.0), 0.0, 0.58)
M_WALL_DADO = make_pbr_mat("Mat_WallDado", (0.24, 0.33, 0.43, 1.0), 0.08, 0.40)
M_EPOXY_BLACK = make_pbr_mat("Mat_EpoxyCounter", (0.045, 0.055, 0.070, 1.0), 0.10, 0.20)
M_CABINET_SLATE = make_pbr_mat("Mat_CabinetSlate", (0.14, 0.25, 0.36, 1.0), 0.28, 0.34)
M_CABINET_LIGHT = make_pbr_mat("Mat_CabinetSteel", (0.68, 0.73, 0.78, 1.0), 0.35, 0.32)
M_CHROME = make_pbr_mat("Mat_Chrome", (0.86, 0.89, 0.92, 1.0), 0.94, 0.12)
M_STEEL_DARK = make_pbr_mat("Mat_DarkSteel", (0.22, 0.25, 0.29, 1.0), 0.82, 0.28)
M_BRASS = make_pbr_mat("Mat_Brass", (0.83, 0.64, 0.24, 1.0), 0.90, 0.20)
M_COPPER = make_pbr_mat("Mat_Copper", (0.85, 0.43, 0.26, 1.0), 0.92, 0.18)
M_ZINC = make_pbr_mat("Mat_Zinc", (0.68, 0.73, 0.78, 1.0), 0.88, 0.26)
M_PORCELAIN = make_pbr_mat("Mat_Porcelain", (0.96, 0.97, 0.98, 1.0), 0.02, 0.14)
M_WOOD_RACK = make_pbr_mat("Mat_OakRack", (0.64, 0.45, 0.26, 1.0), 0.0, 0.48)
M_RUBBER_HOSE = make_pbr_mat("Mat_RubberHose", (0.78, 0.32, 0.14, 1.0), 0.0, 0.65)

# Glassware & Liquids (semi-transparent for glTF + transmission for Cycles)
M_BOROSILICATE = make_pbr_mat(
    "Mat_BorosilicateGlass",
    (0.86, 0.94, 0.99, 1.0),
    0.04,
    0.05,
    alpha=0.28,
    ior=1.47,
    transmission=0.82,
)
M_WINDOW_GLASS = make_pbr_mat(
    "Mat_WindowSkyGlass",
    (0.72, 0.88, 0.99, 1.0),
    0.05,
    0.06,
    alpha=0.38,
    emission=(0.68, 0.86, 1.0),
    emission_strength=0.45,
)
M_AMBER_GLASS = make_pbr_mat(
    "Mat_AmberBottleGlass",
    (0.46, 0.21, 0.05, 1.0),
    0.05,
    0.10,
    alpha=0.78,
    ior=1.51,
    transmission=0.45,
)
M_LED_LIGHT = make_pbr_mat(
    "Mat_LEDStrip",
    (0.98, 0.99, 1.0, 1.0),
    0.0,
    0.15,
    emission=(0.95, 0.98, 1.0),
    emission_strength=4.0,
)
M_LCD_GREEN = make_pbr_mat(
    "Mat_LCDReadout",
    (0.08, 0.32, 0.22, 1.0),
    0.1,
    0.2,
    emission=(0.16, 0.92, 0.58),
    emission_strength=1.8,
)
M_FLAME_OUTER = make_pbr_mat(
    "Mat_BunsenFlameOuter",
    (0.15, 0.52, 1.0, 1.0),
    0.0,
    0.1,
    alpha=0.58,
    emission=(0.18, 0.58, 1.0),
    emission_strength=3.6,
)
M_FLAME_INNER = make_pbr_mat(
    "Mat_BunsenFlameInner",
    (0.35, 0.92, 0.98, 1.0),
    0.0,
    0.1,
    alpha=0.78,
    emission=(0.42, 0.95, 1.0),
    emission_strength=5.2,
)

# Solution Materials
M_LIQ_CYAN = make_pbr_mat("Mat_Liq_CuSO4", (0.06, 0.52, 0.92, 1.0), 0.0, 0.08, alpha=0.80, emission=(0.04, 0.35, 0.72), emission_strength=0.25)
M_LIQ_EMERALD = make_pbr_mat("Mat_Liq_NiCl2", (0.08, 0.74, 0.44, 1.0), 0.0, 0.08, alpha=0.80, emission=(0.05, 0.48, 0.28), emission_strength=0.2)
M_LIQ_MAGENTA = make_pbr_mat("Mat_Liq_KMnO4", (0.72, 0.08, 0.52, 1.0), 0.0, 0.08, alpha=0.82, emission=(0.50, 0.05, 0.38), emission_strength=0.25)
M_LIQ_AMBER = make_pbr_mat("Mat_Liq_FeCl3", (0.88, 0.52, 0.08, 1.0), 0.0, 0.08, alpha=0.82, emission=(0.55, 0.30, 0.04), emission_strength=0.2)
M_LIQ_PINK = make_pbr_mat("Mat_Liq_Phenolphthalein", (0.95, 0.28, 0.62, 1.0), 0.0, 0.08, alpha=0.76, emission=(0.65, 0.16, 0.42), emission_strength=0.22)
M_LIQ_CLEAR = make_pbr_mat("Mat_Liq_ClearAcid", (0.82, 0.93, 0.98, 1.0), 0.0, 0.06, alpha=0.52)

M_SAFETY_GREEN = make_pbr_mat("Mat_SafetyGreen", (0.09, 0.62, 0.34, 1.0), 0.15, 0.32)
M_SAFETY_YELLOW = make_pbr_mat("Mat_SafetyYellow", (0.94, 0.74, 0.10, 1.0), 0.15, 0.32)
M_FIRE_RED = make_pbr_mat("Mat_FireRed", (0.80, 0.12, 0.12, 1.0), 0.25, 0.28)
M_LABEL_WHITE = make_pbr_mat("Mat_BottleLabel", (0.96, 0.96, 0.94, 1.0), 0.0, 0.55)


# ---------------------------------------------------------------------------
# 3. Geometry Helpers (Boxes, Cylinders, Lathed Glassware, Curved Tubes)
# ---------------------------------------------------------------------------
def add_box(name, size, loc, mat, rot=(0, 0, 0), bevel=0.008, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_cyl(name, r, depth, loc, mat, verts=28, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    for p in obj.data.polygons:
        p.use_smooth = True
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_lathe(name, profile_rz, loc, mat, steps=36, parent=None):
    """Creates a smooth revolved mesh around Z from [(r, z), ...] points."""
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        ring = []
        for i in range(steps):
            ang = 2.0 * math.pi * i / steps
            v = bm.verts.new((r * math.cos(ang), r * math.sin(ang), z))
            ring.append(v)
        rings.append(ring)
    for k in range(len(rings) - 1):
        r1, r2 = rings[k], rings[k + 1]
        for i in range(steps):
            j = (i + 1) % steps
            bm.faces.new((r1[i], r1[j], r2[j], r2[i]))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_curve_tube(name, points, bevel_r, mat, parent=None):
    curve_data = bpy.data.curves.new(name + "_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = bevel_r
    curve_data.bevel_resolution = 6
    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(points) - 1)
    for idx, (x, y, z) in enumerate(points):
        spline.points[idx].co = (x, y, z, 1.0)
    spline.use_endpoint_u = True
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    # Convert to mesh so glTF exports cleanly
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.active_object
    obj.data.materials.append(mat)
    obj.select_set(False)
    if parent:
        obj.parent = parent
    return obj


def make_station_root(name, loc=(0, 0, 0)):
    empty = bpy.data.objects.new(name, None)
    empty.location = (0.0, 0.0, 0.0)
    bpy.context.collection.objects.link(empty)
    return empty


# ---------------------------------------------------------------------------
# 4. Architectural Room Shell (3-Wall Studio Cutaway for Unobstructed Orbit)
# ---------------------------------------------------------------------------
room_root = make_station_root("Room_Architecture", (0, 0, 0))

# Tiled Porcelain Floor (8.8m x 6.6m)
add_box("Room_Floor", (8.8, 6.6, 0.12), (0.0, 0.0, -0.06), M_FLOOR, bevel=0.002, parent=room_root)

# Back Wall (Y = +3.1)
add_box("Wall_Back_Upper", (8.8, 0.16, 2.25), (0.0, 3.10, 2.175), M_WALL_UPPER, bevel=0.004, parent=room_root)
add_box("Wall_Back_Dado", (8.8, 0.18, 1.05), (0.0, 3.09, 0.525), M_WALL_DADO, bevel=0.004, parent=room_root)
add_box("Wall_Back_Trim", (8.8, 0.20, 0.04), (0.0, 3.08, 1.06), M_CHROME, bevel=0.003, parent=room_root)

# Right Wall (X = +4.3)
add_box("Wall_Right_Upper", (0.16, 6.6, 2.25), (4.32, 0.0, 2.175), M_WALL_UPPER, bevel=0.004, parent=room_root)
add_box("Wall_Right_Dado", (0.18, 6.6, 1.05), (4.31, 0.0, 0.525), M_WALL_DADO, bevel=0.004, parent=room_root)

# Left Window Wall (X = -4.3) with 3 Tall Daylight Windows
add_box("Wall_Left_Dado", (0.18, 6.6, 1.02), (-4.31, 0.0, 0.51), M_WALL_DADO, bevel=0.004, parent=room_root)
add_box("Wall_Left_Header", (0.16, 6.6, 0.45), (-4.32, 0.0, 3.075), M_WALL_UPPER, bevel=0.004, parent=room_root)
for wy in [-2.65, -0.85, 0.95, 2.75]:
    add_box(f"Wall_Left_Pillar_{wy:.1f}", (0.18, 0.42, 1.85), (-4.31, wy, 1.94), M_WALL_UPPER, bevel=0.004, parent=room_root)

for idx, wy in enumerate([-1.75, 0.05, 1.85]):
    add_box(f"Window_Glass_{idx}", (0.03, 1.38, 1.78), (-4.32, wy, 1.94), M_WINDOW_GLASS, bevel=0.001, parent=room_root)
    add_box(f"Window_FrameTop_{idx}", (0.09, 1.42, 0.05), (-4.30, wy, 2.83), M_STEEL_DARK, bevel=0.003, parent=room_root)
    add_box(f"Window_FrameBot_{idx}", (0.14, 1.44, 0.05), (-4.28, wy, 1.04), M_EPOXY_BLACK, bevel=0.003, parent=room_root)
    add_box(f"Window_Mullion_{idx}", (0.06, 0.04, 1.78), (-4.30, wy, 1.94), M_STEEL_DARK, bevel=0.002, parent=room_root)

# Suspended Linear LED Ceiling Fixtures (4 sleek bars)
for lx in [-2.2, 0.0, 2.2]:
    for ly in [-0.7, 1.65]:
        add_box(f"Ceiling_LED_Housing_{lx}_{ly}", (1.55, 0.16, 0.05), (lx, ly, 3.12), M_CABINET_LIGHT, bevel=0.005, parent=room_root)
        add_box(f"Ceiling_LED_Glow_{lx}_{ly}", (1.48, 0.12, 0.02), (lx, ly, 3.09), M_LED_LIGHT, bevel=0.002, parent=room_root)
        for dx in [-0.62, 0.62]:
            add_cyl(f"Ceiling_Wire_{lx}_{ly}_{dx}", 0.006, 0.26, (lx + dx, ly, 3.25), M_CHROME, verts=12, parent=room_root)


# ---------------------------------------------------------------------------
# 5. Back-Wall Framed Mendeleev 18-Column Periodic Table Poster
# ---------------------------------------------------------------------------
pt_root = make_station_root("Station_WallPeriodicTable", (-0.35, 2.98, 2.02))
add_box("PT_Frame", (2.06, 0.04, 1.16), (-0.35, 2.99, 2.02), M_STEEL_DARK, bevel=0.006, parent=pt_root)
add_box("PT_Board", (1.98, 0.02, 1.08), (-0.35, 2.97, 2.02), M_PORCELAIN, bevel=0.002, parent=pt_root)

block_mats = {
    "s": make_pbr_mat("Mat_PT_SBlock", (0.90, 0.36, 0.28, 1.0), 0.05, 0.35),
    "d": make_pbr_mat("Mat_PT_DBlock", (0.20, 0.54, 0.86, 1.0), 0.05, 0.35),
    "p": make_pbr_mat("Mat_PT_PBlock", (0.16, 0.68, 0.52, 1.0), 0.05, 0.35),
    "g": make_pbr_mat("Mat_PT_Noble", (0.58, 0.42, 0.86, 1.0), 0.05, 0.35),
    "f": make_pbr_mat("Mat_PT_FBlock", (0.88, 0.64, 0.16, 1.0), 0.05, 0.35),
}

# Build crisp 18x7 element tile relief + lanthanide/actinide rows so it looks unmistakably like IUPAC table
cell_w, cell_h = 0.095, 0.088
start_x = -0.35 - 8.5 * cell_w
start_z = 2.02 + 3.8 * cell_h
for r in range(1, 8):
    for c in range(1, 19):
        if r == 1 and 1 < c < 18:
            continue
        if r in (2, 3) and 2 < c < 13:
            continue
        bkey = "g" if c == 18 else ("s" if c <= 2 else ("d" if c <= 12 else "p"))
        cx = start_x + (c - 1) * cell_w
        cz = start_z - (r - 1) * cell_h
        add_box(f"PT_Cell_{r}_{c}", (0.082, 0.012, 0.076), (cx, 2.958, cz), block_mats[bkey], bevel=0.002, parent=pt_root)

for fr in range(2):
    for fc in range(14):
        cx = start_x + (fc + 2.5) * cell_w
        cz = start_z - (7.45 + fr * 0.95) * cell_h
        add_box(f"PT_FCell_{fr}_{fc}", (0.082, 0.012, 0.074), (cx, 2.958, cz), block_mats["f"], bevel=0.002, parent=pt_root)


# ---------------------------------------------------------------------------
# 6. Station 1: Walk-Up Laboratory Fume Hood (Тартпа шкаф) — Back Right
# ---------------------------------------------------------------------------
fh_root = make_station_root("Station_FumeHood", (2.35, 2.42, 0.0))

# Base cabinet & chemical worktop
add_box("FH_BaseCabinet", (1.84, 0.88, 0.88), (2.35, 2.45, 0.44), M_CABINET_SLATE, bevel=0.006, parent=fh_root)
add_box("FH_Worktop", (1.90, 0.94, 0.05), (2.35, 2.45, 0.905), M_EPOXY_BLACK, bevel=0.005, parent=fh_root)

# Superstructure walls, roof, baffle & exhaust chimney
add_box("FH_LeftWall", (0.08, 0.90, 1.55), (1.44, 2.45, 1.70), M_CABINET_LIGHT, bevel=0.005, parent=fh_root)
add_box("FH_RightWall", (0.08, 0.90, 1.55), (3.26, 2.45, 1.70), M_CABINET_LIGHT, bevel=0.005, parent=fh_root)
add_box("FH_TopHeader", (1.90, 0.92, 0.28), (2.35, 2.45, 2.56), M_CABINET_LIGHT, bevel=0.006, parent=fh_root)
add_box("FH_BackBaffle", (1.74, 0.05, 1.48), (2.35, 2.84, 1.68), M_CABINET_LIGHT, bevel=0.004, parent=fh_root)
add_cyl("FH_ExhaustDuct", 0.16, 0.66, (2.35, 2.52, 3.00), M_STEEL_DARK, verts=28, parent=fh_root)
add_box("FH_InteriorLED", (1.42, 0.10, 0.02), (2.35, 2.38, 2.41), M_LED_LIGHT, bevel=0.002, parent=fh_root)
add_box("FH_ControlPanel", (0.06, 0.03, 0.34), (3.26, 1.99, 1.55), M_LCD_GREEN, bevel=0.002, parent=fh_root)

# Transparent Sliding Safety Sash (raised half-way for hands-on access)
add_box("FH_GlassSash", (1.72, 0.018, 0.76), (2.35, 2.02, 2.02), M_BOROSILICATE, bevel=0.002, parent=fh_root)
add_box("FH_SashHandle", (1.74, 0.04, 0.035), (2.35, 2.00, 1.63), M_CHROME, bevel=0.004, parent=fh_root)

# Inside Fume Hood: Magnetic Hotplate Stirrer + Active 500mL Erlenmeyer Reaction Flask
add_box("Apparatus_HotplateBody", (0.26, 0.28, 0.075), (1.92, 2.40, 0.968), M_CABINET_LIGHT, bevel=0.008, parent=fh_root)
add_cyl("Apparatus_HotplateTop", 0.095, 0.016, (1.92, 2.42, 1.014), M_PORCELAIN, verts=32, parent=fh_root)
add_cyl("Hotplate_KnobL", 0.016, 0.022, (1.85, 2.25, 0.965), M_STEEL_DARK, rot=(math.pi / 2, 0, 0), parent=fh_root)
add_cyl("Hotplate_KnobR", 0.016, 0.022, (1.99, 2.25, 0.965), M_STEEL_DARK, rot=(math.pi / 2, 0, 0), parent=fh_root)
add_box("Hotplate_Display", (0.065, 0.01, 0.024), (1.92, 2.255, 0.982), M_LCD_GREEN, bevel=0.001, parent=fh_root)

add_lathe(
    "Active_ReactionFlask",
    [(0.001, 0.0), (0.074, 0.0), (0.078, 0.022), (0.026, 0.155), (0.026, 0.215), (0.031, 0.224)],
    (1.92, 2.42, 1.023),
    M_BOROSILICATE,
    parent=fh_root,
)
add_lathe(
    "Active_ReactionLiquid",
    [(0.001, 0.005), (0.070, 0.005), (0.073, 0.022), (0.046, 0.095), (0.001, 0.095)],
    (1.92, 2.42, 1.023),
    M_LIQ_EMERALD,
    parent=fh_root,
)

# Graduated Beaker beside Hotplate
add_lathe(
    "Active_Beaker",
    [(0.001, 0.0), (0.055, 0.0), (0.056, 0.145), (0.060, 0.152), (0.053, 0.152), (0.052, 0.006), (0.001, 0.006)],
    (2.34, 2.36, 0.931),
    M_BOROSILICATE,
    parent=fh_root,
)
add_cyl("Active_BeakerLiquid", 0.050, 0.095, (2.34, 2.36, 0.985), M_LIQ_CYAN, verts=32, parent=fh_root)

# 6-Slot Test Tube Rack with Colored Analytical Ions
rack_x, rack_y, rack_z = 2.82, 2.44, 0.931
add_box("Apparatus_TestTubeRack_Bot", (0.34, 0.09, 0.018), (rack_x, rack_y, rack_z + 0.009), M_WOOD_RACK, bevel=0.003, parent=fh_root)
add_box("Apparatus_TestTubeRack_Top", (0.34, 0.09, 0.016), (rack_x, rack_y, rack_z + 0.115), M_WOOD_RACK, bevel=0.003, parent=fh_root)
for side_dx in [-0.155, 0.155]:
    add_cyl(f"Rack_Post_{side_dx}", 0.010, 0.115, (rack_x + side_dx, rack_y, rack_z + 0.062), M_WOOD_RACK, verts=16, parent=fh_root)

tube_liquids = [M_LIQ_MAGENTA, M_LIQ_EMERALD, M_LIQ_CYAN, M_LIQ_AMBER, M_LIQ_PINK, M_LIQ_CLEAR]
for ti, tmat in enumerate(tube_liquids):
    tx = rack_x - 0.125 + ti * 0.050
    add_lathe(
        f"TestTube_Glass_{ti}",
        [(0.001, 0.0), (0.011, 0.008), (0.012, 0.020), (0.012, 0.165), (0.0145, 0.170)],
        (tx, rack_y, rack_z + 0.018),
        M_BOROSILICATE,
        steps=22,
        parent=fh_root,
    )
    add_cyl(f"TestTube_Liquid_{ti}", 0.0102, 0.088, (tx, rack_y, rack_z + 0.072), tmat, verts=20, parent=fh_root)


# ---------------------------------------------------------------------------
# 7. Station 2: Back-Left Liebig Distillation & Synthesis Bench
# ---------------------------------------------------------------------------
dist_root = make_station_root("Station_Distillation", (-2.55, 2.40, 0.0))
add_box("Dist_BaseCabinet", (2.15, 0.84, 0.88), (-2.55, 2.45, 0.44), M_CABINET_SLATE, bevel=0.006, parent=dist_root)
add_box("Dist_Worktop", (2.22, 0.90, 0.05), (-2.55, 2.45, 0.905), M_EPOXY_BLACK, bevel=0.005, parent=dist_root)

# Electric Heating Mantle + Boiling Round-Bottom Flask
add_cyl("Dist_HeatingMantle", 0.105, 0.11, (-2.95, 2.42, 0.985), M_CABINET_SLATE, verts=32, parent=dist_root)
bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.085, location=(-2.95, 2.42, 1.075))
rbf = bpy.context.active_object
rbf.name = "Dist_BoilingFlask"
for p in rbf.data.polygons:
    p.use_smooth = True
rbf.data.materials.append(M_BOROSILICATE)
rbf.parent = dist_root
add_cyl("Dist_FlaskNeck", 0.022, 0.14, (-2.95, 2.42, 1.21), M_BOROSILICATE, verts=24, parent=dist_root)
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=0.076, location=(-2.95, 2.42, 1.065))
rbf_liq = bpy.context.active_object
rbf_liq.name = "Dist_BoilingLiquid"
rbf_liq.scale = (1.0, 1.0, 0.72)
rbf_liq.data.materials.append(M_LIQ_AMBER)
rbf_liq.parent = dist_root

# Angled Liebig Condenser + Support Stand + Receiving Flask
add_cyl("Dist_CondenserOuter", 0.028, 0.56, (-2.62, 2.42, 1.18), M_BOROSILICATE, verts=24, rot=(0, math.radians(108), 0), parent=dist_root)
add_cyl("Dist_CondenserInner", 0.011, 0.68, (-2.62, 2.42, 1.18), M_LIQ_CLEAR, verts=18, rot=(0, math.radians(108), 0), parent=dist_root)
add_box("Dist_StandBase", (0.18, 0.24, 0.018), (-2.58, 2.52, 0.94), M_STEEL_DARK, bevel=0.003, parent=dist_root)
add_cyl("Dist_StandRod", 0.008, 0.64, (-2.58, 2.56, 1.26), M_CHROME, verts=16, parent=dist_root)
add_lathe(
    "Dist_ReceivingFlask",
    [(0.001, 0.0), (0.062, 0.0), (0.065, 0.02), (0.022, 0.135), (0.024, 0.175)],
    (-2.26, 2.42, 0.931),
    M_BOROSILICATE,
    parent=dist_root,
)
add_cyl("Dist_Distillate", 0.052, 0.032, (-2.26, 2.42, 0.95), M_LIQ_CLEAR, verts=24, parent=dist_root)


# ---------------------------------------------------------------------------
# 8. Central Island Workbench + Sink + Reagent Riser
# ---------------------------------------------------------------------------
island_root = make_station_root("Station_MainBench", (0.0, -0.20, 0.0))

# Cabinet Pedestals & Countertop (3.65m x 1.28m)
add_box("Island_PedestalLeft", (1.42, 1.08, 0.87), (-1.02, -0.20, 0.435), M_CABINET_SLATE, bevel=0.006, parent=island_root)
add_box("Island_PedestalCenter", (1.12, 1.08, 0.87), (0.28, -0.20, 0.435), M_CABINET_SLATE, bevel=0.006, parent=island_root)
add_box("Island_PedestalSink", (0.86, 1.08, 0.87), (1.32, -0.20, 0.435), M_CABINET_SLATE, bevel=0.006, parent=island_root)

# Drawer Pull Handles on Front (-Y)
for dx in [-1.38, -0.68, 0.02, 0.56, 1.32]:
    for dz in [0.32, 0.68]:
        add_box(f"Island_Handle_{dx:.2f}_{dz:.2f}", (0.22, 0.028, 0.018), (dx, -0.755, dz), M_CHROME, bevel=0.004, parent=island_root)

# Main Epoxy Countertop + Porcelain Sink Basin on Right End
add_box("Island_CounterMain", (2.92, 1.28, 0.055), (-0.36, -0.20, 0.898), M_EPOXY_BLACK, bevel=0.006, parent=island_root)
add_box("Island_SinkRim", (0.74, 1.28, 0.055), (1.46, -0.20, 0.898), M_EPOXY_BLACK, bevel=0.006, parent=island_root)
add_box("Island_SinkBasin", (0.52, 0.68, 0.035), (1.44, -0.20, 0.912), M_PORCELAIN, bevel=0.008, parent=island_root)
add_box("Island_SinkWell", (0.44, 0.58, 0.02), (1.44, -0.20, 0.922), M_STEEL_DARK, bevel=0.004, parent=island_root)

# Twin Chrome Gooseneck Laboratory Faucets
for fy in [-0.38, -0.02]:
    add_curve_tube(
        f"Sink_GooseneckFaucet_{fy:.2f}",
        [(1.66, fy, 0.92), (1.66, fy, 1.18), (1.60, fy, 1.30), (1.48, fy, 1.28), (1.45, fy, 1.16)],
        0.013,
        M_CHROME,
        parent=island_root,
    )
    add_cyl(f"Sink_TapValve_{fy:.2f}", 0.026, 0.035, (1.66, fy, 0.95), M_CHROME, verts=20, parent=island_root)

# Two-Tier Central Reagent Riser Shelf + 12 Labeled Chemical Reagent Bottles
add_box("Island_ShelfPostL", (0.04, 0.04, 0.52), (-1.45, -0.02, 1.18), M_STEEL_DARK, bevel=0.003, parent=island_root)
add_box("Island_ShelfPostM", (0.04, 0.04, 0.52), (-0.25, -0.02, 1.18), M_STEEL_DARK, bevel=0.003, parent=island_root)
add_box("Island_ShelfPostR", (0.04, 0.04, 0.52), (0.92, -0.02, 1.18), M_STEEL_DARK, bevel=0.003, parent=island_root)
add_box("Island_ShelfTier1", (2.48, 0.24, 0.022), (-0.26, -0.02, 1.18), M_EPOXY_BLACK, bevel=0.003, parent=island_root)
add_box("Island_ShelfTier2", (2.48, 0.22, 0.022), (-0.26, -0.02, 1.43), M_EPOXY_BLACK, bevel=0.003, parent=island_root)

cap_mats = [M_FIRE_RED, M_LIQ_CYAN, M_SAFETY_YELLOW, M_PORCELAIN]
for bi in range(12):
    tier_z = 1.192 if bi < 6 else 1.442
    bx = -1.28 + (bi % 6) * 0.40
    glass_m = M_AMBER_GLASS if bi % 2 == 0 else M_BOROSILICATE
    add_lathe(
        f"Reagent_Bottle_{bi}",
        [(0.001, 0.0), (0.036, 0.0), (0.037, 0.115), (0.017, 0.145), (0.017, 0.168)],
        (bx, -0.02, tier_z),
        glass_m,
        steps=24,
        parent=island_root,
    )
    add_cyl(f"Reagent_Cap_{bi}", 0.019, 0.022, (bx, -0.02, tier_z + 0.172), cap_mats[bi % 4], verts=20, parent=island_root)
    add_cyl(f"Reagent_Label_{bi}", 0.0378, 0.052, (bx, -0.02, tier_z + 0.062), M_LABEL_WHITE, verts=24, parent=island_root)


# ---------------------------------------------------------------------------
# 9. Station 3: Acid-Base Titration Burette & Digital pH Meter (Front-Left Island)
# ---------------------------------------------------------------------------
tit_root = make_station_root("Station_Titration", (-1.28, -0.50, 0.926))

# Retort Stand + Porcelain Contrast Tile
add_box("Titration_StandBase", (0.22, 0.28, 0.018), (-1.28, -0.44, 0.935), M_STEEL_DARK, bevel=0.003, parent=tit_root)
add_box("Titration_WhiteTile", (0.16, 0.16, 0.010), (-1.28, -0.48, 0.949), M_PORCELAIN, bevel=0.002, parent=tit_root)
add_cyl("Titration_StandRod", 0.0085, 0.78, (-1.28, -0.33, 1.33), M_CHROME, verts=18, parent=tit_root)
add_box("Titration_ClampArm", (0.04, 0.16, 0.022), (-1.28, -0.41, 1.48), M_CHROME, bevel=0.003, parent=tit_root)

# 50 mL Precision Burette + PTFE Stopcock + Titrant Column
add_cyl("Active_Burette", 0.011, 0.56, (-1.28, -0.48, 1.44), M_BOROSILICATE, verts=24, parent=tit_root)
add_cyl("Active_BuretteLiquid", 0.0088, 0.42, (-1.28, -0.48, 1.42), M_LIQ_CLEAR, verts=20, parent=tit_root)
add_cyl("Burette_Stopcock", 0.007, 0.058, (-1.28, -0.48, 1.175), M_SAFETY_YELLOW, verts=16, rot=(0, math.pi / 2, 0), parent=tit_root)

# Receiving Erlenmeyer Flask with Pink Phenolphthalein Endpoint
add_lathe(
    "Active_TitrationFlask",
    [(0.001, 0.0), (0.056, 0.0), (0.058, 0.018), (0.020, 0.125), (0.021, 0.165), (0.025, 0.172)],
    (-1.28, -0.48, 0.955),
    M_BOROSILICATE,
    parent=tit_root,
)
add_lathe(
    "Active_TitrationLiquid",
    [(0.001, 0.004), (0.052, 0.004), (0.054, 0.018), (0.038, 0.068), (0.001, 0.068)],
    (-1.28, -0.48, 0.955),
    M_LIQ_PINK,
    parent=tit_root,
)

# Digital pH Meter beside Titration Stand
add_box("Apparatus_PhMeterBase", (0.15, 0.18, 0.055), (-1.00, -0.48, 0.954), M_CABINET_LIGHT, bevel=0.006, parent=tit_root)
add_box("Apparatus_PhMeterScreen", (0.10, 0.08, 0.012), (-1.00, -0.51, 0.985), M_LCD_GREEN, rot=(math.radians(22), 0, 0), bevel=0.002, parent=tit_root)


# ---------------------------------------------------------------------------
# 10. Station 4: Bunsen Burner, Flame Spectroscopy & Tripod (Front-Center Island)
# ---------------------------------------------------------------------------
bun_root = make_station_root("Station_FlameBunsen", (-0.38, -0.50, 0.926))

# Bunsen Burner Base, Barrel, Air Collar, Gas Hose & Glowing Flame Cone
add_cyl("Apparatus_BunsenBase", 0.058, 0.016, (-0.38, -0.50, 0.934), M_STEEL_DARK, verts=28, parent=bun_root)
add_cyl("Apparatus_BunsenBarrel", 0.013, 0.145, (-0.38, -0.50, 1.012), M_BRASS, verts=24, parent=bun_root)
add_cyl("Apparatus_BunsenCollar", 0.017, 0.028, (-0.38, -0.50, 0.962), M_CHROME, verts=24, parent=bun_root)
add_curve_tube(
    "Bunsen_GasHose",
    [(-0.38, -0.48, 0.952), (-0.30, -0.36, 0.935), (-0.28, -0.18, 0.945), (-0.28, -0.06, 0.965)],
    0.007,
    M_RUBBER_HOSE,
    parent=bun_root,
)
add_lathe(
    "Active_BunsenFlameOuter",
    [(0.001, 0.0), (0.018, 0.025), (0.022, 0.058), (0.012, 0.105), (0.001, 0.138)],
    (-0.38, -0.50, 1.085),
    M_FLAME_OUTER,
    steps=24,
    parent=bun_root,
)
add_lathe(
    "Active_BunsenFlameInner",
    [(0.001, 0.0), (0.010, 0.018), (0.011, 0.042), (0.001, 0.072)],
    (-0.38, -0.50, 1.086),
    M_FLAME_INNER,
    steps=20,
    parent=bun_root,
)

# Iron Heating Tripod + Wire Gauze + Flat-Bottom Florence Boiling Flask
bpy.ops.mesh.primitive_torus_add(major_radius=0.088, minor_radius=0.008, location=(-0.38, -0.50, 1.235))
tripod_ring = bpy.context.active_object
tripod_ring.name = "Tripod_Ring"
tripod_ring.data.materials.append(M_STEEL_DARK)
tripod_ring.parent = bun_root
for ang_deg in [30, 150, 270]:
    ar = math.radians(ang_deg)
    lx = -0.38 + 0.088 * math.cos(ar)
    ly = -0.50 + 0.088 * math.sin(ar)
    add_cyl(f"Tripod_Leg_{ang_deg}", 0.006, 0.31, (lx, ly, 1.08), M_STEEL_DARK, verts=14, parent=bun_root)

add_box("Tripod_WireGauze", (0.19, 0.19, 0.005), (-0.38, -0.50, 1.245), M_CABINET_LIGHT, bevel=0.001, parent=bun_root)
add_lathe(
    "Active_FlorenceFlask",
    [(0.001, 0.0), (0.046, 0.0), (0.072, 0.048), (0.068, 0.098), (0.020, 0.145), (0.020, 0.215), (0.024, 0.222)],
    (-0.38, -0.50, 1.248),
    M_BOROSILICATE,
    parent=bun_root,
)
add_lathe(
    "Active_FlorenceLiquid",
    [(0.001, 0.004), (0.044, 0.004), (0.068, 0.048), (0.062, 0.082), (0.001, 0.082)],
    (-0.38, -0.50, 1.248),
    M_LIQ_CYAN,
    parent=bun_root,
)


# ---------------------------------------------------------------------------
# 11. Station 5: Analytical Balance (0.0001g) & Galvanic Electrochemistry Cell
# ---------------------------------------------------------------------------
ana_root = make_station_root("Station_Analytical", (0.48, -0.48, 0.926))

# Precision Analytical Balance with Glass Draft Shield
add_box("Apparatus_BalanceBase", (0.24, 0.32, 0.075), (0.28, -0.46, 0.964), M_CABINET_LIGHT, bevel=0.008, parent=ana_root)
add_box("Apparatus_BalanceBackTower", (0.23, 0.07, 0.24), (0.28, -0.335, 1.12), M_CABINET_LIGHT, bevel=0.005, parent=ana_root)
add_box("Apparatus_BalanceGlassChamber", (0.21, 0.20, 0.22), (0.28, -0.47, 1.11), M_BOROSILICATE, bevel=0.002, parent=ana_root)
add_cyl("Apparatus_BalancePan", 0.048, 0.008, (0.28, -0.47, 1.018), M_CHROME, verts=28, parent=ana_root)
add_box("Apparatus_BalanceLCD", (0.14, 0.015, 0.032), (0.28, -0.622, 0.968), M_LCD_GREEN, bevel=0.002, parent=ana_root)

# Volumetric Flasks (250 mL & 100 mL)
for vi, (vx, vscale, vmat) in enumerate([(0.56, 1.0, M_LIQ_EMERALD), (0.72, 0.80, M_LIQ_MAGENTA)]):
    add_lathe(
        f"Volumetric_Flask_{vi}",
        [
            (0.001, 0.0),
            (0.046 * vscale, 0.0),
            (0.056 * vscale, 0.042 * vscale),
            (0.012 * vscale, 0.115 * vscale),
            (0.012 * vscale, 0.235 * vscale),
            (0.016 * vscale, 0.242 * vscale),
        ],
        (vx, -0.36, 0.926),
        M_BOROSILICATE,
        parent=ana_root,
    )
    add_lathe(
        f"Volumetric_Liquid_{vi}",
        [(0.001, 0.004), (0.044 * vscale, 0.004), (0.052 * vscale, 0.042 * vscale), (0.011 * vscale, 0.155 * vscale), (0.001, 0.155 * vscale)],
        (vx, -0.36, 0.926),
        vmat,
        parent=ana_root,
    )

# Daniell Galvanic Electrochemistry Cell (Zn | ZnSO4 || CuSO4 | Cu + Digital Voltmeter)
ec_root = make_station_root("Station_Electrochem", (0.86, -0.54, 0.926))
for bi, (bx, lmat, emat, ename) in enumerate([
    (0.76, M_LIQ_CLEAR, M_ZINC, "Electrode_Zinc"),
    (0.96, M_LIQ_CYAN, M_COPPER, "Electrode_Copper"),
]):
    add_lathe(
        f"Galvanic_Beaker_{bi}",
        [(0.001, 0.0), (0.046, 0.0), (0.047, 0.125), (0.044, 0.125), (0.043, 0.005), (0.001, 0.005)],
        (bx, -0.54, 0.926),
        M_BOROSILICATE,
        parent=ec_root,
    )
    add_cyl(f"Galvanic_Electrolyte_{bi}", 0.042, 0.085, (bx, -0.54, 0.972), lmat, verts=24, parent=ec_root)
    add_box(ename, (0.022, 0.004, 0.135), (bx + (-0.018 if bi == 0 else 0.018), -0.54, 1.005), emat, bevel=0.001, parent=ec_root)

# KCl Salt Bridge U-Tube + Digital Voltmeter (1.10 V)
add_curve_tube(
    "Galvanic_SaltBridge",
    [(0.77, -0.54, 0.98), (0.77, -0.54, 1.09), (0.86, -0.54, 1.12), (0.95, -0.54, 1.09), (0.95, -0.54, 0.98)],
    0.008,
    M_PORCELAIN,
    parent=ec_root,
)
add_box("Galvanic_Voltmeter", (0.12, 0.08, 0.09), (0.86, -0.38, 0.971), M_SAFETY_YELLOW, bevel=0.005, parent=ec_root)
add_box("Galvanic_VoltmeterLCD", (0.085, 0.01, 0.036), (0.86, -0.422, 0.988), M_LCD_GREEN, bevel=0.001, parent=ec_root)


# ---------------------------------------------------------------------------
# 12. Right-Wall Reagent Cabinet, Safety Shower, Eyewash & Lab Stools
# ---------------------------------------------------------------------------
# Tall Glass-Door Reagent Cabinet on Right Wall
cab_root = make_station_root("Station_ReagentCabinet", (3.85, -0.35, 0.0))
add_box("Cab_Body", (0.52, 1.36, 2.12), (3.92, -0.35, 1.06), M_CABINET_SLATE, bevel=0.006, parent=cab_root)
add_box("Cab_GlassDoor", (0.02, 1.24, 1.42), (3.65, -0.35, 1.28), M_BOROSILICATE, bevel=0.002, parent=cab_root)
for sh_z in [0.72, 1.08, 1.44, 1.78]:
    add_box(f"Cab_Shelf_{sh_z:.2f}", (0.44, 1.26, 0.02), (3.90, -0.35, sh_z), M_CABINET_LIGHT, bevel=0.002, parent=cab_root)
    for bj in range(5):
        by = -0.82 + bj * 0.235
        add_cyl(f"Cab_Bottle_{sh_z:.2f}_{bj}", 0.034, 0.14, (3.86, by, sh_z + 0.08), M_AMBER_GLASS if (bj % 2 == 0) else M_BOROSILICATE, verts=18, parent=cab_root)
        add_cyl(f"Cab_Cap_{sh_z:.2f}_{bj}", 0.018, 0.022, (3.86, by, sh_z + 0.16), cap_mats[bj % 4], verts=16, parent=cab_root)

# Emergency Safety Shower, Eyewash Basin & CO2 Fire Extinguisher (Right Wall Front)
saf_root = make_station_root("Station_Safety", (3.95, -1.75, 0.0))
add_cyl("Safety_Pipe", 0.018, 2.35, (4.08, -1.75, 1.175), M_SAFETY_YELLOW, verts=20, parent=saf_root)
add_lathe(
    "Safety_ShowerHead",
    [(0.018, 0.08), (0.115, 0.0), (0.001, 0.0)],
    (3.92, -1.75, 2.28),
    M_SAFETY_GREEN,
    steps=24,
    parent=saf_root,
)
add_lathe(
    "Safety_EyewashBowl",
    [(0.001, 0.0), (0.135, 0.02), (0.155, 0.085), (0.142, 0.085), (0.120, 0.026), (0.001, 0.026)],
    (3.92, -1.75, 0.98),
    M_SAFETY_GREEN,
    steps=24,
    parent=saf_root,
)
add_cyl("Safety_FireExtinguisher", 0.075, 0.46, (4.05, -2.25, 0.42), M_FIRE_RED, verts=24, parent=saf_root)
add_box("Safety_FirstAidBox", (0.09, 0.28, 0.28), (4.18, -2.25, 1.48), M_SAFETY_GREEN, bevel=0.005, parent=saf_root)
add_box("Safety_CrossH", (0.02, 0.12, 0.04), (4.13, -2.25, 1.48), M_PORCELAIN, bevel=0.001, parent=saf_root)
add_box("Safety_CrossV", (0.02, 0.04, 0.12), (4.13, -2.25, 1.48), M_PORCELAIN, bevel=0.001, parent=saf_root)

# Two Laboratory Swivel Stools in front of Central Island
for si, sx in enumerate([-0.92, 0.36]):
    add_cyl(f"Stool_Seat_{si}", 0.175, 0.048, (sx, -1.25, 0.62), M_EPOXY_BLACK, verts=28, parent=island_root)
    add_cyl(f"Stool_Column_{si}", 0.024, 0.54, (sx, -1.25, 0.33), M_CHROME, verts=20, parent=island_root)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.14, minor_radius=0.009, location=(sx, -1.25, 0.22))
    footring = bpy.context.active_object
    footring.name = f"Stool_Footring_{si}"
    footring.data.materials.append(M_CHROME)
    footring.parent = island_root
    for lang in range(0, 360, 72):
        lr = math.radians(lang)
        add_box(
            f"Stool_BaseLeg_{si}_{lang}",
            (0.22, 0.024, 0.020),
            (sx + 0.10 * math.cos(lr), -1.25 + 0.10 * math.sin(lr), 0.05),
            M_STEEL_DARK,
            rot=(0, 0, lr),
            bevel=0.003,
            parent=island_root,
        )


# ---------------------------------------------------------------------------
# 13. Studio / Daylight Lighting & Cameras for EEVEE PBR Preview Renders
# ---------------------------------------------------------------------------
world = bpy.data.worlds.new("LabWorld")
scene.world = world
world.use_nodes = True
wnodes = world.node_tree.nodes
wlinks = world.node_tree.links
wnodes.clear()
wout = wnodes.new("ShaderNodeOutputWorld")
wbg = wnodes.new("ShaderNodeBackground")
wbg.inputs["Color"].default_value = (0.16, 0.22, 0.30, 1.0)
wbg.inputs["Strength"].default_value = 0.35
wlinks.new(wbg.outputs["Background"], wout.inputs["Surface"])

def add_area_light(name, loc, rot_deg, energy, size_x, size_y, color=(1.0, 0.98, 0.95)):
    ldata = bpy.data.lights.new(name=name, type="AREA")
    ldata.energy = energy
    ldata.shape = "RECTANGLE"
    ldata.size = size_x
    ldata.size_y = size_y
    ldata.color = color
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    lobj.location = loc
    lobj.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    bpy.context.collection.objects.link(lobj)
    return lobj

add_area_light("Light_CeilingMain", (0.0, 0.4, 2.95), (0, 0, 0), 115.0, 4.8, 3.0, (0.98, 0.99, 1.0))
add_area_light("Light_WindowDaylight", (-3.8, 0.2, 2.05), (0, -72, 0), 90.0, 1.5, 4.2, (0.78, 0.90, 1.0))
add_area_light("Light_FrontFill", (0.2, -3.5, 2.25), (58, 0, 0), 75.0, 4.0, 1.8, (1.0, 0.97, 0.92))


def point_camera(cam_obj, target):
    direction = (
        target[0] - cam_obj.location.x,
        target[1] - cam_obj.location.y,
        target[2] - cam_obj.location.z,
    )
    import mathutils
    vec = mathutils.Vector(direction)
    rot_quat = vec.to_track_quat("-Z", "Y")
    cam_obj.rotation_euler = rot_quat.to_euler()


# Export clean glTF 2.0 binary (.glb) BEFORE adding temporary cameras
glb_path = "/home/antigravity/chemlab_3d/public/models/chemlab_room.glb"
bpy.ops.export_scene.gltf(
    filepath=glb_path,
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_materials="EXPORT",
    export_lights=False,
    export_cameras=False,
)

# Configure EEVEE PBR Render (AO, Bloom, Screen-Space Reflections, High Contrast)
scene.render.engine = "BLENDER_EEVEE"
scene.eevee.taa_render_samples = 32
scene.eevee.use_gtao = True
scene.eevee.gtao_distance = 0.45
scene.eevee.use_bloom = True
scene.eevee.bloom_intensity = 0.04
scene.eevee.use_ssr = True
scene.eevee.use_ssr_refraction = True
scene.view_settings.exposure = -0.25
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100

cdata = bpy.data.cameras.new("Cam_Wide")
cdata.lens = 25.0
cam1 = bpy.data.objects.new("Cam_Wide", cdata)
cam1.location = (-3.05, -4.35, 2.55)
bpy.context.collection.objects.link(cam1)
point_camera(cam1, (0.20, 0.55, 1.15))
scene.camera = cam1
scene.render.filepath = "/home/antigravity/chemlab_3d/qa_evidence/stage1_blender_lab_wide.png"
bpy.ops.render.render(write_still=True)

# Close-up camera on Central Island (Titration Burette, Bunsen Flame, Analytical Balance & Fume Hood)
cdata2 = bpy.data.cameras.new("Cam_Stations")
cdata2.lens = 34.0
cam2 = bpy.data.objects.new("Cam_Stations", cdata2)
cam2.location = (-1.65, -2.05, 1.58)
bpy.context.collection.objects.link(cam2)
point_camera(cam2, (0.35, 0.45, 1.12))
scene.camera = cam2
scene.render.filepath = "/home/antigravity/chemlab_3d/qa_evidence/stage1_blender_lab_closeup.png"
bpy.ops.render.render(write_still=True)

print("SUCCESS_GLB_SIZE:", os.path.getsize(glb_path), "OBJECTS:", len(bpy.data.objects))
