import os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = '/tmp/qazchem_tex'
os.makedirs(OUT, exist_ok=True)

MH_OBJ = '/tmp/human_ref/mh_base.obj'
MH_TGT = '/tmp/mh_repo/makehuman/data/targets/macrodetails'


def load_morphed_mh():
    verts, uvs, groups = [], [], {}
    cur_g = 'none'
    for ln in open(MH_OBJ):
        if ln.startswith('v '):
            verts.append([float(x) for x in ln.split()[1:4]])
        elif ln.startswith('vt '):
            uvs.append([float(x) for x in ln.split()[1:3]])
        elif ln.startswith('g '):
            cur_g = ln.strip()[2:]
        elif ln.startswith('f '):
            face = []
            for tok in ln.split()[1:]:
                sp = tok.split('/')
                face.append((int(sp[0]) - 1, int(sp[1]) - 1 if len(sp) > 1 and sp[1] else 0))
            groups.setdefault(cur_g, []).append(face)

    V_raw = np.array(verts, dtype=np.float64)
    UV = np.array(uvs, dtype=np.float64)

    morphs = [
        ('asian-male-young.target', 0.66),
        ('caucasian-male-young.target', 0.34),
        ('universal-male-young-averagemuscle-averageweight.target', 1.00),
        ('proportions/male-young-averagemuscle-averageweight-idealproportions.target', 0.65),
    ]
    for rel, w in morphs:
        p = os.path.join(MH_TGT, rel)
        if not os.path.exists(p):
            continue
        for ln in open(p):
            if ln and not ln.startswith('#') and ln[0].isdigit():
                sp = ln.split()
                V_raw[int(sp[0])] += w * np.array([float(sp[1]), float(sp[2]), float(sp[3])])

    ymin = V_raw[:13380, 1].min()
    S = 1.06 * 0.10
    B = np.column_stack([V_raw[:, 0] * S, -V_raw[:, 2] * S, (V_raw[:, 1] - ymin) * S + 0.014])
    return V_raw, B, UV, groups


