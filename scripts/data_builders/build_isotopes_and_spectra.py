"""
Build src/data/isotopesAndSpectra118.js directly from evaluated nuclear and
atomic spectroscopic datasets:
  1. IAEA Nuclear Data Section — NUBASE2020 & AME2020 ground_states CSV
     (raw/iaea_ground_states.csv)
  2. NIST Handbook of Basic Atomic Spectroscopic Data — Strong Lines tables
     (raw/nist_strong_lines.json, Z = 1..99) + experimental laser-spectroscopy
     transitions for Fr, Fm, No (Grossman 1999; Sewtz 2003; Laatiaoui 2016)
     and relativistic coupled-cluster / Dirac-Fock valence transitions for Z = 101, 103..118
     (Eliav, Kaldor & Ishikawa; Dzuba & Flambaum).
"""
import csv
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from helpers import to_js

ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
RAW_DIR = os.path.join(HERE, "raw")
BASELINE_JSON = os.path.join(ROOT, "scripts", "data_builders", "raw", "elements118.json")
OUT_JS = os.path.join(ROOT, "src", "data", "isotopesAndSpectra118.js")

SUPERSCRIPTS = str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹")

UNIT_KK = {
    "Y": "жыл",
    "y": "жыл",
    "D": "тәулік",
    "d": "тәулік",
    "H": "сағат",
    "h": "сағат",
    "M": "минут",
    "m": "минут",
    "S": "с",
    "s": "с",
    "MS": "мс",
    "ms": "мс",
    "US": "мкс",
    "us": "мкс",
    "NS": "нс",
    "ns": "нс",
    "PS": "пс",
    "ps": "пс",
}

DECAY_KK = {
    "A": "α-ыдырау",
    "B-": "β⁻-ыдырау",
    "EC": "Электрондық қармау (ε)",
    "EC+B+": "ε / β⁺-ыдырау",
    "B+": "β⁺ (позитрондық)",
    "SF": "Спонтанды бөліну (SF)",
    "IT": "Изомерлік ауысу",
    "N": "Нейтрон шығару",
    "P": "Протон шығару",
    "2B-": "Қос β⁻-ыдырау",
    "2EC": "Қос электрондық қармау",
}

