import os
from PIL import Image, ImageDraw, ImageFont

REN = '/home/antigravity/chemlab_3d/public/models/apparatus/renders'
ART = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/d0b7027a-7308-48b5-9b2f-4ccb233abd28'

ITEMS = [
    ('hoffmann_voltameter', '13. Гофман электролизері', '2H₂ : 1O₂ · Pt электродтар · 12.0 V DC'),
    ('soxhlet_extractor', '14. Сокслет экстракторы', 'Сифон циклі · 5 шарлы Аллин тоңазытқышы'),
    ('separatory_funnel_500ml', '15. Сквибб бөлгіш құйғышы', '500 мл · I₂/CCl₄ екі фазалы экстракция'),
    ('buchner_vacuum_filtration', '16. Бюхнер вакуумдық сүзгісі', 'Бунзен колбасы · Фарфор + PbI₂ тұнбасы'),
    ('bomb_calorimeter', '17. Калориметрлік қондырғы', 'Қос қабырғалы мыс/болат · +28.64 °C ΔH'),
    ('lab_centrifuge', '18. Зертханалық центрифуга', '6 ұяшықты 45° ротор · 4500 RPM · 2850 ×g'),
    ('uv_vis_spectrophotometer', '19. УК-Көрінетін Спектрофотометр', '4 кварц кювета · 525 нм · A = 0.684'),
    ('rotary_evaporator', '20. Роторлық буландырғыш', '45 °C су моншасы · Спиральді тоңазытқыш'),
    ('dewar_liquid_nitrogen', '21. Дьюар криогендік ыдысы', 'Сұйық азот N₂ (−196 °C) · Суық бу шлейфі'),
    ('mortar_pestle_crucible_set', '22. Фарфор келі, тигель & үштаған', '1100 °C отқа төзімді фарфор · Қысқыш'),
]

def fnt(sz, bold=False):
    p = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    return ImageFont.truetype(p, sz)

cw, ch, pad, hdr = 380, 330, 18, 106
cols, rows = 5, 2
W = pad + cols * (cw + pad)
H = hdr + rows * (ch + pad) + pad
canvas = Image.new('RGB', (W, H), (11, 17, 27))
d = ImageDraw.Draw(canvas)

d.text((pad + 6, 20), 'QazChem 3D — 2-Топтама: Жаңа 10 Blender 4.0 PBR Зертханалық 3D Модель (№13–22)',
       fill=(242, 246, 252), font=fnt(30, True))
d.text((pad + 6, 62), 'Жалпы қор: 22 дербес .glb PBR модель · Cycles HDRI рендерлері · WebGL 360° Рентген және Бөлшектеу',
       fill=(125, 211, 252), font=fnt(19, False))

for idx, (slug, title, sub) in enumerate(ITEMS):
    r, c = divmod(idx, cols)
    x = pad + c * (cw + pad)
    y = hdr + r * (ch + pad)
    d.rounded_rectangle([x, y, x + cw, y + ch], radius=14, fill=(20, 29, 44), outline=(48, 65, 92), width=2)
    p = os.path.join(REN, f'{slug}.png')
    if os.path.exists(p):
        im = Image.open(p).convert('RGB').resize((cw - 16, ch - 78), Image.Resampling.LANCZOS)
        canvas.paste(im, (x + 8, y + 8))
    d.text((x + 12, y + ch - 62), title, fill=(245, 248, 255), font=fnt(16, True))
    d.text((x + 12, y + ch - 36), sub, fill=(148, 168, 196), font=fnt(13, False))

out = os.path.join(ART, 'blender_10_new_apparatus_atlas.png')
canvas.save(out, quality=95)
print('Saved batch 2 master atlas:', out)