def eval_head_skin_srgb(P, groups, B_full):
    """
    Evaluates high-definition photorealistic Kazakh male facial & neck sRGB color
    at arbitrary 3D points P (Nx3) on the subdivided head/neck surface.
    """
    N = len(P)
    col = np.zeros((N, 3), dtype=np.float64)
    # Warm natural olive-golden Central Asian / Kazakh male skin base (rich under AgX lighting)
    col[:, 0] = 186.0
    col[:, 1] = 139.0
    col[:, 2] = 110.0

    l_eye_vis = list({vi for f in groups['helper-l-eye'] for vi, _ in f})
    u_teeth = list({vi for f in groups['helper-upper-teeth'] for vi, _ in f})
    l_teeth = list({vi for f in groups['helper-lower-teeth'] for vi, _ in f})
    eye_pts = B_full[l_eye_vis]
    eye_c = 0.5 * (eye_pts.min(0) + eye_pts.max(0))
    ey_x, ey_y_front, ey_z = abs(eye_c[0]), eye_pts[:, 1].min(), eye_c[2]

    # Exact oral commissure / lip seam height between upper & lower teeth
    m_z = 0.5 * (B_full[u_teeth][:, 2].min() + B_full[l_teeth][:, 2].max()) + 0.0012
    nose_z = m_z + 0.37 * (ey_z - m_z)

    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    front = np.clip((-y - 0.075) / 0.055, 0.0, 1.0)

    # 1. Subtle forehead / bridge T-zone golden warmth + neck ambient shadow
    tzone = np.exp(-(x / 0.042) ** 2 - ((z - (ey_z + 0.032)) / 0.030) ** 2) * front
    col[:, 0] += 6.0 * tzone
    col[:, 1] += 4.5 * tzone
    col[:, 2] += 2.5 * tzone

    neck_sh = np.clip((1.545 - z) / 0.085, 0.0, 1.0)
    col *= (1.0 - 0.10 * neck_sh)[:, None]

    # 2. Malar cheek warmth, nose-tip & ear helix microcirculation
    for cx in (-ey_x * 1.30, ey_x * 1.30):
        w_ch = np.exp(-((x - cx) / 0.026) ** 2 - ((z - (nose_z + 0.009)) / 0.022) ** 2) * front
        col[:, 0] += 13.0 * w_ch
        col[:, 1] -= 3.5 * w_ch
        col[:, 2] -= 4.5 * w_ch

    w_nt = np.exp(-(x / 0.015) ** 2 - ((z - nose_z) / 0.014) ** 2) * np.clip((-y - 0.132) / 0.030, 0.0, 1.0)
    col[:, 0] += 11.0 * w_nt
    col[:, 1] -= 3.5 * w_nt
    col[:, 2] -= 4.0 * w_nt

    w_ear = np.exp(-((np.abs(x) - 0.088) / 0.015) ** 2 - ((z - (ey_z - 0.016)) / 0.028) ** 2)
    col[:, 0] += 12.0 * w_ear
    col[:, 1] -= 4.0 * w_ear
    col[:, 2] -= 4.5 * w_ear

    # 3. Nostril cavities & nasolabial crease depth
    for nx in (-0.0105, 0.0105):
        wnos = np.exp(-((x - nx) / 0.0055) ** 2 - ((z - (nose_z - 0.0075)) / 0.0038) ** 2) * np.clip((-y - 0.132) / 0.022, 0.0, 1.0)
        col *= (1.0 - 0.52 * wnos)[:, None]

    # 4. Natural Dual-Tone Male Lips (rich natural rose-umber upper lip, warmer fuller lower lip, crisp oral seam!)
    lip_front = np.clip((-y - 0.115) / 0.014, 0.0, 1.0)
    cupid = 0.0020 * np.cos(np.clip(x / 0.015, -1.0, 1.0) * math.pi) - 0.0009 * np.exp(-(x / 0.0045) ** 2)
    u_center = m_z + 0.0042 + 0.5 * cupid
    w_ulip = np.exp(-(x / 0.0245) ** 2 * 1.45 - ((z - u_center) / 0.0056) ** 2 * 1.65) * lip_front * (z >= m_z - 0.0008)
    l_center = m_z - 0.0048
    w_llip = np.exp(-(x / 0.0235) ** 2 * 1.55 - ((z - l_center) / 0.0062) ** 2 * 1.60) * lip_front * (z <= m_z + 0.0008)

    lip_creases = 1.0 + 0.05 * np.sin(x * 1150.0)
    wu = np.clip(w_ulip * 0.95, 0.0, 0.95)
    wl = np.clip(w_llip * 0.94, 0.0, 0.94)

    col[:, 0] = col[:, 0] * (1.0 - wu) + (128.0 * lip_creases) * wu
    col[:, 1] = col[:, 1] * (1.0 - wu) + (54.0 * lip_creases) * wu
    col[:, 2] = col[:, 2] * (1.0 - wu) + (54.0 * lip_creases) * wu

    col[:, 0] = col[:, 0] * (1.0 - wl) + (152.0 * lip_creases) * wl
    col[:, 1] = col[:, 1] * (1.0 - wl) + (68.0 * lip_creases) * wl
    col[:, 2] = col[:, 2] * (1.0 - wl) + (65.0 * lip_creases) * wl

    # Crisp oral commissure seam
    w_seam = np.exp(-(x / 0.024) ** 2 * 1.3 - ((z - m_z) / 0.0013) ** 2 * 2.0) * lip_front
    col *= (1.0 - 0.46 * w_seam)[:, None]

    # 5. Eyelid palpebral crease, dark lashline & medial tear-duct warmth
    for sx in (-1.0, 1.0):
        de = ((x - sx * ey_x) / 0.0168) ** 2 + ((z - ey_z) / 0.0074) ** 2
        w_lash = np.exp(-((de - 0.56) / 0.24) ** 2) * np.clip((-y - 0.126) / 0.020, 0.0, 1.0)
        col[:, 0] -= 48.0 * w_lash
        col[:, 1] -= 46.0 * w_lash
        col[:, 2] -= 42.0 * w_lash
        # Upper orbital crease
        w_orb = np.exp(-((x - sx * ey_x) / 0.016) ** 2 - ((z - (ey_z + 0.0088)) / 0.0022) ** 2) * front
        col *= (1.0 - 0.22 * w_orb)[:, None]

    # 6. Hair-Stroked Arched Dark-Espresso Male Eyebrows (clearly above glasses frame at ey_z + 0.0225!)
    for sx in (-1.0, 1.0):
        bx = sx * x
        u_br = np.clip((bx - 0.0125) / 0.043, 0.0, 1.0)
        arch_z = (ey_z + 0.0215) + 0.0048 * np.sin(u_br * math.pi * 0.76)
        in_x = np.clip((bx - 0.0115) / 0.0055, 0.0, 1.0) * np.clip((0.0565 - bx) / 0.0075, 0.0, 1.0)
        thick = 0.0045 * (1.0 - 0.34 * u_br)
        # Angled hair-stroke modulation!
        stroke = 0.84 + 0.16 * np.sin((bx * 0.86 - (z - arch_z) * 0.50) * 1650.0)
        w_brow = in_x * np.exp(-((z - arch_z) / thick) ** 2 * 1.65) * front * stroke
        wb = np.clip(w_brow * 0.92, 0.0, 0.94)
        col[:, 0] = col[:, 0] * (1.0 - wb) + 22.0 * wb
        col[:, 1] = col[:, 1] * (1.0 - wb) + 17.0 * wb
        col[:, 2] = col[:, 2] * (1.0 - wb) + 15.0 * wb

    # 7. Subtle clean-shaven masculine jawline & chin micro-stubble shadow
    jaw_zone = (
        np.clip((m_z - 0.006 - z) / 0.018, 0.0, 1.0)
        * np.clip((z - (m_z - 0.052)) / 0.022, 0.0, 1.0)
        * np.clip((-y - 0.065) / 0.045, 0.0, 1.0)
    )
    col[:, 0] -= 9.5 * jaw_zone
    col[:, 1] -= 5.5 * jaw_zone
    col[:, 2] -= 3.5 * jaw_zone

    # 8. Soft natural scalp & sideburn hairline shadow so hair transition is 100% seamless
    forehead_hl = ey_z + 0.050 - 0.005 * np.cos(np.clip(x / 0.080, -1.0, 1.0) * math.pi * 0.5)
    on_scalp = (
        ((y < -0.085) & (z > forehead_hl - 0.004))
        | ((y >= -0.085) & (y < -0.026) & (np.abs(x) > 0.068) & (z > ey_z - 0.010) & ~((np.abs(x) > 0.080) & (y > -0.058) & (z < ey_z + 0.009)))
        | ((y >= -0.026) & (z > ey_z - 0.058))
    )
    w_scalp = on_scalp.astype(np.float64) * 0.68
    col[:, 0] = col[:, 0] * (1.0 - w_scalp) + 28.0 * w_scalp
    col[:, 1] = col[:, 1] * (1.0 - w_scalp) + 22.0 * w_scalp
    col[:, 2] = col[:, 2] * (1.0 - w_scalp) + 20.0 * w_scalp

    return np.clip(col, 14.0, 244.0)


