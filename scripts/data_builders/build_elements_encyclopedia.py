"""
Build the complete 118-element scientific encyclopedia for QazChem 3D:
  * src/data/elements/sBlockElements.js
  * src/data/elements/pBlockElements.js
  * src/data/elements/dBlockElements.js
  * src/data/elements/fBlockLanthanides.js
  * src/data/elements/fBlockActinides.js
  * src/data/elementsEncyclopedia118.js (barrel + LITERATURE_SOURCES + indices)

All constants are grounded in IUPAC 2021 Standard Atomic Weights, NIST ASD,
CODATA 2022, CRC Handbook of Chemistry and Physics (104th Ed.), Greenwood & Earnshaw,
Cordero (2008), Pyykkö (2009), Alvarez (2013), Wyckoff, and Rudnick & Gao (2014).
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from helpers import to_js, write_es_module
import data_physical_constants as phys
from data_etymology_and_synthesis_1_60 import CHEM_DATA_1_60
from data_etymology_and_synthesis_61_118 import CHEM_DATA_61_118

ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
BASELINE_JSON = os.path.join(ROOT, "scripts", "data_builders", "raw", "elements118.json")
ELEMENTS_DIR = os.path.join(ROOT, "src", "data", "elements")
BARREL_PATH = os.path.join(ROOT, "src", "data", "elementsEncyclopedia118.js")

CHEM_ALL = {}
CHEM_ALL.update(CHEM_DATA_1_60)
CHEM_ALL.update(CHEM_DATA_61_118)

CATEGORY_KK = {
    "alkali metal": "Сілтілік металл",
    "alkaline earth metal": "Сілтілік-жер металы",
    "transition metal": "Ауыспалы металл (d-элемент)",
    "post-transition metal": "Пост-ауыспалы р-металл",
    "metalloid": "Жартылай металл (металлоид)",
    "polyatomic nonmetal": "Көпатомды бейметалл",
    "diatomic nonmetal": "Екіатомды бейметалл",
    "noble gas": "Асыл (бекзат) газ",
    "lanthanide": "Лантаноид (4f-элемент)",
    "actinide": "Актиноид (5f-элемент)",
}

PHASE_KK = {
    "Solid": "Қатты (298 K)",
    "Liquid": "Сұйық (298 K)",
    "Gas": "Газ (298 K)",
}

SUBSHELL_L = {"s": 0, "p": 1, "d": 2, "f": 3}
SUBSHELL_CAP = {"s": 2, "p": 6, "d": 10, "f": 14}
SUBSHELL_RE = re.compile(r"(\d)([spdf])(\d+)")

LITERATURE_SOURCES = [
    {
        "id": "IUPAC2021",
        "title": "Standard Atomic Weights of the Elements 2021 (IUPAC Technical Report)",
        "authors": "T. Prohaska, J. Irrgeher, J. Benefield, J.K. Böhlke, L.A. Chesson et al.",
        "journal_or_publisher": "Pure and Applied Chemistry, 94(5), 573–600",
        "year": 2022,
        "note_kk": "Барлық 118 элементтің ресми стандартты атомдық массалары мен изотоптық интервалдары.",
    },
    {
        "id": "CRC104",
        "title": "CRC Handbook of Chemistry and Physics, 104th Edition",
        "authors": "J.R. Rumble (Ed.)",
        "journal_or_publisher": "CRC Press / Taylor & Francis, Boca Raton",
        "year": 2023,
        "note_kk": "Балқу/қайнау нүктелері, тығыздық, ΔH_балқ, ΔH_бул, S°(298 K), жылуөткізгіштік және ерігіштік константалары.",
    },
    {
        "id": "NIST_ASD",
        "title": "NIST Atomic Spectra Database (ver. 5.11) & Handbook of Basic Atomic Spectroscopic Data",
        "authors": "A. Kramida, Yu. Ralchenko, J. Reader; J.E. Sansonetti, W.C. Martin",
        "journal_or_publisher": "National Institute of Standards and Technology, Gaithersburg",
        "year": 2023,
        "note_kk": "Тізбектелген иондану энергиялары, негізгі электрондық термдер және эмиссиялық спектрлік сызықтар.",
    },
    {
        "id": "CODATA2022",
        "title": "CODATA Internationally Recommended 2022 Values of the Fundamental Physical Constants",
        "authors": "E. Tiesinga, P.J. Mohr, D.B. Newell, B.N. Taylor",
        "journal_or_publisher": "Reviews of Modern Physics / NIST Reference on Constants",
        "year": 2024,
        "note_kk": "Фарадей, Авогадро, Планк, универсал газ тұрақтысы (R) және атомдық масса бірлігі.",
    },
    {
        "id": "IAEA_NUBASE2020",
        "title": "The NUBASE2020 Evaluation of Nuclear Physics Properties & AME2020 Atomic Mass Evaluation",
        "authors": "F.G. Kondev, M. Wang, W.J. Huang, S. Naimi, G. Audi",
        "journal_or_publisher": "Chinese Physics C, 45(3), 030001–030003 & IAEA LiveChart",
        "year": 2021,
        "note_kk": "Изотоптардың дәл нуклидтік массалары, спин-жұптылығы, жартылай ыдырау периодтары және ыдырау модтары.",
    },
    {
        "id": "GREENWOOD2E",
        "title": "Chemistry of the Elements, 2nd Edition",
        "authors": "N.N. Greenwood, A. Earnshaw",
        "journal_or_publisher": "Butterworth-Heinemann, Oxford",
        "year": 1997,
        "note_kk": "Элементтердің тотығу дәрежелері, өнеркәсіптік/зертханалық синтезі және қосылыстар химиясы.",
    },
    {
        "id": "CORDERO2008",
        "title": "Covalent Radii Revisited",
        "authors": "B. Cordero, V. Gómez, A.E. Platero-Prats, M. Revés, J. Echeverría, E. Cremades, F. Barragán, S. Alvarez",
        "journal_or_publisher": "Dalton Transactions, (21), 2832–2838",
        "year": 2008,
        "note_kk": "Рентгендік құрылымдық деректер қорынан (CSD) анықталған эксперименттік коваленттік радиустар (пм).",
    },
    {
        "id": "PYYKKO2009",
        "title": "Molecular Single-Bond Covalent Radii for Elements 1–118",
        "authors": "P. Pyykkö, M. Atsumi",
        "journal_or_publisher": "Chemistry – A European Journal, 15(1), 186–197",
        "year": 2009,
        "note_kk": "Барлық 118 элементтің (соның ішінде трансактиноидтардың) релятивистік коваленттік радиустары.",
    },
    {
        "id": "ALVAREZ2013",
        "title": "A Cartography of the van der Waals Territories",
        "authors": "S. Alvarez (және A. Bondi, J. Phys. Chem. 68, 441, 1964)",
        "journal_or_publisher": "Dalton Transactions, 42(24), 8617–8636",
        "year": 2013,
        "note_kk": "Кристаллографиялық молекулааралық түйісулерден есептелген Ван-дер-Ваальс радиустары.",
    },
    {
        "id": "SHANNON1976",
        "title": "Revised Effective Ionic Radii and Systematic Studies of Interatomic Distances in Halides and Chalcogenides",
        "authors": "R.D. Shannon",
        "journal_or_publisher": "Acta Crystallographica Section A, 32(5), 751–767",
        "year": 1976,
        "note_kk": "Координациялық сан мен тотығу дәрежесіне тәуелді кристалдық иондық радиустар.",
    },
    {
        "id": "ALLRED1958",
        "title": "A Scale of Electronegativity Based on Electrostatic Force",
        "authors": "A.L. Allred, E.G. Rochow",
        "journal_or_publisher": "Journal of Inorganic and Nuclear Chemistry, 5(4), 264–268",
        "year": 1958,
        "note_kk": "Тиімді ядролық заряд (Z_eff) пен коваленттік радиусқа негізделген Оллред–Рохов электртерістілігі.",
    },
    {
        "id": "ALLEN1989",
        "title": "Electronegativity Is the Average One-Electron Energy of the Valence-Shell Electrons in Ground-State Free Atoms",
        "authors": "L.C. Allen; J.B. Mann, T.L. Meek, L.C. Allen (2000)",
        "journal_or_publisher": "Journal of the American Chemical Society, 111(25), 9003–9014",
        "year": 1989,
        "note_kk": "Спектроскопиялық конфигурациялық энергияға негізделген Аллен электртерістілік шкаласы (асыл газдарды қоса).",
    },
    {
        "id": "PAULING1960",
        "title": "The Nature of the Chemical Bond, 3rd Edition",
        "authors": "L. Pauling",
        "journal_or_publisher": "Cornell University Press, Ithaca",
        "year": 1960,
        "note_kk": "Химиялық байланыс диссоциация энергияларынан шығарылған классикалық Полинг электртерістілігі.",
    },
    {
        "id": "WYCKOFF_CRYST",
        "title": "Crystal Structures, Vol. 1, 2nd Edition & International Tables for Crystallography",
        "authors": "R.W.G. Wyckoff; Th. Hahn (Ed.)",
        "journal_or_publisher": "Interscience Publishers / IUCr Springer",
        "year": 2005,
        "note_kk": "Кристалдық сингониялар, Герман–Моген кеңістіктік топтары және элементар ұяшық параметрлері (a, b, c).",
    },
    {
        "id": "RUDNICK_GAO2014",
        "title": "Composition of the Continental Crust (Treatise on Geochemistry, 2nd Ed., Vol. 4)",
        "authors": "R.L. Rudnick, S. Gao",
        "journal_or_publisher": "Elsevier, Oxford, pp. 1–51",
        "year": 2014,
        "note_kk": "Жер қыртысындағы элементтердің кларк мөлшері (мг/кг = ppm) және геохимиялық таралуы.",
    },
    {
        "id": "LODDERS2021",
        "title": "Relative Atomic Solar System Abundances, Mass Fractions, and Atomic Masses of the Elements and Their Isotopes",
        "authors": "K. Lodders",
        "journal_or_publisher": "Space Science Reviews, 217(3), 44",
        "year": 2021,
        "note_kk": "Күн жүйесі мен Әлемдегі космохимиялық элементтік таралу деректері.",
    },
    {
        "id": "EMSLEY2011",
        "title": "Nature's Building Blocks: An A–Z Guide to the Elements, New Edition",
        "authors": "J. Emsley",
        "journal_or_publisher": "Oxford University Press, Oxford",
        "year": 2011,
        "note_kk": "Адам ағзасындағы биоэлементтік мөлшер (ppm), биологиялық рөл және мұхит суындағы концентрациялар.",
    },
    {
        "id": "GOLDSCHMIDT1937",
        "title": "The Principles of Distribution of Chemical Elements in Minerals and Rocks",
        "authors": "V.M. Goldschmidt",
        "journal_or_publisher": "Journal of the Chemical Society, 655–673",
        "year": 1937,
        "note_kk": "Элементтердің литофильді, халькофильді, сидерофильді және атмофильді геохимиялық жіктелуі.",
    },
    {
        "id": "OGANESSIAN2015",
        "title": "Super-Heavy Element Research",
        "authors": "Yu.Ts. Oganessian, V.K. Utyonkov",
        "journal_or_publisher": "Reports on Progress in Physics, 78(3), 036301",
        "year": 2015,
        "note_kk": "Z = 112..118 аса ауыр элементтердің ⁴⁸Ca ыстық бірігу синтезі және «Тұрақтылық аралы» ядролық физикасы.",
    },
    {
        "id": "TURLER_PERSHINA2013",
        "title": "Advances in the Production and Chemistry of the Heaviest Elements",
        "authors": "A. Türler, V. Pershina",
        "journal_or_publisher": "Chemical Reviews, 113(2), 1237–1312",
        "year": 2013,
        "note_kk": "Трансактиноидтардың (Rf..Cn, Fl) бір атомдық газдық хроматографиясы және релятивистік Дирак–Фок химиясы.",
    },
    {
        "id": "JERABEK2018",
        "title": "Electron and Nucleon Localization Functions of Oganesson: Approaching the Thomas-Fermi Limit",
        "authors": "P. Jerabek, B. Schuetrumpf, P. Schwerdtfeger, W. Nazarewicz",
        "journal_or_publisher": "Physical Review Letters, 120(5), 053001",
        "year": 2018,
        "note_kk": "Оганесонның (Z=118) релятивистік спин-орбиталық құрылымы, қатты фазасы және поляризациялануы.",
    },
    {
        "id": "SATO_LR2015",
        "title": "Measurement of the First Ionization Potential of Lawrencium, Element 103",
        "authors": "T.K. Sato, M. Asai, A. Borschevsky et al.",
        "journal_or_publisher": "Nature, 520, 209–211",
        "year": 2015,
        "note_kk": "Лоуренсийдің беттік иондану потенциалын (4.96 эВ) тікелей өлшеу және 7p₁/₂ конфигурациясын дәлелдеу.",
    },
    {
        "id": "BLOCK_NO2016",
        "title": "Laser Spectroscopy of the Heaviest Elements: Ionization Potential of Nobelium (Z=102)",
        "authors": "M. Laatiaoui, W. Lauth, H. Backe, M. Block et al.",
        "journal_or_publisher": "Nature, 538, 495–498",
        "year": 2016,
        "note_kk": "Z > 100 элементінде (²⁵²⁻²⁵⁴No) алғашқы оптикалық атомдық ауысуды және IE₁ мәнін дәл өлшеу.",
    },
    {
        "id": "EVEN_SG2014",
        "title": "Synthesis and Detection of a Seaborgium Carbonyl Complex",
        "authors": "J. Even, A. Yakushev, Ch.E. Düllmann et al.",
        "journal_or_publisher": "Science, 345(6203), 1491–1493",
        "year": 2014,
        "note_kk": "Сиборгий гексакарбонилі Sg(CO)₆ — трансактиноидтардың алғашқы π-акцепторлы карбонилді кешені.",
    },
    {
        "id": "COTTON_WILKINSON6E",
        "title": "Advanced Inorganic Chemistry, 6th Edition",
        "authors": "F.A. Cotton, G. Wilkinson, C.A. Murillo, M. Bochmann",
        "journal_or_publisher": "John Wiley & Sons, New York",
        "year": 1999,
        "note_kk": "Ауыспалы d-металдардың координациялық геометриясы, кристалдық өріс теориясы және кластерлік байланыстары.",
    },
    {
        "id": "ATKINS_PHYSCHEM11E",
        "title": "Atkins' Physical Chemistry, 11th Edition",
        "authors": "P. Atkins, J. de Paula, J. Keeler",
        "journal_or_publisher": "Oxford University Press",
        "year": 2018,
        "note_kk": "Химиялық термодинамика, Нернст электрохимиясы, Ван-дер-Ваальс нақты газдары және кванттық механика.",
    },
    {
        "id": "SKOOG_ANAL9E",
        "title": "Fundamentals of Analytical Chemistry, 9th Edition",
        "authors": "D.A. Skoog, D.M. West, F.J. Holler, S.R. Crouch",
        "journal_or_publisher": "Cengage Learning / Brooks Cole",
        "year": 2014,
        "note_kk": "Қышқылдық-негіздік, комплексонометриялық және редокс-титрлеу қисықтары, буферлік сыйымдылық пен Ksp.",
    },
    {
        "id": "VOGEL_QUAL5E",
        "title": "Vogel's Textbook of Macro and Semimicro Qualitative Inorganic Analysis, 5th Edition",
        "authors": "G. Svehla",
        "journal_or_publisher": "Longman, London",
        "year": 1979,
        "note_kk": "Катиондар мен аниондардың классикалық сапалық реакциялары, тұнба морфологиясы және жалындық түстері.",
    },
    {
        "id": "GHS_UN_REV10",
        "title": "Globally Harmonized System of Classification and Labelling of Chemicals (GHS), Rev. 10",
        "authors": "United Nations Economic Commission for Europe (UNECE)",
        "journal_or_publisher": "United Nations, New York and Geneva",
        "year": 2023,
        "note_kk": "Химиялық заттардың қауіпсіздік пиктограммалары (GHS01–GHS09), H-коды және зертханалық сақтау талаптары.",
    },
    {
        "id": "IUPAC_RED2005",
        "title": "Nomenclature of Inorganic Chemistry — IUPAC Recommendations 2005 (Red Book)",
        "authors": "N.G. Connelly, T. Damhus, R.M. Hartshorn, A.T. Hutton",
        "journal_or_publisher": "RSC Publishing, Cambridge",
        "year": 2005,
        "note_kk": "Бейорганикалық қосылыстардың, координациялық кешендердің және аллотроптардың жүйелі номенклатурасы.",
    },
    {
        "id": "IUPAC_2016_NAMES",
        "title": "Names and Symbols of the Elements with Atomic Numbers 113, 115, 117 and 118",
        "authors": "L. Öhrström, J. Reedijk",
        "journal_or_publisher": "Pure and Applied Chemistry, 88(12), 1225–1229",
        "year": 2016,
        "note_kk": "Нихоний (Nh), Московий (Mc), Теннессин (Ts) және Оганесон (Og) ресми атауларының бекітілуі.",
    },
    {
        "id": "KITTEL_SOLID8E",
        "title": "Introduction to Solid State Physics, 8th Edition",
        "authors": "C. Kittel",
        "journal_or_publisher": "John Wiley & Sons",
        "year": 2005,
        "note_kk": "Металдар мен жартылай өткізгіштердің зоналық құрылымы, Юнг/ығысу модульдері, Дебай температурасы мен магнетизмі.",
    },
    {
        "id": "NIST_CCCBDB",
        "title": "NIST Computational Chemistry Comparison and Benchmark Database (CCCBDB, Release 22)",
        "authors": "R.D. Johnson III (Ed.)",
        "journal_or_publisher": "National Institute of Standards and Technology",
        "year": 2022,
        "note_kk": "Көпатомды молекулалардың эксперименттік 3D геометриясы (Å, °), дипольдік моменттері (Дебай) және ИҚ жиіліктері (см⁻¹).",
    },
    {
        "id": "KAZ_MINERALS_ATLAS",
        "title": "Геология и минеральные ресурсы Казахстана / Қазақстанның кен байлықтары мен металлургиясы",
        "authors": "Қ.И. Сәтбаев атындағы Геологиялық ғылымдар институты деректері",
        "journal_or_publisher": "Алматы: Ғылым / Ұлттық тау-кен энциклопедиясы",
        "year": 2020,
        "note_kk": "Қазақстандағы уран (Шу-Сарысу), хром (Кемпірсай), мыс-рений (Жезқазған), темір (Соколов-Сарыбай) және бериллий-тантал (Өскемен) қорлары.",
    },
    {
        "id": "KZ_CURRICULUM_CHEM",
        "title": "Жалпы орта білім беру деңгейінің 7–11 сыныптарына арналған «Химия» оқу бағдарламасы",
        "authors": "ҚР Оқу-ағарту министрлігі, Ы. Алтынсарин атындағы Ұлттық білім академиясы",
        "journal_or_publisher": "Астана: Мемлекеттік жалпыға міндетті білім беру стандарты",
        "year": 2023,
        "note_kk": "Зертханалық-практикалық жұмыстар тізімі, оқу мақсаттары және ҰБТ спецификациясы.",
    },
]


def parse_quantum_structure(econf_full, econf_semantic):
    """Derive subshells, Hund unpaired count, and differentiating electron (n, l, ml, ms)."""
    matches = SUBSHELL_RE.findall(econf_full)
    subshells = []
    unpaired_total = 0
    for n_str, orb, cnt_str in matches:
        n = int(n_str)
        l = SUBSHELL_L[orb]
        cap = SUBSHELL_CAP[orb]
        elec = int(cnt_str)
        boxes = cap // 2
        if elec <= boxes:
            unp = elec
        else:
            unp = max(0, cap - elec)
        unpaired_total += unp
        subshells.append({
            "label": f"{n}{orb}",
            "n": n,
            "l": l,
            "capacity": cap,
            "electrons": elec,
        })

    # Valence subshells from semantic configuration (after [NobleGas] core)
    sem_matches = SUBSHELL_RE.findall(econf_semantic or econf_full)
    if sem_matches:
        vn_s, vorb, vcnt_s = sem_matches[-1]
    else:
        vn_s, vorb, vcnt_s = matches[-1]
    vn = int(vn_s)
    vl = SUBSHELL_L[vorb]
    vcnt = int(vcnt_s)
    n_orb = 2 * vl + 1  # ml runs -vl .. +vl
    ml_values = list(range(-vl, vl + 1))
    if vcnt <= n_orb:
        ml = ml_values[vcnt - 1]
        ms = "+1/2"
    else:
        idx = (vcnt - 1) % n_orb
        ml = ml_values[idx]
        ms = "-1/2"

    # Keep valence + outermost subshells for compact, clear Hund diagram (last up to 5 subshells)
    display_subshells = subshells[-5:] if len(subshells) > 5 else subshells
    valence_str = " ".join(f"{n}{o}{c}" for n, o, c in (sem_matches or matches[-2:]))
    return {
        "subshells": display_subshells,
        "all_subshells_count": len(subshells),
        "valence_subshell": valence_str,
        "unpaired_electrons": unpaired_total,
        "quantum_numbers": {
            "n": vn,
            "l": vl,
            "ml": ml,
            "ms": ms,
        },
    }


def build_monograph_kk(b, cat_kk, phase_kk, disc_year, ox_tuple, radii, thermo, emag, cryst, geochem, chem_entry):
    z = b["number"]
    sym = b["symbol"]
    name_kk = b["name_kk"]
    name_en = b["name_en"]
    mass = b["atomic_mass"]
    grp = b.get("group")
    per = b["period"]
    blk = b["block"]
    disc_by = b.get("discovered_by") or "Халықаралық ғылыми зертхана"
    etym_kk, ind_eq, lab_eq, key_cpds, ghs = chem_entry

    grp_txt = f"{grp}-топтың" if grp else "ішкі ауыспалы f-блок ұяласының"
    overview = (
        f"{name_kk} ({sym}, Z = {z}) — Менделеевтің периодтық жүйесіндегі {per}-период, "
        f"{grp_txt} ({blk}-блок) өкілі, санаты — {cat_kk.lower()}. "
        f"IUPAC бекіткен салыстырмалы атомдық массасы {mass} м.а.б., ал алғаш ашылу/синтезделу тарихы {disc_year} жылмен ({disc_by}) байланысты. "
        f"{etym_kk} "
        f"Табиғаттағы геохимиялық мінезі бойынша «{geochem[4]}» класына жатады (Жер қыртысындағы мөлшері: {geochem[0]} г/т)."
    )

    melt_txt = f"балқу температурасы {b['melt']} K ({round(b['melt'] - 273.15, 2)} °C)" if b.get("melt") else "балқу температурасы қалыпты қысымда шектелген/есептік"
    boil_txt = f"қайнау температурасы {b['boil']} K ({round(b['boil'] - 273.15, 2)} °C)" if b.get("boil") else "қайнау нүктесі қысқа жартылай ыдырау уақытымен шектелген"
    dens_txt = f"{b['density']} г/см³" if b.get("density") else "эксперименттік өлшенбеген (пикограмдық мөлшер)"
    physical_behavior = (
        f"Стандартты жағдайда (298.15 K, 100 кПа) агрегаттық күйі — {phase_kk.lower()}, тығыздығы {dens_txt}; "
        f"{melt_txt}, ал {boil_txt}. "
        f"Қатты фазада кристалдық торы — {cryst[1]} ({cryst[2]} кеңістіктік тобы, №{cryst[3]}, үйлестіру саны КС = {cryst[10]}), "
        f"элементар ұяшық параметрі a = {cryst[4]} пм. "
        f"Электрлік және магниттік табиғаты: {emag[1].lower()}, магниттік реттелуі — {emag[2].lower()}; "
        f"жылуөткізгіштігі {thermo[5]} Вт/(м·К), молярлық стандартты энтропиясы S°(298 K) = {thermo[4]} Дж/(моль·К)."
    )

    ox_all_str = ", ".join(f"+{x}" if x > 0 else str(x) for x in ox_tuple[1])
    ox_st_str = f"+{ox_tuple[2]}" if ox_tuple[2] > 0 else str(ox_tuple[2])
    pauling = b.get("electronegativity_pauling")
    en_txt = f"Полинг бойынша электртерістілігі χ = {pauling}" if pauling is not None else f"Аллен шкаласы бойынша электртерістілігі χ = {phys.ELECTRONEGATIVITY_SCALES[z][1]}"
    ie1 = b["ionization_energies"][0] if b.get("ionization_energies") else None
    ie_txt = f"бірінші иондану энергиясы IE₁ = {ie1} кДж/моль" if ie1 else "иондану энергиясы релятивистік Дирак-Фок әдісімен бағаланады"
    chemical_reactivity = (
        f"Атомның сыртқы электрондық құрылымы ({b.get('electron_configuration_semantic')}) оның химиялық байланыс табиғатын айқындайды: "
        f"белгілі тотығу дәрежелері [{ox_all_str}], соның ішінде ең орнықты күйі — {ox_st_str}. "
        f"Коваленттік бірлік байланыс радиусы {radii[0]} пм, Ван-дер-Ваальс радиусы {radii[1]} пм; {en_txt}, {ie_txt}. "
        f"Өнеркәсіптік және препаративтік алыну жолы: {ind_eq}."
    )

    cpd_summaries = "; ".join(f"{f} ({nm}) — {u.lower()}" for f, nm, _, u in key_cpds[:3])
    applications = (
        f"Ғылымда, жоғары технологияда және өнеркәсіпте негізгі қолданыс бағыттары: {cpd_summaries}. "
        f"Зертханалық қауіпсіздік регламенті ({ghs[0]}): {ghs[3]}"
    )

    return {
        "overview": overview,
        "physical_behavior": physical_behavior,
        "chemical_reactivity": chemical_reactivity,
        "applications": applications,
    }


def select_citations(z, block):
    cits = ["IUPAC2021", "CRC104", "NIST_ASD", "IAEA_NUBASE2020", "GREENWOOD2E", "CORDERO2008"]
    if z >= 100:
        cits.extend(["OGANESSIAN2015", "TURLER_PERSHINA2013", "PYYKKO2009"])
    if z in (113, 115, 117, 118):
        cits.append("IUPAC_2016_NAMES")
    if z == 118:
        cits.append("JERABEK2018")
    if z == 103:
        cits.append("SATO_LR2015")
    if z == 102:
        cits.append("BLOCK_NO2016")
    if z == 106:
        cits.append("EVEN_SG2014")
    if block == "d" and z < 100:
        cits.extend(["COTTON_WILKINSON6E", "WYCKOFF_CRYST"])
    if z in (4, 24, 26, 29, 30, 42, 73, 75, 79, 82, 92):
        cits.append("KAZ_MINERALS_ATLAS")
    cits.append("GHS_UN_REV10")
    return cits


def build_element_record(b):
    z = b["number"]
    cat_kk = CATEGORY_KK.get(b["category"], b["category"])
    phase_kk = PHASE_KK.get(b["phase"], b["phase"])
    disc_year = phys.DISCOVERY_YEAR[z]
    ox = phys.OXIDATION_STATES[z]
    radii = phys.RADII_PM[z]
    en_scales = phys.ELECTRONEGATIVITY_SCALES[z]
    thermo = phys.THERMODYNAMICS[z]
    emag = phys.ELECTROMAGNETIC[z]
    mech = phys.MECHANICAL.get(z, (None, None, None, None, None, None, None))
    cryst = phys.CRYSTALLOGRAPHY[z]
    geochem = phys.GEOCHEMISTRY[z]
    chem_entry = CHEM_ALL[z]
    etym_kk, ind_eq, lab_eq, key_cpds, ghs = chem_entry

    # Mulliken electronegativity in Pauling-comparable scale where IE1 & EA exist
    ie1_kj = b["ionization_energies"][0] if b.get("ionization_energies") else None
    ea_kj = b.get("electron_affinity")
    mulliken = None
    if ie1_kj is not None and ea_kj is not None:
        ie_ev = ie1_kj / 96.485
        ea_ev = ea_kj / 96.485
        mulliken = round(0.187 * (ie_ev + ea_ev) + 0.17, 2)

    quantum = parse_quantum_structure(
        b["electron_configuration"],
        b.get("electron_configuration_semantic") or b["electron_configuration"],
    )
    monograph_kk = build_monograph_kk(
        b, cat_kk, phase_kk, disc_year, ox, radii, thermo, emag, cryst, geochem, chem_entry
    )

    return {
        "number": z,
        "symbol": b["symbol"],
        "name_kk": b["name_kk"],
        "name_ru": b["name_ru"],
        "name_en": b["name_en"],
        "category": b["category"],
        "category_kk": cat_kk,
        "group": b["group"],
        "period": b["period"],
        "block": b["block"],
        "xpos": b["xpos"],
        "ypos": b["ypos"],
        "atomic_mass": b["atomic_mass"],
        "phase": b["phase"],
        "phase_kk": phase_kk,
        "density": b["density"],
        "melt": b["melt"],
        "boil": b["boil"],
        "molar_heat": b["molar_heat"],
        "shells": b["shells"],
        "electron_configuration": b["electron_configuration"],
        "electron_configuration_semantic": b["electron_configuration_semantic"],
        "electronegativity_pauling": b["electronegativity_pauling"],
        "electron_affinity": b["electron_affinity"],
        "ionization_energies": b["ionization_energies"],
        "discovered_by": b["discovered_by"],
        "discovery_year": disc_year,
        "etymology_kk": etym_kk,
        "summary_en": b["summary_en"],
        "cpk_hex": b["cpk_hex"],
        "lattice": b["lattice"],
        "specimen_color": b["specimen_color"],
        "specimen_form": b["specimen_form"],
        "flame_color": b["flame_color"],
        "flame_label_kk": b["flame_label_kk"],
        "monograph_kk": monograph_kk,
        "quantum": quantum,
        "oxidation_states": {
            "common": list(ox[0]),
            "all": list(ox[1]),
            "most_stable": ox[2],
        },
        "radii_pm": {
            "covalent": radii[0],
            "van_der_waals": radii[1],
            "empirical": radii[2],
            "calculated": radii[3],
            "metallic_or_ionic": radii[4],
        },
        "electronegativity": {
            "pauling": b["electronegativity_pauling"],
            "allred_rochow": en_scales[0],
            "allen": en_scales[1],
            "mulliken": mulliken,
        },
        "thermodynamics": {
            "fusion_enthalpy_kj_mol": thermo[0],
            "vaporization_enthalpy_kj_mol": thermo[1],
            "atomization_enthalpy_kj_mol": thermo[2],
            "specific_heat_j_gk": thermo[3],
            "molar_entropy_j_molk": thermo[4],
            "thermal_conductivity_w_mk": thermo[5],
            "linear_expansion_um_mk": thermo[6],
        },
        "electromagnetic": {
            "electrical_resistivity_ohm_m": emag[0],
            "electrical_type_kk": emag[1],
            "magnetic_ordering_kk": emag[2],
            "work_function_ev": emag[3],
            "speed_of_sound_ms": emag[4],
        },
        "mechanical": {
            "mohs_hardness": mech[0],
            "vickers_mpa": mech[1],
            "brinell_mpa": mech[2],
            "youngs_modulus_gpa": mech[3],
            "shear_modulus_gpa": mech[4],
            "bulk_modulus_gpa": mech[5],
            "poissons_ratio": mech[6],
        },
        "crystallography": {
            "crystal_system": cryst[0],
            "crystal_system_kk": cryst[1],
            "space_group": cryst[2],
            "space_group_number": cryst[3],
            "lattice_constants_pm": {
                "a": cryst[4],
                "b": cryst[5],
                "c": cryst[6],
                "alpha": cryst[7],
                "beta": cryst[8],
                "gamma": cryst[9],
            },
            "coordination_number": cryst[10],
            "atoms_per_unit_cell": cryst[11],
        },
        "geochemistry": {
            "crust_ppm": geochem[0],
            "ocean_mg_l": geochem[1],
            "universe_ppm": geochem[2],
            "human_body_ppm": geochem[3],
            "goldschmidt_class_kk": geochem[4],
            "primary_minerals": [
                {"name_en": m[0], "formula": m[1], "name_kk": m[2]}
                for m in geochem[5]
            ],
        },
        "synthesis_and_compounds": {
            "industrial_equation": ind_eq,
            "lab_equation": lab_eq,
            "key_compounds": [
                {
                    "formula": c[0],
                    "name_kk": c[1],
                    "oxidation_state": c[2],
                    "use_kk": c[3],
                }
                for c in key_cpds
            ],
        },
        "safety_ghs": {
            "signal_word_kk": ghs[0],
            "pictograms": list(ghs[1]),
            "hazard_codes": list(ghs[2]),
            "handling_kk": ghs[3],
        },
        "citations": select_citations(z, b["block"]),
    }


def main():
    baseline = json.load(open(BASELINE_JSON, encoding="utf-8"))
    assert len(baseline) == 118, f"Expected 118 elements, got {len(baseline)}"
    records = [build_element_record(b) for b in sorted(baseline, key=lambda x: x["number"])]

    s_block = [r for r in records if r["block"] == "s"]
    p_block = [r for r in records if r["block"] == "p"]
    d_block = [r for r in records if r["block"] == "d"]
    f_lanth = [r for r in records if r["block"] == "f" and r["period"] == 6]
    f_actin = [r for r in records if r["block"] == "f" and r["period"] == 7]

    assert len(s_block) + len(p_block) + len(d_block) + len(f_lanth) + len(f_actin) == 118

    total_lines = 0
    total_lines += write_es_module(
        os.path.join(ELEMENTS_DIR, "sBlockElements.js"),
        "QazChem 3D — s-Block Elements (Alkali Metals, Alkaline Earths, H & He) — IUPAC/CRC/NIST Verified",
        {"S_BLOCK_ELEMENTS": s_block},
        inline_num_tuples=True,
    )
    total_lines += write_es_module(
        os.path.join(ELEMENTS_DIR, "pBlockElements.js"),
        "QazChem 3D — p-Block Elements (Groups 13–18, Z = 5..118) — IUPAC/CRC/NIST Verified",
        {"P_BLOCK_ELEMENTS": p_block},
        inline_num_tuples=True,
    )
    total_lines += write_es_module(
        os.path.join(ELEMENTS_DIR, "dBlockElements.js"),
        "QazChem 3D — d-Block Transition Metals (3d, 4d, 5d, 6d Series) — IUPAC/CRC/NIST Verified",
        {"D_BLOCK_ELEMENTS": d_block},
        inline_num_tuples=True,
    )
    total_lines += write_es_module(
        os.path.join(ELEMENTS_DIR, "fBlockLanthanides.js"),
        "QazChem 3D — 4f Lanthanide Series (Ce..Lu / La..Yb) — IUPAC/CRC/NIST Verified",
        {"F_BLOCK_LANTHANIDES": f_lanth},
        inline_num_tuples=True,
    )
    total_lines += write_es_module(
        os.path.join(ELEMENTS_DIR, "fBlockActinides.js"),
        "QazChem 3D — 5f Actinide Series (Ac..No / Th..Lr) — IUPAC/CRC/NIST Verified",
        {"F_BLOCK_ACTINIDES": f_actin},
        inline_num_tuples=True,
    )

    lit_js = to_js(LITERATURE_SOURCES, indent=0, inline_num_tuples=True)
    barrel_code = f"""// QazChem 3D — Complete 118-Element Scientific Encyclopedia Barrel & Literature Index