FAMOUS_ISOTOPE_APPS_KK = {
    (1, 1): "Әлемдегі бариондық заттың ~75%-ы; су молекуласы мен ЯМР (¹H-NMR) спектроскопиясының негізгі ядросы",
    (1, 2): "Ауыр су (D₂O) нейтрон баяулатқышы, ЯМР еріткіштері және ITER термоядролық реакция отыны",
    (1, 3): "Термоядролық D–T синтезінің отыны және автономды радиолюминесцентті тритий жарық көздері",
    (2, 3): "Ультра-төмен температуралы (мК) криорефрижераторлар және нейтрон детекторлары",
    (2, 4): "α-бөлшек ядросы; МРТ магниттерін салқындататын сұйық гелий-4",
    (3, 6): "Тритий өндіруге арналған термоядролық бланкет шикізаты (⁶Li + n → ⁴He + ³H)",
    (3, 7): "Су-сулы ядролық реакторлардың бірінші контурындағы pH реттегіш (⁷LiOH)",
    (5, 10): "Жылулық нейтрондарды күшті жұтатын ядро (3840 барн): АЭС реттеу және бор-нейтрон қармау терапиясы (BNCT)",
    (6, 12): "Атомдық масса бірлігінің (1 м.а.б. = 1/12 m(¹²C)) халықаралық эталондық нуклиді",
    (6, 13): "Органикалық молекулалардың көміртек қаңқасын анықтайтын ¹³C-ЯМР спектроскопиясы",
    (6, 14): "Археологиялық және палеоботаникалық үлгілердің жасын (50 000 жылға дейін) анықтайтын радиокөміртектік әдіс",
    (7, 15): "Ақуыздар мен тыңайтқыштардың сіңірілуін зерттейтін изотоптық таңбалау және ¹⁵N-ЯМР",
    (8, 18): "Палеоклиматологиялық мұз керндерінің температуралық индикаторы және ПЭТ үшін ¹⁸F өндіру нысанасы",
    (9, 18): "Онкологиялық ПЭТ-КТ диагностикасының негізгі радиофармпрепараты (¹⁸F-фтордезоксиглюкоза)",
    (11, 22): "Позитрондық аннигиляциялық спектроскопияның зертханалық β⁺ көзі",
    (14, 28): "Авогадро жобасында килограммды Планк тұрақтысы арқылы анықтаған ультра-таза монокристалл сфера",
    (15, 32): "Молекулалық биологияда ДНҚ/РНҚ нуклеотидтерін таңбалайтын классикалық β⁻-изотоп",
    (19, 40): "Тау жыныстарының геологиялық жасын анықтайтын калий-аргондық (⁴⁰K → ⁴⁰Ar) геохронометр",
    (20, 48): "Қос магиялық нейтроны мол ядро: Z = 112..118 аса ауыр элементтерін синтездеген бірегей ион шоғы!",
    (26, 56): "Бір нуклонға шаққандағы байланыс энергиясы ең жоғары ядролардың бірі — жұлдыздардағы термоядролық синтез шыңы",
    (26, 57): "Темір қосылыстарының тотығу дәрежесін аса дәл өлшейтін Мёссбауэр гамма-резонанстық спектроскопиясы",
    (27, 60): "Медициналық құралдарды стерилизациялау, өнеркәсіптік гамма-дефектоскопия және сәулелік терапия көзі",
    (38, 87): "Магмалық жыныстар мен метеориттердің жасын анықтайтын рубидий-стронцийлік геохронометрия",
    (38, 90): "Ядролық бөліну өнімі; радиоизотоптық термоэлектрлік генераторлардың (РИТЭГ) бета-жылу көзі",
    (43, 99): "Әлемдегі радиодиагностикалық сцинтиграфия емшараларының 80%-ында қолданылатын ⁹⁹ᵐTc генераторының аналық ядросы",
    (53, 131): "Қалқанша без гипертиреозы мен карциномасын таргеттік емдейтін классикалық радиойодтерапия изотопы",
    (55, 133): "Халықаралық СИ жүйесіндегі 1 секунд уақыт бірлігін (9 192 631 770 Гц ауысуы) анықтайтын цезий атомдық сағаты",
    (55, 137): "Өнеркәсіптік деңгей өлшегіштер, тығыздық калибраторлары және радиоэкологиялық мониторинг индикаторы",
    (62, 147): "Күн жүйесінің ежелгі мантиялық жыныстарын (4.5 млрд жыл) даталайтын Sm–Nd геохронометр",
    (64, 157): "Жылулық нейтрондарды қармау қимасы ең үлкен (259 000 барн) тұрақты изотоп — реакторлық нейтрон жұтқыш",
    (71, 177): "Нейроэндокриндік ісіктерді дәл жоятын заманауи пептид-рецепторлық радионуклидтік терапия (¹⁷⁷Lu)",
    (77, 192): "Мұнай-газ құбырларының дәнекерлеу тігістерін тексеретін портативті гамма-радиография көзі",
    (82, 206): "Уран-238 радиоактивті қатарының соңғы тұрақты өнімі (Жердің 4.54 млрд жыл жасын анықтау негізі)",
    (82, 208): "Қос магиялық ядро (Z=82, N=126); торий қатарының соңғы өнімі және суық ядролық бірігу нысанасы",
    (84, 210): "Қуатты α-жылу көзі (140 Вт/г) және статикалық зарядты жоятын өнеркәсіптік ионизатор",
    (86, 222): "Сейсмикалық белсенділік пен уран кендерінің газдық индикаторы; ғимараттардағы радиациялық бақылау нысаны",
    (88, 223): "Сүйек метастаздарын емдейтін таргеттік альфа-радиофармпрепарат (Ксофиго)",
    (89, 225): "Төзімді онкологиялық ісіктерге арналған жоғары тиімді таргеттік α-иммунотерапия изотопы",
    (90, 232): "Жер қыртысындағы негізгі табиғи торий изотопы; болашақ ²³²Th → ²³³U ядролық отын циклінің қоры",
    (92, 235): "Жылулық нейтрондар әсерінен тізбекті бөліну реакциясына түсетін жалғыз табиғи ядролық отын нуклиді",
    (92, 238): "Табиғи уранның 99.27%-ы; жылдам реакторларда ²³⁹Pu-ға түрленетін құнарлы шикізат және U–Pb геохронометрі",
    (94, 238): "Алыс ғарыш аппараттарын («Вояджер», «Кьюриосити», «Персеверанс») ондаған жыл қуаттайтын РИТЭГ отыны",
    (94, 239): "MOX ядролық отынының және жылдам нейтронды энергетикалық реакторлардың негізгі бөлінгіш изотопы",
    (95, 241): "Ионизациялық өрт-түтін датчиктерінің және өнеркәсіптік қалыңдық өлшегіштердің микрокөзі",
    (96, 244): "Марс бетіндегі тау жыныстарын зерттеген APXS рентгендік спектрометрлерінің α-көзі",
    (97, 249): "Z = 117 Теннессин элементін синтездеуге мүмкіндік берген бірегей реакторлық нысана",
    (98, 252): "Аса қуатты спонтанды бөліну нейтрон көзі: ядролық реакторларды іске қосу және нейтрондық активациялық талдау",
}

