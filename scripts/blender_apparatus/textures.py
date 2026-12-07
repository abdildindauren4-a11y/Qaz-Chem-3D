import os, math
from PIL import Image, ImageDraw, ImageFont

OUT = '/tmp/qazchem_tex'
os.makedirs(OUT, exist_ok=True)

def _font(sz, bold=False, mono=False):
    cands = [
        '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf' if mono and bold else
        '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf' if mono else
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    ]
    for p in cands:
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()

def make_scale(name, title, sub, marks, w=1024, h=1024, color=(245, 248, 252, 245)):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fb, fs, fm = _font(48, True), _font(28, False), _font(30, True, True)
    d.text((70, 60), title, fill=color, font=fb)
    d.text((70, 118), sub, fill=(color[0], color[1], color[2], 210), font=fs)
    d.rectangle([70, 162, 230, 212], outline=color, width=3)
    d.text((84, 170), 'BORO 3.3', fill=color, font=_font(26, True))
    x0 = 560
    d.line([(x0, 120), (x0, h - 90)], fill=color, width=5)
    for frac, label, major in marks:
        y = int(h - 100 - frac * (h - 230))
        ln = 95 if major else 48
        d.line([(x0, y), (x0 + ln, y)], fill=color, width=5 if major else 3)
        if label:
            d.text((x0 + ln + 14, y - 18), str(label), fill=color, font=fm)
    p = os.path.join(OUT, f'{name}.png'); im.save(p); return p