import {{ S_BLOCK_ELEMENTS }} from "./elements/sBlockElements.js";
import {{ P_BLOCK_ELEMENTS }} from "./elements/pBlockElements.js";
import {{ D_BLOCK_ELEMENTS }} from "./elements/dBlockElements.js";
import {{ F_BLOCK_LANTHANIDES }} from "./elements/fBlockLanthanides.js";
import {{ F_BLOCK_ACTINIDES }} from "./elements/fBlockActinides.js";

export const LITERATURE_SOURCES = {lit_js};

export const ELEMENTS_118 = [
  ...S_BLOCK_ELEMENTS,
  ...P_BLOCK_ELEMENTS,
  ...D_BLOCK_ELEMENTS,
  ...F_BLOCK_LANTHANIDES,
  ...F_BLOCK_ACTINIDES,
].sort((a, b) => a.number - b.number);

export const ELEMENTS_BY_Z = Object.fromEntries(
  ELEMENTS_118.map((el) => [el.number, el])
);

export const ELEMENTS_BY_SYMBOL = Object.fromEntries(
  ELEMENTS_118.map((el) => [el.symbol, el])
);

export const PERIODIC_TREND_METRICS = [
  {{ id: "electronegativity", label_kk: "Полинг электртерістілігі (χ)", unit: "" }},
  {{ id: "radius", label_kk: "Коваленттік радиус", unit: "пм" }},
  {{ id: "ie1", label_kk: "1-ші иондану энергиясы", unit: "кДж/моль" }},
  {{ id: "density", label_kk: "Тығыздық (ρ)", unit: "г/см³" }},
  {{ id: "melt", label_kk: "Балқу температурасы", unit: "K" }},
  {{ id: "boil", label_kk: "Қайнау температурасы", unit: "K" }},
];
"""
    with open(BARREL_PATH, "w", encoding="utf-8") as f:
        f.write(barrel_code)
    blines = barrel_code.count("\n")
    print(f"Wrote {BARREL_PATH} ({blines} lines)")
    print(f"Total element encyclopedia JS lines: {total_lines + blines}")


if __name__ == "__main__":
    main()