def assign_head_cylindrical_uv_and_bake(head_obj, groups, B_full):
    """
    Assigns a dedicated, seam-free frontal/cylindrical UV map (seam hidden at +Y back of head)
    to the subdivided Chemist_HeadNeck mesh so the face occupies ~1500x1500 px of a 2048x2048 texture!
    """
    me = head_obj.data
    uv_layer = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')

    zs = [v.co.z for v in me.vertices]
    z0, z1 = min(zs) - 0.003, max(zs) + 0.003
    cy = -0.035  # central head/neck axis in Y

    # Compute cylindrical UVs per loop, handling seam wrap at back of head (+Y, atan2 near +-pi)
    for poly in me.polygons:
        us = []
        vs = []
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            ang = math.atan2(co.x, -(co.y - cy))  # 0 at front (-Y), +-pi at back (+Y)
            u = 0.5 + ang / (2.0 * math.pi)
            v = (co.z - z0) / (z1 - z0)
            us.append(u)
            vs.append(v)
        # Prevent wrap-around stretching across back-of-head seam
        if max(us) - min(us) > 0.5:
            us = [u + 1.0 if u < 0.5 else u for u in us]
        for li, u, v in zip(poly.loop_indices, us, vs):
            uv_layer.data[li].uv = (u, v)

    # Bake 2048x2048 texture directly from subdivided head triangles!
    W = 2048
    P = np.array([[v.co.x, v.co.y, v.co.z] for v in me.vertices], dtype=np.float64)
    v_col = eval_head_skin_srgb(P, groups, B_full)
    img = np.full((W, W, 3), [186.0, 139.0, 110.0], dtype=np.float32)

    for poly in me.polygons:
        lps = list(poly.loop_indices)
        tris = [(lps[0], lps[i], lps[i + 1]) for i in range(1, len(lps) - 1)]
        for l0, l1, l2 in tris:
            i0, i1, i2 = me.loops[l0].vertex_index, me.loops[l1].vertex_index, me.loops[l2].vertex_index
            u0, v0 = uv_layer.data[l0].uv
            u1, v1 = uv_layer.data[l1].uv
            u2, v2 = uv_layer.data[l2].uv
            if max(u0, u1, u2) > 1.02 or (max(u0, u1, u2) - min(u0, u1, u2)) > 0.25:
                continue
            p0 = np.array([u0 * (W - 1), (1.0 - v0) * (W - 1)])
            p1 = np.array([u1 * (W - 1), (1.0 - v1) * (W - 1)])
            p2 = np.array([u2 * (W - 1), (1.0 - v2) * (W - 1)])
            xmin = max(0, int(min(p0[0], p1[0], p2[0])) - 1)
            xmax = min(W - 1, int(max(p0[0], p1[0], p2[0])) + 1)
            ymin = max(0, int(min(p0[1], p1[1], p2[1])) - 1)
            ymax = min(W - 1, int(max(p0[1], p1[1], p2[1])) + 1)
            if xmax < xmin or ymax < ymin:
                continue
            den = (p1[1] - p2[1]) * (p0[0] - p2[0]) + (p2[0] - p1[0]) * (p0[1] - p2[1])
            if abs(den) < 1e-5:
                continue
            xs, ys = np.meshgrid(np.arange(xmin, xmax + 1), np.arange(ymin, ymax + 1))
            w0 = ((p1[1] - p2[1]) * (xs - p2[0]) + (p2[0] - p1[0]) * (ys - p2[1])) / den
            w1 = ((p2[1] - p0[1]) * (xs - p2[0]) + (p0[0] - p2[0]) * (ys - p2[1])) / den
            w2 = 1.0 - w0 - w1
            inside = (w0 >= -0.04) & (w1 >= -0.04) & (w2 >= -0.04)
            if not np.any(inside):
                continue
            w0c = np.clip(w0[inside], 0.0, 1.0)
            w1c = np.clip(w1[inside], 0.0, 1.0)
            w2c = np.clip(w2[inside], 0.0, 1.0)
            s = np.maximum(1e-6, w0c + w1c + w2c)
            img[ymin:ymax + 1, xmin:xmax + 1][inside] = (
                w0c[:, None] * v_col[i0] + w1c[:, None] * v_col[i1] + w2c[:, None] * v_col[i2]
            ) / s[:, None]

    pil_im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=0.8))
    arr = np.array(pil_im, dtype=np.float32)
    rng = np.random.default_rng(42)
    # Fine skin micro-pore grain across 2048x2048!
    pores = rng.normal(0.0, 2.2, (W, W, 1)).astype(np.float32)
    arr = np.clip(arr + pores, 0, 255).astype(np.uint8)
    skin_path = os.path.join(OUT, 'chemist_head_skin_2k.png')
    Image.fromarray(arr).save(skin_path)
    return skin_path