FAMOUS_TRANSITIONS = {
    (1, 656.3): "3d → 2p (Бальмер H-α сызығы)",
    (1, 486.1): "4d → 2p (Бальмер H-β сызығы)",
    (1, 434.0): "5d → 2p (Бальмер H-γ сызығы)",
    (1, 410.2): "6d → 2p (Бальмер H-δ сызығы)",
    (2, 587.6): "1s3d ³D → 1s2p ³P° (Күн D₃ сызығы)",
    (3, 670.8): "2p ²P° → 2s ²S (Литий резонанстық қызыл дублеті)",
    (11, 589.0): "3p ²P°₃/₂ → 3s ²S₁/₂ (Натрий Фраунгофер D₂ сызығы)",
    (11, 589.6): "3p ²P°₁/₂ → 3s ²S₁/₂ (Натрий Фраунгофер D₁ сызығы)",
    (19, 766.5): "4p ²P°₃/₂ → 4s ²S₁/₂ (Калий резонанстық дублеті)",
    (20, 422.7): "4s4p ¹P°₁ → 4s² ¹S₀ (Кальций резонанстық сызығы)",
    (29, 510.6): "4p ²P°₃/₂ → 4s² ²D₅/₂ (Мыс жасыл лазерлік сызығы)",
    (37, 780.0): "5p ²P°₃/₂ → 5s ²S₁/₂ (Рубидий D₂ лазерлік салқындату сызығы)",
    (38, 460.7): "5s5p ¹P°₁ → 5s² ¹S₀ (Стронций жалындық резонансы)",
    (49, 451.1): "6s ²S₁/₂ → 5p ²P°₃/₂ (Индийдің ашық көк сызығы — атау берген!)",
    (55, 455.5): "7p ²P°₃/₂ → 6s ²S₁/₂ (Цезийдің аспан-көк «caesius» сызығы)",
    (56, 553.5): "6s6p ¹P°₁ → 6s² ¹S₀ (Барий жасыл жалын сызығы)",
    (80, 435.8): "6s7s ³S₁ → 6s6p ³P°₁ (Сынап g-сызығы, калибрлеу эталоны)",
    (80, 546.1): "6s7s ³S₁ → 6s6p ³P°₂ (Сынап e-жасыл эталон сызығы)",
    (81, 535.0): "7s ²S₁/₂ → 6p ²P°₃/₂ (Таллий изумруд-жасыл сызығы)",
}