def make_burette_scale():
    im = Image.new('RGBA', (512, 2048), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = (245, 248, 252, 250)
    fm = _font(28, True, True)
    d.text((36, 24), '50 mL : 0.1', fill=c, font=_font(26, True))
    d.text((36, 56), '20°C EX ±0.05', fill=c, font=_font(20))
    for i in range(0, 501):
        y = int(110 + (i / 500.0) * 1880)
        ln = 92 if i % 50 == 0 else (62 if i % 10 == 0 else 34)
        if i % 2 == 0 or i % 10 == 0:
            d.line([(210, y), (210 + ln, y)], fill=c, width=4 if i % 10 == 0 else 2)
        if i % 50 == 0:
            d.text((314, y - 15), str(i // 10), fill=c, font=fm)
    p = os.path.join(OUT, 'burette_scale.png'); im.save(p); return p

def _ghs_diamond(d, cx, cy, r, kind):
    pts = [(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)]
    d.polygon(pts, fill=(255, 255, 255, 255))
    for i in range(4):
        d.line([pts[i], pts[(i + 1) % 4]], fill=(215, 28, 28, 255), width=9)
    ink = (20, 22, 26, 255)
    if kind == 'corrosive':
        d.rectangle([cx - 28, cy + 6, cx + 28, cy + 18], fill=ink)
        d.polygon([(cx - 24, cy - 24), (cx - 6, cy - 16), (cx - 10, cy - 8), (cx - 28, cy - 16)], fill=ink)
        d.ellipse([cx - 6, cy - 6, cx + 4, cy + 6], fill=ink)
    elif kind == 'oxidizer':
        d.ellipse([cx - 16, cy - 4, cx + 16, cy + 28], outline=ink, width=6)
        d.polygon([(cx, cy - 34), (cx + 15, cy - 6), (cx, cy - 12), (cx - 15, cy - 6)], fill=ink)
    else:
        d.text((cx - 11, cy - 28), '!', fill=ink, font=_font(52, True))

def make_ghs_label(name, formula, kaz_name, conc, cas, mw, ghs_list, accent=(25, 92, 168)):
    w, h = 1024, 560
    im = Image.new('RGBA', (w, h), (248, 249, 251, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, 74], fill=(*accent, 255))
    d.rectangle([8, 8, w - 8, h - 8], outline=(30, 36, 46, 255), width=4)
    d.text((34, 18), 'QAZCHEM ANALYTICAL REAGENT · ISO 6353', fill=(255, 255, 255, 255), font=_font(28, True))
    d.text((36, 96), formula, fill=(16, 20, 28, 255), font=_font(76, True))
    d.text((38, 188), kaz_name, fill=(35, 42, 54, 255), font=_font(38, True))
    d.rectangle([38, 252, 330, 314], fill=(*accent, 35), outline=(*accent, 255), width=3)
    d.text((54, 266), conc, fill=(*accent, 255), font=_font(32, True, True))
    d.text((38, 344), f'CAS: {cas}    M = {mw} г/моль', fill=(65, 72, 84, 255), font=_font(26, False, True))
    d.text((38, 392), 'Сақтау: тығыз жабылған ыдыста, +15..+25 °C', fill=(85, 92, 104, 255), font=_font(24))
    d.text((38, 434), 'ҚР Оқу-ағарту министрлігі · Мектеп зертханасы', fill=(100, 108, 120, 255), font=_font(22))
    for idx, g in enumerate(ghs_list):
        _ghs_diamond(d, w - 115 - idx * 165, 225, 72, g)
    p = os.path.join(OUT, f'label_{name}.png'); im.save(p); return p

def make_lcd(name, main_txt, unit_txt, sub_txt, bg=(14, 32, 28), fg=(92, 255, 196)):
    w, h = 640, 260
    im = Image.new('RGBA', (w, h), (*bg, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([6, 6, w - 6, h - 6], outline=(60, 110, 95, 255), width=4)
    d.text((28, 20), sub_txt, fill=(fg[0] // 2 + 60, fg[1] // 2 + 60, fg[2] // 2 + 60, 255), font=_font(24, True, True))
    d.text((34, 72), main_txt, fill=(*fg, 255), font=_font(96, True, True))
    d.text((w - 155, 112), unit_txt, fill=(*fg, 255), font=_font(44, True, True))
    d.text((28, 208), 'STABLE ●   CAL OK   25.0 °C', fill=(150, 220, 195, 220), font=_font(22, False, True))
    p = os.path.join(OUT, f'lcd_{name}.png'); im.save(p); return p

def make_wood():
    w, h = 512, 512
    im = Image.new('RGBA', (w, h), (156, 104, 58, 255))
    px = im.load()
    for y in range(h):
        for x in range(w):
            v = math.sin(y * 0.16 + math.sin(x * 0.03) * 2.5) * 16 + math.sin(y * 0.63 + x * 0.02) * 5
            r = max(0, min(255, int(158 + v)))
            g = max(0, min(255, int(104 + v * 0.72)))
            b = max(0, min(255, int(56 + v * 0.45)))
            px[x, y] = (r, g, b, 255)
    p = os.path.join(OUT, 'wood_oak.png'); im.save(p); return p

def build_all_textures():
    return {
        'erlen_scale': make_scale('erlen_250', '250 mL', 'DIN 12380 · ±5%',
                                  [(0.15, '50', True), (0.36, '100', True), (0.55, '150', True),
                                   (0.74, '200', True), (0.92, '250', True)]),
        'beaker_scale': make_scale('beaker_400', '400 mL', 'ISO 3819 · APPROX',
                                   [(0.18, '100', True), (0.30, '', False), (0.42, '200', True),
                                    (0.54, '', False), (0.66, '300', True), (0.78, '', False), (0.90, '400', True)]),
        'vol_mark': make_scale('vol_250', '250 mL', 'In 20°C · ±0.15 mL · A', [(0.86, '250', True)]),
        'burette': make_burette_scale(),
        'lbl_h2so4': make_ghs_label('h2so4', 'H₂SO₄', 'Күкірт қышқылы', '98% КОНЦ.', '7664-93-9', '98.08',
                                    ['corrosive', 'warn'], (185, 38, 38)),
        'lbl_cuso4': make_ghs_label('cuso4', 'CuSO₄·5H₂O', 'Мыс(II) сульфаты', '1.0 M ЕРІТІНДІ', '7758-99-8', '249.68',
                                    ['warn'], (18, 104, 188)),
        'lbl_kmno4': make_ghs_label('kmno4', 'KMnO₄', 'Калий перманганаты', '0.1 N СТАНДАРТ', '7722-64-7', '158.03',
                                    ['oxidizer', 'warn'], (118, 28, 142)),
        'lcd_balance': make_lcd('balance', '12.4805', 'g', 'QAZCHEM ANALYTICAL 0.1 mg'),
        'lcd_ph': make_lcd('ph', '7.02', 'pH', 'METTLER-QAZ pH / mV', (14, 24, 38), (96, 214, 255)),
        'lcd_volt': make_lcd('volt', '+1.102', 'V', 'DANIELL-JACOBI EMF · NERNST', (28, 18, 14), (255, 196, 76)),
        'lcd_power': make_lcd('power', '12.0', 'V DC', 'FARADAY ELECTROLYSIS · 1.45 A', (16, 24, 36), (86, 232, 255)),
        'lcd_calor': make_lcd('calor', '+28.64', '°C', 'CALORIMETER ΔH · ΔT = +3.64 K', (32, 18, 14), (255, 168, 82)),
        'lcd_centri': make_lcd('centri', '4500', 'RPM', 'QAZCHEM SPIN-6 · 2850 ×g', (14, 28, 34), (112, 255, 212)),
        'lcd_spectro': make_lcd('spectro', '0.684', 'Abs', 'UV-VIS λ = 525 nm · BEER LAW', (22, 16, 38), (198, 148, 255)),
        'lcd_rota': make_lcd('rota', '45.0', '°C', 'ROTAVAP 120 RPM · 180 mbar', (14, 30, 26), (98, 255, 178)),
        'lbl_ln2': make_ghs_label('ln2', 'N₂ (сұйық)', 'Криогендік азот', '-196 °C · КРИО', '7727-37-9', '28.01',
                                  ['warn'], (18, 118, 196)),
        'wood': make_wood(),
    }
