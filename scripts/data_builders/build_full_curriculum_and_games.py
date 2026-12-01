"""
Build src/data/fullCurriculum7to11AndGames.js:
  * GRADE_PATHWAYS (Grades 7..11 cards with Nano Banana illustrations)
  * FULL_LESSONS_7_TO_11 (Complete Quarters I–IV lessons + Order №130 ҚМЖ + per-lesson Game Packs)
  * JEOPARDY_BOARDS_BY_GRADE (Ready 5×4 / 4×5 smartboard Jeopardy + Baamboozle power-up boards for each Grade 7..11)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from helpers import to_js
from data_lessons_7_8_9 import LESSONS_7_8_9
from data_lessons_10_11 import LESSONS_10_11
from data_unt_olympiad_160 import RAW_QUESTIONS_160

ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT_JS = os.path.join(ROOT, "src", "data", "fullCurriculum7to11AndGames.js")

GRADE_BANNERS = {
    7: "/illustrations/grade7_8_crystals.jpg",
    8: "/illustrations/grade7_8_crystals.jpg",
    9: "/illustrations/grade9_ions.jpg",
    10: "/illustrations/grade10_quantum.jpg",
    11: "/illustrations/grade11_organic.jpg",
}

GRADE_PATHWAYS = [
    {
        "grade": 7,
        "title_kk": "7-сынып: Химияға кіріспе, Заттар, Ауа және Ерітінділер",
        "subtitle_kk": "І–ІV тоқсан · Қауіпсіздік, қоспаларды бөлу, атом-молекула, оттек, индикаторлар және биоэлементтер",
        "banner": "/illustrations/grade7_8_crystals.jpg",
        "accent": "teal",
    },
    {
        "grade": 8,
        "title_kk": "8-сынып: Атом құрылысы, Стехиометрия, Байланыс және Бейорганикалық кластар",
        "subtitle_kk": "І–ІV тоқсан · Электрондық қабаттар, моль заңы, Бекетов қатары, термохимия, кристалдық торлар мен оксид/тұздар",
        "banner": "/illustrations/grade7_8_crystals.jpg",
        "accent": "emerald",
    },
    {
        "grade": 9,
        "title_kk": "9-сынып: Иондық тепе-теңдік, Сапалық талдау, Кинетика және Элементтер химиясы",
        "subtitle_kk": "І–ІV тоқсан · Диссоциация, гидролиз, сапалық практикум, Ле Шателье, ТТР, металлургия және бейметалдар",
        "banner": "/illustrations/grade9_ions.jpg",
        "accent": "amber",
    },
    {
        "grade": 10,
        "title_kk": "10-сынып: Кванттық химия, VSEPR, Термодинамика, Электролиз және Органика негізі",
        "subtitle_kk": "І–ІV тоқсан · Квант сандары, гибридтену, Гиббс ΔG, Фарадей электролизі, d-элементтер және көмірсутек механизмдері",
        "banner": "/illustrations/grade10_quantum.jpg",
        "accent": "teal",
    },
    {
        "grade": 11,
        "title_kk": "11-сынып: Органикалық синтез, Биомолекулалар, Гальваника және Кешенді Нанохимия",
        "subtitle_kk": "І–ІV тоқсан · Арендер, карбонилдер, ақуыз/ДНҚ, Брёнстед/Льюис, Нернст ЭҚК, Вернер кешендері мен жасыл химия",
        "banner": "/illustrations/grade11_organic.jpg",
        "accent": "coral",
    },
]

GRADE_TO_UNT_SLICE = {
    7: (0, 32),
    8: (20, 65),
    9: (60, 110),
    10: (0, 130),
    11: (100, 160),
}


def rotate_options(opts, corr_idx, shift):
    s = shift % len(opts)
    target = opts[corr_idx]
    rot = opts[s:] + opts[:s]
    return rot, rot.index(target)


def build_kmzh_plan(grade, mzhbs_code, title_kk, objectives, linked_lab_id):
    return {
        "order_standard": "ҚР Оқу-ағарту министрлігі № 130 / № 399 бұйрық үлгісі (45 минут)",
        "stages": [
            {
                "phase_kk": "1. Сабақтың басы (7 мин) — Қызығушылықты ояту",
                "teacher_action_kk": f"«Миға шабуыл»: интерактивті тақтадан «{title_kk}» тақырыбының проблемалық сұрағын көрсету және оқу мақсаттарын ({mzhbs_code}) таныстыру.",
                "student_action_kk": "Алдыңғы білімді еске түсіріп, болжам жасайды; топтарға («Алхимиктер», «Квант», «Катализатор») бөлінеді.",
                "assessment_kk": "Ауызша мадақтау, белсенділік жетондары (1 балл)",
            },
            {
                "phase_kk": "2. Сабақтың ортасы (30 мин) — Мағынаны ашу & 3D Зертхана",
                "teacher_action_kk": f"Теориялық тірек-сызбаны түсіндіру, 3D Виртуалды зертханада ({linked_lab_id}) демонстрация жасау және талданған есепті шығарту.",
                "student_action_kk": "Реакция теңдеулерін жазады, 3D модельмен жұмыс істейді және есепті дескриптор бойынша шығарады.",
                "assessment_kk": "Дескрипторлар бойынша қалыптастырушы бағалау (6 балл)",
            },
            {
                "phase_kk": "3. Сабақтың соңы (8 мин) — Сынып Тақта Ойыны & Рефлексия",
                "teacher_action_kk": "Сынып тақтасында осы тақырыптың дайын ChemKahoot! / Арқан тартыс / Жұбын тап ойынын іске қосып, қорытынды шығару.",
                "student_action_kk": "Тақтада топпен жарысып сұрақтарға жауап береді, «БББ» кестесі бойынша кері байланыс береді.",
                "assessment_kk": "Ойын нәтижесі + қорытынды дескриптор (3 балл, жиыны 10 балл)",
            },
        ],
        "descriptors_kk": [
            f"{objectives[0]} — 3 балл",
            f"{objectives[1] if len(objectives) > 1 else 'Химиялық теңдеулерді сауатты құрастыру'} — 4 балл",
            "Есептеу формуласын қолданып, өлшем бірлігімен дұрыс жауап табу — 3 балл (Барлығы: 10 балл)",
        ],
    }


def build_all():
    all_raw = list(LESSONS_7_8_9) + list(LESSONS_10_11)
    lessons_out = []

    for l_idx, row in enumerate(all_raw):
        (
            lid, grade, quarter, unit_code, mzhbs_code, title_kk, linked_lab_id,
            objectives_kk, theory_blocks, formulas, worked, pairs, blitz
        ) = row

        # Build 6 Kahoot/Millionaire questions for this specific lesson (4 bespoke + 2 grade-matched UNT bonus)
        kahoot_qs = []
        for q_i, (q_txt, opts, corr, hint) in enumerate(blitz):
            rot_opts, new_corr = rotate_options(opts, corr, l_idx + q_i)
            kahoot_qs.append({
                "id": f"{lid}_q{q_i + 1}",
                "question_kk": q_txt,
                "options": rot_opts,
                "correct_index": new_corr,
                "hint_kk": hint,
                "points": 1000,
            })

        lo, hi = GRADE_TO_UNT_SLICE[grade]
        pool = RAW_QUESTIONS_160[lo:hi]
        for extra_k in range(2):
            u_row = pool[(l_idx * 3 + extra_k * 7) % len(pool)]
            rot_opts, new_corr = rotate_options(u_row[3], u_row[4], l_idx + extra_k + 2)
            kahoot_qs.append({
                "id": f"{lid}_unt_{extra_k + 1}",
                "question_kk": u_row[2],
                "options": rot_opts,
                "correct_index": new_corr,
                "hint_kk": u_row[5],
                "points": 1200,
            })

        match_pairs = [
            {"id": f"{lid}_p{p_i + 1}", "left": left, "right": right}
            for p_i, (left, right) in enumerate(pairs)
        ]

        # Build Jeopardy/Tug-of-War rapid prompts from pairs + blitz
        tug_prompts = []
        for p_i, (left, right) in enumerate(pairs[:4]):
            wrongs = [pairs[(p_i + 1) % len(pairs)][1], pairs[(p_i + 2) % len(pairs)][1], pairs[(p_i + 3) % len(pairs)][1]]
            opts4 = [right] + wrongs
            rot_opts, new_corr = rotate_options(opts4, 0, l_idx + p_i + 1)
            tug_prompts.append({
                "prompt_kk": f"Сәйкесін табыңыз: «{left}»",
                "options": rot_opts,
                "correct_index": new_corr,
            })
        for q_item in kahoot_qs[:4]:
            tug_prompts.append({
                "prompt_kk": q_item["question_kk"],
                "options": q_item["options"],
                "correct_index": q_item["correct_index"],
            })

        lessons_out.append({
            "id": lid,
            "grade": grade,
            "quarter": quarter,
            "unit_code": unit_code,
            "mzhbs_code": mzhbs_code,
            "title_kk": title_kk,
            "banner_img": GRADE_BANNERS[grade],
            "linked_lab_id": linked_lab_id,
            "summary_kk": theory_blocks[0][1],
            "objectives_kk": objectives_kk,
            "key_laws_kk": [b[1] for b in theory_blocks],
            "theory_blocks": [
                {"heading_kk": h, "body_kk": b} for h, b in theory_blocks
            ],
            "formulas": [
                {"latex_or_text": ex, "meaning_kk": mn} for ex, mn in formulas
            ],
            "worked_example": {
                "problem_kk": worked[0],
                "given_kk": worked[1],
                "steps_kk": worked[2],
                "answer_kk": worked[3],
            },
            "kmzh_plan": build_kmzh_plan(grade, mzhbs_code, title_kk, objectives_kk, linked_lab_id),
            "game_pack": {
                "pack_id": f"pack_{lid}",
                "title_kk": f"{grade}-сынып ({unit_code}): {title_kk}",
                "kahoot_questions": kahoot_qs,
                "match_pairs": match_pairs,
                "tug_prompts": tug_prompts,
            },
        })

    # Build 5 Grade-Level Jeopardy / Baamboozle Smartboard Boards (4 categories × 5 point tiers = 20 tiles per grade!)
    jeopardy_by_grade = {}
    powerups = [
        {"type": "double", "title_kk": "⚡ ҚОС ЭНЕРГИЯ (×2)!", "desc_kk": "Дұрыс жауап берсеңіз, ұяшық ұпайы 2 ЕСЕЛЕНІП жазылады!"},
        {"type": "gift", "title_kk": "🧪 КАТАЛИЗАТОР СЫЙЛЫҒЫ (+250)!", "desc_kk": "Сұрақсыз-ақ командаңызға бірден +250 бонус ұпай қосылады!"},
        {"type": "steal", "title_kk": "🧲 ЭЛЕКТРОН ТАРТУ (+200)!", "desc_kk": "Дұрыс жауап берсеңіз, көшбасшы командадан қосымша +200 ұпай тартып аласыз!"},
    ]
    for g in (7, 8, 9, 10, 11):
        g_lessons = [L for L in lessons_out if L["grade"] == g]
        cats = []
        for c_idx, L in enumerate(g_lessons[:5]):
            tiles = []
            qs = L["game_pack"]["kahoot_questions"]
            for t_idx in range(4):
                pts = (t_idx + 1) * 100
                q_obj = qs[t_idx % len(qs)]
                is_power = (c_idx + t_idx) % 7 == 2
                tiles.append({
                    "tile_id": f"jep_{g}_{c_idx}_{t_idx}",
                    "points": pts,
                    "question_kk": q_obj["question_kk"],
                    "options": q_obj["options"],
                    "correct_index": q_obj["correct_index"],
                    "hint_kk": q_obj["hint_kk"],
                    "powerup": powerups[(c_idx + t_idx) % len(powerups)] if is_power else None,
                })
            cats.append({
                "category_title": f"{L['unit_code']} · {L['title_kk'].split('.')[0][:34]}",
                "lesson_id": L["id"],
                "tiles": tiles,
            })
        jeopardy_by_grade[g] = cats

    code = f"""// QazChem 3D — Complete Grades 7–11 Kazakhstan Curriculum ({len(lessons_out)} Full Lessons, Order №130 ҚМЖ)
// and Ready-to-Play Interactive Smartboard Classroom Game Packs

export const GRADE_PATHWAYS = {to_js(GRADE_PATHWAYS, indent=0)};

export const FULL_LESSONS_7_TO_11 = {to_js(lessons_out, indent=0)};

export const JEOPARDY_BOARDS_BY_GRADE = {to_js(jeopardy_by_grade, indent=0)};
"""
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write(code)
    print(f"Wrote {OUT_JS} ({code.count(chr(10))} lines) — {len(lessons_out)} complete lessons & game packs")


if __name__ == "__main__":
    build_all()
