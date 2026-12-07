import bpy, bmesh, math
from mathutils import Vector

def clean():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves,
                 bpy.data.lights, bpy.data.cameras, bpy.data.textures, bpy.data.worlds):
        for b in list(coll): coll.remove(b)
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)

def coll():
    c = bpy.data.collections.get('ASSET')
    if not c:
        c = bpy.data.collections.new('ASSET'); bpy.context.scene.collection.children.link(c)
    return c

MAP = dict(ior='IOR', transmission='Transmission Weight', alpha='Alpha', coat='Coat Weight',
           coat_rough='Coat Roughness', emission='Emission Color', emission_strength='Emission Strength',
           specular='Specular IOR Level', sss='Subsurface Weight')

def _set(b, k, v):
    if k in b.inputs: b.inputs[k].default_value = v

def mat(name, color=(0.8, 0.8, 0.8), metal=0.0, rough=0.5, **kw):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    _set(b, 'Base Color', (*color[:3], 1)); _set(b, 'Metallic', metal); _set(b, 'Roughness', rough)
    for k, v in kw.items():
        if k in ('emission',): v = (*v[:3], 1)
        _set(b, MAP[k], v)
    if kw.get('alpha', 1) < 1: m.blend_method = 'BLEND'
    return m

def glass(name='GLASS_clear', color=(1, 1, 1), rough=0.01, ior=1.47):
    return mat(name, color, 0, rough, ior=ior, transmission=1.0)

def liquid_mat(name, color):
    return mat('LIQ_' + name, color, 0, 0.03, ior=1.34, transmission=1.0)

def flame_mat(name, color, strength, alpha):
    return mat('FLAME_' + name, (0, 0, 0), 0, 1, emission=color, emission_strength=strength, alpha=alpha)

def tex_mat(name, path, rough=0.4, alpha=True, emission=0.0, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path)
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    _set(b, 'Roughness', rough); _set(b, 'Metallic', metal)
    if alpha:
        nt.links.new(t.outputs['Alpha'], b.inputs['Alpha']); m.blend_method = 'BLEND'
    if emission:
        nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); _set(b, 'Emission Strength', emission)
    return m

def finish(name, bm, mats, smooth=40, loc=(0, 0, 0)):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    try:
        me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(smooth)
    except Exception: pass
    for m in mats: me.materials.append(m)
    o = bpy.data.objects.new(name, me); coll().objects.link(o); o.location = loc
    return o

def lathe(name, prof, mats, seg=64, closed=False, seg_mat=None, deform=None, smooth=40, loc=(0, 0, 0), arc=None):
    bm = bmesh.new(); rings = []
    th = [2 * math.pi * i / seg for i in range(seg)]
    for r, z in prof:
        if r <= 1e-7: rings.append([bm.verts.new((0, 0, z))])
        else: rings.append([bm.verts.new((r * math.cos(t), r * math.sin(t), z)) for t in th])
    pairs = [(i, i + 1) for i in range(len(rings) - 1)]
    if closed: pairs.append((len(rings) - 1, 0))
    for k, (ia, ib) in enumerate(pairs):
        a, b = rings[ia], rings[ib]
        if len(a) == 1 and len(b) == 1: continue
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1: vs = [a[0], b[j], b[i]]
            elif len(b) == 1: vs = [a[i], a[j], b[0]]
            else: vs = [a[i], a[j], b[j], b[i]]
            try:
                f = bm.faces.new(vs)
                if seg_mat: f.material_index = seg_mat[min(k, len(seg_mat) - 1)]
            except ValueError: pass
    if deform:
        for v in bm.verts: deform(v.co)
    return finish(name, bm, mats, smooth, loc)

def dedupe(pts, eps=1e-6):
    out = [pts[0]]
    for p in pts[1:]:
        if abs(p[0] - out[-1][0]) + abs(p[1] - out[-1][1]) > eps: out.append(p)
    return out