def build_fabric_and_hair_textures():
    rng = np.random.default_rng(7)
    W = 512
    y, x = np.mgrid[0:W, 0:W]

    # 1. Crisp 240gsm Lab Coat Cotton Twill (slightly warm off-white so lighting doesn't clip!)
    twill = np.sin((x + y * 2) * 2 * math.pi / 6.0) * 4.0 + rng.normal(0, 1.4, (W, W))
    coat = np.zeros((W, W, 3), dtype=np.uint8)
    coat[:, :, 0] = np.clip(226 + twill, 205, 242)
    coat[:, :, 1] = np.clip(230 + twill, 210, 246)
    coat[:, :, 2] = np.clip(236 + twill, 215, 250)
    coat_p = os.path.join(OUT, 'coat_twill_hd.png')
    Image.fromarray(coat).save(coat_p)

    # 2. Charcoal Worsted Wool Trousers
    wool = np.sin((x - y) * 2 * math.pi / 5.0) * 3.2 + rng.normal(0, 1.8, (W, W))
    tr = np.zeros((W, W, 3), dtype=np.uint8)
    tr[:, :, 0] = np.clip(38 + wool, 22, 62)
    tr[:, :, 1] = np.clip(45 + wool, 28, 70)
    tr[:, :, 2] = np.clip(58 + wool, 36, 84)
    tr_p = os.path.join(OUT, 'trouser_wool_hd.png')
    Image.fromarray(tr).save(tr_p)

    # 3. Crisp Light-Sky / Slate-Blue Oxford Dress Shirt
    ox = ((x % 3 == 0) ^ (y % 3 == 0)).astype(np.float32) * 6.5 + rng.normal(0, 1.0, (W, W))
    sh = np.zeros((W, W, 3), dtype=np.uint8)
    sh[:, :, 0] = np.clip(162 + ox, 145, 185)
    sh[:, :, 1] = np.clip(192 + ox, 175, 215)
    sh[:, :, 2] = np.clip(222 + ox, 205, 242)
    sh_p = os.path.join(OUT, 'shirt_oxford_hd.png')
    Image.fromarray(sh).save(sh_p)

    # 4. Deep-Teal / Navy Diagonal Silk Academic Tie
    stripe = (np.sin((x + y) * 2 * math.pi / 28.0) > 0.62).astype(np.float32) * 28.0
    tie = np.zeros((W, W, 3), dtype=np.uint8)
    tie[:, :, 0] = np.clip(16 + stripe * 0.4, 10, 60)
    tie[:, :, 1] = np.clip(58 + stripe * 1.1, 42, 115)
    tie[:, :, 2] = np.clip(82 + stripe * 1.2, 62, 140)
    tie_p = os.path.join(OUT, 'tie_silk_hd.png')
    Image.fromarray(tie).save(tie_p)

    # 5. Multi-strand Espresso/Black Kazakh Male Hair Texture
    strands = (
        np.sin(x * 0.55 + np.sin(y * 0.04) * 1.8) * 7.5
        + np.sin(x * 1.7 + 0.7) * 4.5
        + np.sin(x * 3.9) * 2.5
        + rng.normal(0, 2.2, (W, W))
    )
    hr = np.zeros((W, W, 3), dtype=np.uint8)
    hr[:, :, 0] = np.clip(24 + strands, 8, 48)
    hr[:, :, 1] = np.clip(19 + strands * 0.82, 6, 38)
    hr[:, :, 2] = np.clip(17 + strands * 0.75, 6, 35)
    hr_p = os.path.join(OUT, 'hair_strands_hd.png')
    Image.fromarray(hr).save(hr_p)

    # 6. Enhanced Warm Chestnut-Brown Eye Texture (opaque, boosted amber iris detail + crisp sclera)
    src_eye = Image.open('/tmp/mh_repo/makehuman/data/eyes/materials/brown_eye.png').convert('RGBA')
    ea = np.array(src_eye, dtype=np.float32)
    # Warm up & enrich the dark brown iris tones (where R>25 and G<60 and B<30) so iris fibers pop!
    iris_mask = (ea[:, :, 3] > 200) & (ea[:, :, 0] > 18) & (ea[:, :, 0] < 140) & (ea[:, :, 2] < 55)
    ea[:, :, 0][iris_mask] = np.clip(ea[:, :, 0][iris_mask] * 1.48 + 14.0, 0, 220)
    ea[:, :, 1][iris_mask] = np.clip(ea[:, :, 1][iris_mask] * 1.65 + 8.0, 0, 150)
    ea[:, :, 2][iris_mask] = np.clip(ea[:, :, 2][iris_mask] * 1.30 + 3.0, 0, 95)
    eye_rgb = np.clip(ea[:, :, :3], 0, 255).astype(np.uint8)
    eye_p = os.path.join(OUT, 'eye_kazakh_brown.png')
    Image.fromarray(eye_rgb).save(eye_p)

    # 7. High-Contrast Kazakh Photo ID Badge
    im = Image.new('RGBA', (512, 320), (246, 249, 253, 255))
    d = ImageDraw.Draw(im)
    f_b = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 28)
    f_s = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 21)
    d.rectangle([0, 0, 512, 68], fill=(13, 128, 118, 255))
    d.rectangle([6, 6, 506, 314], outline=(30, 42, 58, 255), width=4)
    d.text((24, 18), 'QAZCHEM 3D LABORATORY', fill=(255, 255, 255, 255), font=f_b)
    d.rounded_rectangle([26, 92, 146, 242], radius=14, fill=(210, 228, 242, 255), outline=(13, 128, 118, 255), width=3)
    d.ellipse([60, 112, 112, 164], fill=(186, 139, 110, 255), outline=(45, 62, 80, 255), width=2)
    d.pieslice([58, 108, 114, 142], 180, 360, fill=(24, 19, 17, 255))
    d.pieslice([38, 166, 134, 252], 180, 360, fill=(255, 255, 255, 255), outline=(45, 62, 80, 255), width=2)
    d.text((168, 98), 'Айбек Нұрланұлы', fill=(18, 24, 34, 255), font=f_b)
    d.text((168, 140), 'Жетекші зертханашы', fill=(13, 128, 118, 255), font=f_s)
    d.text((168, 178), 'Бөлім: Аналитикалық 3D', fill=(72, 82, 96, 255), font=f_s)
    d.text((168, 214), 'Рұқсат: Boro-3.3 / GHS-A', fill=(72, 82, 96, 255), font=f_s)
    for bx in range(28, 480, 9):
        bw = 5 if (bx // 9) % 3 == 0 else 3
        d.rectangle([bx, 266, bx + bw, 296], fill=(24, 30, 38, 255))
    badge_p = os.path.join(OUT, 'chemist_badge_hd.png')
    im.save(badge_p)

    return {
        'coat': coat_p,
        'trouser': tr_p,
        'shirt': sh_p,
        'tie': tie_p,
        'hair': hr_p,
        'badge': badge_p,
        'eye_brown': eye_p,
    }
