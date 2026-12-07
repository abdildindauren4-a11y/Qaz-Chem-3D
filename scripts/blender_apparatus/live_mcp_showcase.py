import socket, json

ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/d0b7027a-7308-48b5-9b2f-4ccb233abd28'

def mcp_cmd(cmd_type, params=None):
    s = socket.create_connection(('127.0.0.1', 9876), timeout=30)
    payload = json.dumps({'type': cmd_type, 'params': params or {}}).encode('utf-8')
    s.sendall(payload)
    chunks = []
    s.settimeout(15)
    while True:
        try:
            d = s.recv(65536)
            if not d: break
            chunks.append(d)
            txt = b''.join(chunks).decode('utf-8', errors='ignore')
            try:
                obj = json.loads(txt)
                s.close()
                return obj
            except json.JSONDecodeError:
                continue
        except socket.timeout:
            break
    s.close()
    return json.loads(b''.join(chunks).decode('utf-8'))

BLENDER_CODE = """
import bpy, math
from mathutils import Vector

# Remove previous showcase collection if re-run
old = bpy.data.collections.get('QazChem_New_Apparatus')
if old:
    for o in list(old.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(old)

new_col = bpy.data.collections.new('QazChem_New_Apparatus')
bpy.context.scene.collection.children.link(new_col)

placements = [
    ('/home/antigravity/chemlab_3d/public/models/apparatus/kipps_apparatus.glb', (-1.92, 2.36, 0.932), 0.95),
    ('/home/antigravity/chemlab_3d/public/models/apparatus/ghs_reagent_bottles.glb', (-1.64, 2.36, 0.932), 0.92),
    ('/home/antigravity/chemlab_3d/public/models/apparatus/daniell_cell.glb', (0.86, -0.52, 0.932), 1.00),
    ('/home/antigravity/chemlab_3d/public/models/apparatus/burette_50ml.glb', (-1.45, -0.46, 0.932), 0.95),
]

for path, loc, sc in placements:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    added = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new('Root_' + path.split('/')[-1], None)
    new_col.objects.link(root)
    root.location = loc
    root.scale = (sc, sc, sc)
    for o in added:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        new_col.objects.link(o)
        if o.parent is None:
            o.parent = root

# Position viewport on 3D area to frame the upgraded laboratory bench
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        for space in area.spaces:
            if space.type == 'VIEW_3D':
                space.shading.type = 'SOLID'
                space.shading.light = 'STUDIO'
                space.shading.color_type = 'MATERIAL'
                space.overlay.show_relationship_lines = False
                rv3d = space.region_3d
                rv3d.view_perspective = 'PERSP'
                rv3d.view_location = Vector((-1.95, 2.38, 1.10))
                rv3d.view_distance = 1.28
                d = (Vector((-1.95, 2.38, 1.10)) - Vector((-1.68, 1.25, 1.46))).normalized()
                rv3d.view_rotation = d.to_track_quat('-Z', 'Y')
print('Placed', len(new_col.objects), 'new PBR objects into live BlenderMCP scene')
"""

res1 = mcp_cmd('execute_code', {'code': BLENDER_CODE})
print('execute_code:', res1)
shot_path = f'{ART}/blender_mcp_qazchem_apparatus_live.png'
res2 = mcp_cmd('get_viewport_screenshot', {'max_size': 1280, 'filepath': shot_path, 'format': 'png'})
print('screenshot:', res2)