def rounded(pts, radii, n=6):
    P = [Vector(p) for p in pts]; out = [P[0]]
    for i in range(1, len(P) - 1):
        r = radii[i] if isinstance(radii, (list, tuple)) else radii
        if r <= 0: out.append(P[i]); continue
        d1, d2 = P[i - 1] - P[i], P[i + 1] - P[i]
        rr = min(r, d1.length * 0.5, d2.length * 0.5)
        a = P[i] + d1.normalized() * rr; b = P[i] + d2.normalized() * rr
        for k in range(n + 1):
            t = k / n; out.append((1 - t) ** 2 * a + 2 * (1 - t) * t * P[i] + t * t * b)
    out.append(P[-1])
    return dedupe([(max(0.0, p.x), p.y) for p in out])

def sphere_pts(cz, R, a0, a1, n=24):
    return [(max(0.0, R * math.cos(math.radians(a0 + (a1 - a0) * k / n))),
             cz + R * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]

def offset(pts, t):
    P = [Vector(p) for p in pts]; n = len(P); out = []
    for i in range(n):
        if i == 0: d = (P[1] - P[0]).normalized(); nr = Vector((-d.y, d.x))
        elif i == n - 1: d = (P[-1] - P[-2]).normalized(); nr = Vector((-d.y, d.x))
        else:
            d1 = (P[i] - P[i - 1]).normalized(); d2 = (P[i + 1] - P[i]).normalized()
            n1 = Vector((-d1.y, d1.x)); n2 = Vector((-d2.y, d2.x)); nm = n1 + n2
            if nm.length < 1e-9: nm = n1
            nm.normalize(); nr = nm / max(0.35, nm.dot(n1))
        q = P[i] + nr * t
        if pts[i][0] <= 1e-7: q.x = 0
        out.append((max(0.0, q.x), q.y))
    return out

def bead_arc(pf, pt, fwd, bulge=1.25, n=8):
    pf, pt = Vector(pf), Vector(pt); c = (pf + pt) / 2; h = pf - c; rad = h.length; e1 = h.normalized()
    return [tuple(c + e1 * math.cos(math.pi * k / n) * rad + fwd * math.sin(math.pi * k / n) * rad * bulge)
            for k in range(1, n)]

def vessel(name, O, t, m_out, m_in=None, seg=64, bulge=1.3, open_bottom=False, deform=None, loc=(0, 0, 0)):
    O = dedupe(O); I = offset(O, t)
    fwd = (Vector(O[-1]) - Vector(O[-2])).normalized()
    top = bead_arc(O[-1], I[-1], fwd, bulge)
    prof = O + top + list(reversed(I))
    sm = [0] * (len(O) - 1 + len(top) + 1) + [1 if m_in else 0] * (len(I) - 1)
    if open_bottom:
        fb = -(Vector(O[1]) - Vector(O[0])).normalized()
        bot = bead_arc(I[0], O[0], fb, 1.1); prof += bot; sm += [0] * (len(bot) + 1)
    mats = [m_out] + ([m_in] if m_in else [])
    o = lathe(name, prof, mats, seg, closed=open_bottom, seg_mat=sm, deform=deform, loc=loc)
    return o, O, I

def liquid(name, I, level, m, seg=64, inset=0.0004, men=0.0013, loc=(0, 0, 0)):
    L = offset(I, inset); pts = []
    for k, p in enumerate(L):
        if p[1] < level: pts.append(p)
        else:
            a = L[k - 1]; f = (level - a[1]) / (p[1] - a[1] + 1e-12)
            pts.append((a[0] + (p[0] - a[0]) * f, level)); break
    rw = pts[-1][0]; md = min(men, rw * 0.25)
    pts += [(rw * 0.92, level - md * 0.65), (rw * 0.7, level - md * 0.95), (0, level - md)]
    return lathe(name, dedupe(pts), [m], seg, loc=loc)

def r_at(O, z):
    for a, b in zip(O[:-1], O[1:]):
        if b[1] > a[1] and a[1] <= z <= b[1]:
            return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])
    return O[-1][0]

