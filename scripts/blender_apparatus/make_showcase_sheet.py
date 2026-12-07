import os
from PIL import Image, ImageDraw, ImageFont

REN = '/home/antigravity/chemlab_3d/public/models/apparatus/renders'
ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/d0b7027a-7308-48b5-9b2f-4ccb233abd28'

ITEMS = [
    ('erlenmeyer_250ml', '1. Эрленмейер колбасы (250 мл)', 'DIN 12380 · Boro 3.3 · ПТФЭ якорь'),
    ('beaker_400ml', '2. Гриффин стақаны (400 мл)', 'ISO 3819 · Шыны таяқша · CuSO₄'),
    ('burette_50ml', '3. Титрлеу бюреткасы (50 мл · А)', 'ISO 385 · ±0.05 мл · KMnO₄'),
    ('volumetric_flask_250ml', '4. Өлшеуіш колба (250 мл · А)', 'ISO 1042 · Сақиналы белгі · K₂Cr₂O₇'),
    ('test_tube_rack', '5. Сынауықтар жинағы (6 катион)', 'Емен штатив · d-элемент иондары'),
    ('ghs_reagent_bottles', '6. ISO GL45 Реактив бөтелкелері', 'GHS қазақша затбелгі · Янтарь шыны'),
    ('bunsen_burner', '7. Бунзен газ жанарғысы', '1540 °C екі конусты жалын · Жез реттегіш'),
    ('liebig_distillation', '8. Либих айдау қондырғысы', 'Колбақыздырғыш · Сулы тоңазытқыш'),
    ('daniell_cell', '9. Даниэль–Якоби элементі', 'Zn | ZnSO₄ || CuSO₄ | Cu · +1.102 В'),
    ('analytical_balance', '10. Аналитикалық таразы', '0.0001 г дәлдік · Шыны желқалқа'),
    ('ph_meter', '11. Стационарлық pH-метр', 'Ag/AgCl электрод · Магниттік араластырғыш'),
    ('kipps_apparatus', '12. Кипп газ өндіру аппараты', 'Үш сфералы реактор · H₂ / CO₂ синтезі'),
]

def fnt(sz, bold=False):
    p = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    return ImageFont.truetype(p, sz)

cw, ch, pad, hdr = 440, 360, 20, 110
cols, rows = 4, 3
W = pad + cols * (cw + pad)
H = hdr + rows * (ch + pad) + pad
canvas = Image.new('RGB', (W, H), (11, 17, 27))
d = ImageDraw.Draw(canvas)

d.text((pad + 6, 22), 'QazChem 3D — Blender 4.0 PBR Зертханалық Құрал-Жабдықтар Атласы (12 GLB модель)',
       fill=(242, 246, 252), font=fnt(32, True))
d.text((pad + 6, 66), 'Cycles HDRI рендерлері · Боросиликат шыны (IOR 1.47) · Реалды мениск · Қазақша GHS стандарттары',
       fill=(125, 211, 252), font=fnt(20, False))

for idx, (slug, title, sub) in enumerate(ITEMS):
    r, c = divmod(idx, cols)
    x = pad + c * (cw + pad)
    y = hdr + r * (ch + pad)
    d.rounded_rectangle([x, y, x + cw, y + ch], radius=14, fill=(20, 29, 44), outline=(48, 65, 92), width=2)
    p = os.path.join(REN, f'{slug}.png')
    if os.path.exists(p):
        im = Image.open(p).convert('RGB').resize((cw - 16, ch - 82), Image.Resampling.LANCZOS)
        canvas.paste(im, (x + 8, y + 8))
    d.text((x + 14, y + ch - 66), title, fill=(245, 248, 255), font=fnt(18, True))
    d.text((x + 14, y + ch - 38), sub, fill=(148, 168, 196), font=fnt(14, False))

out = os.path.join(ART, 'blender_12_apparatus_master_atlas.png')
canvas.save(out, quality=95)
print('Saved master atlas:', out)