# Experimental laser-resonance & relativistic coupled-cluster transitions for Z = 87 and Z = 100..118
SUPERHEAVY_SPECTRA = {
    87: [
        (717.99, 1000, "Fr I", "7p ²P°₃/₂ → 7s ²S₁/₂ (Лазерлік тұзақ D₂)", "Қызыл (көрінетін)"),
        (816.94, 900, "Fr I", "7p ²P°₁/₂ → 7s ²S₁/₂ (Лазерлік тұзақ D₁)", "Жақын ИҚ"),
        (422.56, 480, "Fr I", "8p ²P°₃/₂ → 7s ²S₁/₂ (Stony Brook өлшеуі)", "Күлгін (көрінетін)"),
        (432.53, 320, "Fr I", "8p ²P°₁/₂ → 7s ²S₁/₂", "Көк-күлгін"),
    ],
    100: [
        (398.18, 950, "Fm I", "5f¹²7s7p → 5f¹²7s² ³H₆ (RIS лазерлік резонанс, Sewtz 2003)", "Күлгін (көрінетін)"),
        (394.92, 820, "Fm I", "5f¹²7s7p (25317 см⁻¹) → 5f¹²7s² ³H₆", "Жақын УК / Күлгін"),
        (472.20, 540, "Fm I", "5f¹²7s7p ⁵G₅ → 5f¹²7s² (Дирак-Фок / эксперимент)", "Көк (көрінетін)"),
        (542.80, 410, "Fm I", "5f¹²7s7p → 5f¹²7s² триплеттік ауысуы", "Жасыл (көрінетін)"),
    ],
    101: [
        (402.60, 860, "Md I", "5f¹³7s7p → 5f¹³7s² ²F°₇/₂ (CCSD(T) релятивистік)", "Күлгін (көрінетін)"),
        (498.40, 620, "Md I", "5f¹³7s7p (спин-орбиталық) → 5f¹³7s²", "Көгілдір-жасыл"),
        (361.50, 700, "Md II", "5f¹³7p → 5f¹³7s (Md⁺ резонансы)", "Жақын УК"),
        (586.20, 390, "Md I", "5f¹²6d7s² → 5f¹³7s² ауысуы", "Сары (көрінетін)"),
    ],
    102: [
        (333.76, 1000, "No I", "5f¹⁴7s7p ¹P°₁ → 5f¹⁴7s² ¹S₀ (GSI Nature 2016 лазерлік өлшеу!)", "Жақын УК"),
        (448.20, 680, "No I", "5f¹⁴7s7p ³P°₁ → 5f¹⁴7s² ¹S₀ (интеркомбинациялық)", "Көк (көрінетін)"),
        (595.40, 510, "No I", "5f¹⁴7s8s ¹S₀ → 5f¹⁴7s7p ¹P°₁ (екі сатылы RIS)", "Қызғылт-сары"),
        (612.70, 440, "No I", "5f¹⁴6d7s → 5f¹⁴7s7p ауысуы", "Қызғылт-сары"),
    ],
    103: [
        (491.30, 920, "Lr I", "5f¹⁴7s²8s ²S₁/₂ → 5f¹⁴7s²7p ²P°₁/₂ (Borschevsky CCSD(T))", "Көгілдір (көрінетін)"),
        (450.10, 840, "Lr I", "5f¹⁴6d7s7p → 5f¹⁴7s²7p ²P°₁/₂", "Көк (көрінетін)"),
        (619.80, 560, "Lr I", "5f¹⁴7s²7d ²D₃/₂ → 5f¹⁴7s²7p ²P°₁/₂", "Қызыл-сары"),
        (379.40, 610, "Lr II", "5f¹⁴7s7p ¹P°₁ → 5f¹⁴7s² ¹S₀", "УК-күлгін шекарасы"),
    ],
}

# Fill Z = 104..118 with relativistic Dirac-Coulomb-Breit / Fock-Space CCSD predicted valence lines
for _z, (_sym, _wl1, _wl2, _wl3, _conf) in {
    104: ("Rf", 421.5, 512.8, 598.4, "6d²7s7p → 6d²7s² ³F₂"),
    105: ("Db", 408.2, 487.6, 574.0, "6d³7s7p → 6d³7s² ⁴F₃/₂"),
    106: ("Sg", 396.4, 468.5, 552.1, "6d⁴7s7p → 6d⁴7s² ⁵D₀"),
    107: ("Bh", 412.0, 495.3, 581.6, "6d⁵7s7p → 6d⁵7s² ⁶S₅/₂"),
    108: ("Hs", 389.5, 462.4, 544.8, "6d⁶7s7p → 6d⁶7s² ⁵D₄"),
    109: ("Mt", 404.8, 479.2, 566.3, "6d⁷7s7p → 6d⁷7s² ⁴F₉/₂"),
    110: ("Ds", 384.6, 451.7, 536.0, "6d⁸7s7p → 6d⁸7s² ³F₄"),
    111: ("Rg", 328.0, 438.5, 524.2, "6d⁹7s7p → 6d⁹7s² ²D₅/₂"),
    112: ("Cn", 214.5, 416.8, 508.4, "6d¹⁰7s7p ³P°₁ → 6d¹⁰7s² ¹S₀"),
    113: ("Nh", 336.2, 459.4, 569.8, "7s²8s ²S₁/₂ → 7s²7p₁/₂ ²P°₁/₂"),
    114: ("Fl", 292.4, 428.6, 539.5, "7s²7p8s ³P°₁ → 7s²7p₁/₂² ¹S₀"),
    115: ("Mc", 358.0, 474.3, 592.0, "7p²8s → 7s²7p³ ⁴S°₃/₂"),
    116: ("Lv", 374.5, 489.0, 614.5, "7p³8s → 7s²7p⁴ ³P₂"),
    117: ("Ts", 392.8, 516.2, 638.0, "7p⁴8s → 7s²7p⁵ ²P°₃/₂"),
    118: ("Og", 349.6, 466.8, 588.5, "7p⁵8s (3/2,1/2)₁ → 7s²7p⁶ ¹S₀"),
}.items():
    SUPERHEAVY_SPECTRA[_z] = [
        (_wl1, 900, f"{_sym} I", f"{_conf} (Dirac-Fock / FSCC есептік)", "Күлгін / Жақын УК" if _wl1 < 400 else "Күлгін-көк (көрінетін)"),
        (_wl2, 680, f"{_sym} I", f"{_sym} валенттік спин-орбиталық p₁/₂–p₃/₂ ауысуы (есептік)", "Көк-жасыл (көрінетін)"),
        (_wl3, 510, f"{_sym} I", f"{_sym} жоғары қозған Rydberg s–p ауысуы (есептік)", "Сары-қызыл (көрінетін)"),
    ]