def vol_to_z(I, V):
    vol = 0.0
    for a, b in zip(I[:-1], I[1:]):
        dz = b[1] - a[1]
        if dz <= 0: continue
        dv = math.pi * dz * (a[0] ** 2 + a[0] * b[0] + b[0] ** 2) / 3
        if vol + dv >= V:
            lo, hi = 0.0, 1.0
            for _ in range(40):
                f = (lo + hi) / 2; rf = a[0] + (b[0] - a[0]) * f
                v = math.pi * dz * f * (a[0] ** 2 + a[0] * rf + rf ** 2) / 3
                lo, hi = (f, hi) if vol + v < V else (lo, f)
            return a[1] + dz * lo
        vol += dv
    return I[-1][1]

def decal_band(name, r_of_z, z0, z1, arc_deg, m, center=-90, nu=40, nv=24, lift=0.00025, loc=(0, 0, 0)):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); G = []
    for iv in range(nv + 1):
        z = z0 + (z1 - z0) * iv / nv; r = r_of_z(z) + lift; row = []
        for iu in range(nu + 1):
            t = math.radians(center + (iu / nu - 0.5) * arc_deg)
            row.append(bm.verts.new((r * math.cos(t), r * math.sin(t), z)))
        G.append(row)
    for iv in range(nv):
        for iu in range(nu):
            f = bm.faces.new([G[iv][iu], G[iv][iu + 1], G[iv + 1][iu + 1], G[iv + 1][iu]])
            for lp, (a, b) in zip(f.loops, [(iu, iv), (iu + 1, iv), (iu + 1, iv + 1), (iu, iv + 1)]):
                lp[uv].uv = (a / nu, b / nv)
    return finish(name, bm, [m], 60, loc)

def spout(theta_deg, z0, H, amount, dip=0.0012):
    t0 = math.radians(theta_deg)
    def f(co):
        if co.z <= z0: return
        r = math.hypot(co.x, co.y)
        if r < 1e-6: return
        d = math.atan2(co.y, co.x) - t0; w = max(0.0, math.cos(d)) ** 10
        s = ((co.z - z0) / (H + 0.003 - z0)) ** 2; k = (r + amount * w * s) / r
        co.x *= k; co.y *= k; co.z -= dip * w * s
    return f

def box(name, size, loc, m, bevel=0.0, segs=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object; o.name = name; o.data.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    for c in o.users_collection: c.objects.unlink(o)
    coll().objects.link(o); o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = segs; md.limit_method = 'ANGLE'
    for p in o.data.polygons: p.use_smooth = True
    try:
        o.data.use_auto_smooth = True; o.data.auto_smooth_angle = math.radians(35)
    except Exception: pass
    return o

def cyl(name, r, h, loc, m, rot=(0, 0, 0), verts=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.active_object; o.name = name; o.data.name = name
    for c in o.users_collection: c.objects.unlink(o)
    coll().objects.link(o); o.data.materials.append(m)
    try:
        for p in o.data.polygons: p.use_smooth = True
        o.data.use_auto_smooth = True; o.data.auto_smooth_angle = math.radians(35)
    except Exception: pass
    return o

def orient(o, p_from, p_to):
    d = (Vector(p_to) - Vector(p_from)).normalized()
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    o.location = p_from

def apply_mods(o):
    bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=md.name)

def boolean_cut(o, cutter):
    md = o.modifiers.new('cut', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = cutter; md.solver = 'EXACT'
    apply_mods(o)

def box_uv(o, s=4.0):
    me = o.data
    uv = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = {0: (1, 2), 1: (0, 2), 2: (0, 1)}[ax]
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (co[a] * s, co[b] * s)