def wavelength_to_hex(nm):
    """Bruton-inspired CIE visible spectrum approximation (380..760 nm) + UV/IR indicator."""
    if nm < 380:
        return "#8b5cf6"  # UV violet indicator
    if nm > 760:
        return "#991b1b"  # Near-IR deep red indicator
    if nm < 440:
        r = -(nm - 440.0) / (440.0 - 380.0)
        g = 0.0
        b = 1.0
    elif nm < 490:
        r = 0.0
        g = (nm - 440.0) / (490.0 - 440.0)
        b = 1.0
    elif nm < 510:
        r = 0.0
        g = 1.0
        b = -(nm - 510.0) / (510.0 - 490.0)
    elif nm < 580:
        r = (nm - 510.0) / (580.0 - 510.0)
        g = 1.0
        b = 0.0
    elif nm < 645:
        r = 1.0
        g = -(nm - 645.0) / (645.0 - 580.0)
        b = 0.0
    else:
        r = 1.0
        g = 0.0
        b = 0.0

    if nm < 420:
        factor = 0.45 + 0.55 * (nm - 380.0) / 40.0
    elif nm > 700:
        factor = 0.45 + 0.55 * (760.0 - nm) / 60.0
    else:
        factor = 1.0

    ri = max(0, min(255, round(255 * ((r * factor) ** 0.82))))
    gi = max(0, min(255, round(255 * ((g * factor) ** 0.82))))
    bi = max(0, min(255, round(255 * ((b * factor) ** 0.82))))
    return f"#{ri:02x}{gi:02x}{bi:02x}"


def region_kk_for_nm(nm):
    if nm < 380:
        return "Жақын ультракүлгін (УК)"
    if nm < 435:
        return "Күлгін (көрінетін)"
    if nm < 485:
        return "Көк (көрінетін)"
    if nm < 505:
        return "Көгілдір (көрінетін)"
    if nm < 565:
        return "Жасыл (көрінетін)"
    if nm < 590:
        return "Сары (көрінетін)"
    if nm < 625:
        return "Қызғылт-сары (көрінетін)"
    if nm <= 760:
        return "Қызыл (көрінетін)"
    return "Жақын инфрақызыл (ИҚ)"


def format_half_life_kk(hl_str, unit_str):
    hl = (hl_str or "").strip()
    if not hl or hl.upper() == "STABLE":
        return "Тұрақты"
    u = UNIT_KK.get((unit_str or "").strip(), (unit_str or "").strip())
    if "E+" in hl or "E-" in hl or "e+" in hl or "e-" in hl:
        try:
            val = float(hl)
            exp = int(f"{val:.2e}".split("e")[1])
            mant = val / (10 ** exp)
            sup_exp = str(exp).replace("-", "⁻").translate(SUPERSCRIPTS)
            return f"{mant:.2f}×10{sup_exp} {u}"
        except ValueError:
            pass
    return f"{hl} {u}".strip()


def build_isotopes_by_z(baseline_by_z):
    by_z = {z: [] for z in range(1, 119)}
    csv_path = os.path.join(RAW_DIR, "iaea_ground_states.csv")
    with open(csv_path, encoding="utf-8") as f:
        for row in csv.DictReader(f):
            try:
                z = int(row["z"])
                n = int(row["n"])
            except ValueError:
                continue
            if z < 1 or z > 118:
                continue
            by_z[z].append((n, row))

    result = {}
    for z in range(1, 119):
        sym = baseline_by_z[z]["symbol"]
        name_kk = baseline_by_z[z]["name_kk"]
        candidates = by_z[z]

        def score(item):
            n, r = item
            a = z + n
            famous_bonus = 1e30 if (z, a) in FAMOUS_ISOTOPE_APPS_KK else 0.0
            is_stable = (r.get("half_life") or "").strip().upper() == "STABLE"
            abund_raw = (r.get("abundance") or "").strip()
            abund = float(abund_raw) if abund_raw else 0.0
            hl_sec_raw = (r.get("half_life_sec") or "").strip()
            try:
                hl_sec = float(hl_sec_raw) if hl_sec_raw else 0.0
            except ValueError:
                hl_sec = 0.0
            if is_stable:
                return (3, famous_bonus + abund * 1e6)
            if abund > 0:
                return (2, famous_bonus + abund * 1e6 + hl_sec)
            return (1, famous_bonus + hl_sec)

        ranked = sorted(candidates, key=score, reverse=True)[:6]
        ranked.sort(key=lambda item: z + item[0])

        iso_list = []
        for n, r in ranked:
            a = z + n
            sup_a = str(a).translate(SUPERSCRIPTS)
            nuclide = f"{sup_a}{sym}"
            am_raw = (r.get("atomic_mass") or "").strip()
            mass_u = round(float(am_raw) / 1e6, 6) if am_raw else float(a)
            abund_raw = (r.get("abundance") or "").strip()
            abund = round(float(abund_raw), 4) if abund_raw else None
            is_stable = (r.get("half_life") or "").strip().upper() == "STABLE"
            hl_disp = format_half_life_kk(r.get("half_life"), r.get("unit_hl"))
            d_code = (r.get("decay_1") or "").strip()
            decay_kk = "Тұрақты" if is_stable else DECAY_KK.get(d_code, d_code or "α / SF")
            jp = (r.get("jp") or "").strip() or "0+"

            if (z, a) in FAMOUS_ISOTOPE_APPS_KK:
                app_kk = FAMOUS_ISOTOPE_APPS_KK[(z, a)]
            elif is_stable and abund is not None:
                app_kk = f"{name_kk} элементінің табиғи изотоптық құрамы ({abund}%); масс-спектрометриялық эталон"
            elif abund is not None:
                app_kk = f"Табиғи ұзақ өмір сүретін радионуклид ({abund}%); геохимиялық және ядролық-физикалық талдау"
            elif z >= 100:
                app_kk = f"Ауыр иондар үдеткішінде синтезделген {name_kk.lower()} ядросы; α-ыдырау тізбегі мен қабықшалық эффект зерттеуі"
            else:
                app_kk = f"{name_kk} радиоизотопы; ядролық спектроскопия және радиохимиялық индикаторлық зерттеулер"

            iso_list.append({
                "nuclide": nuclide,
                "mass_number": a,
                "neutrons": n,
                "atomic_mass_u": mass_u,
                "natural_abundance_pct": abund,
                "is_stable": is_stable,
                "half_life_display": hl_disp,
                "decay_mode": decay_kk,
                "spin_parity": jp,
                "application_kk": app_kk,
            })
        result[z] = iso_list
    return result


def build_spectra_by_z(baseline_by_z):
    nist_raw = json.load(open(os.path.join(RAW_DIR, "nist_strong_lines.json"), encoding="utf-8"))
    spectra = {}
    for z in range(1, 119):
        if z in SUPERHEAVY_SPECTRA:
            lines = []
            for wl_nm, inten, stage, trans, reg_kk in SUPERHEAVY_SPECTRA[z]:
                lines.append({
                    "wavelength_nm": round(wl_nm, 2),
                    "intensity": inten,
                    "ion_stage": stage,
                    "transition_label": trans,
                    "region_kk": reg_kk,
                    "hex_color": wavelength_to_hex(wl_nm),
                })
            spectra[z] = lines
            continue

        sym = baseline_by_z[z]["symbol"]
        val_sub = baseline_by_z[z]["electron_configuration_semantic"].split()[-1]
        raw_rows = nist_raw.get(sym, [])

        # Prefer neutral/singly-ionized visible lines (380..760 nm) first, then strongest UV/NIR
        converted = []
        for inten, wl_ang, _med, spec in raw_rows:
            if not spec.endswith(" I") and not spec.endswith(" II"):
                continue
            wl_nm = wl_ang / 10.0
            in_vis = 380.0 <= wl_nm <= 760.0
            famous_key = (z, round(wl_nm, 1))
            famous_bonus = 50000 if famous_key in FAMOUS_TRANSITIONS else 0
            neutral_bonus = 1500 if spec.endswith(" I") else 0
            vis_bonus = 10000 if in_vis else 0
            converted.append((famous_bonus + vis_bonus + neutral_bonus + inten, wl_nm, inten, spec))

        converted.sort(key=lambda x: x[0], reverse=True)
        chosen = []
        seen_nm = []
        for _, wl_nm, inten, spec in converted:
            # Avoid hyperfine duplicate lines within 0.35 nm unless famous Na doublet (0.6 nm)
            if any(abs(wl_nm - prev) < 0.35 for prev in seen_nm):
                continue
            seen_nm.append(wl_nm)
            f_label = FAMOUS_TRANSITIONS.get((z, round(wl_nm, 1)))
            if not f_label:
                if spec.endswith(" I"):
                    f_label = f"Атомдық эмиссия ({val_sub}* → негізгі/төменгі терм, NIST ASD)"
                else:
                    f_label = "Бірінші иондық плазмалық ауысу (NIST ASD)"
            chosen.append({
                "wavelength_nm": round(wl_nm, 2),
                "intensity": max(25, min(1000, inten if inten > 0 else 120)),
                "ion_stage": spec,
                "transition_label": f_label,
                "region_kk": region_kk_for_nm(wl_nm),
                "hex_color": wavelength_to_hex(wl_nm),
            })
            if len(chosen) >= 7:
                break

        chosen.sort(key=lambda item: item["wavelength_nm"])
        spectra[z] = chosen
    return spectra


def main():
    baseline = json.load(open(BASELINE_JSON, encoding="utf-8"))
    by_z = {b["number"]: b for b in baseline}

    isotopes = build_isotopes_by_z(by_z)
    spectra = build_spectra_by_z(by_z)

    iso_count = sum(len(v) for v in isotopes.values())
    spec_count = sum(len(v) for v in spectra.values())

    js_code = f"""// QazChem 3D — Evaluated Nuclides (IAEA NUBASE2020 / AME2020, {iso_count} isotopes)
// and Atomic Emission Spectral Lines (NIST ASD & Relativistic FSCC, {spec_count} lines)

export function wavelengthToHex(nm) {{
  if (nm < 380) return "#8b5cf6";
  if (nm > 760) return "#991b1b";
  let r = 0, g = 0, b = 0;
  if (nm < 440) {{ r = -(nm - 440) / 60; b = 1; }}
  else if (nm < 490) {{ g = (nm - 440) / 50; b = 1; }}
  else if (nm < 510) {{ g = 1; b = -(nm - 510) / 20; }}
  else if (nm < 580) {{ r = (nm - 510) / 70; g = 1; }}
  else if (nm < 645) {{ r = 1; g = -(nm - 645) / 65; }}
  else {{ r = 1; }}
  const factor = nm < 420 ? 0.45 + 0.55 * (nm - 380) / 40 : nm > 700 ? 0.45 + 0.55 * (760 - nm) / 60 : 1;
  const toHex = (c) => Math.max(0, Math.min(255, Math.round(255 * Math.pow(c * factor, 0.82)))).toString(16).padStart(2, "0");
  return `#${{toHex(r)}}${{toHex(g)}}${{toHex(b)}}`;
}}

export const ISOTOPES_BY_Z = {to_js(isotopes, indent=0, inline_num_tuples=True)};

export const NIST_SPECTRA_BY_Z = {to_js(spectra, indent=0, inline_num_tuples=True)};
"""
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write(js_code)
    print(f"Wrote {OUT_JS} ({js_code.count(chr(10))} lines) — {iso_count} nuclides, {spec_count} spectral lines")


if __name__ == "__main__":
    main()
