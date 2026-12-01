import fs from "node:fs";
import { FULL_LESSONS_7_TO_11 } from "../src/data/fullCurriculum7to11AndGames.js";
import { ENRICH_7_TO_9 } from "./enrichment_7_to_9.mjs";
import { ENRICH_10_TO_11 } from "./enrichment_10_to_11.mjs";

const ALL_ENRICH = { ...ENRICH_7_TO_9, ...ENRICH_10_TO_11 };
const QUARTER_ROMAN = { 1: "І тоқсан", 2: "ІІ тоқсан", 3: "ІІІ тоқсан", 4: "ІV тоқсан" };

const decksById = {};
let totalSlides = 0;

for (const les of FULL_LESSONS_7_TO_11) {
  const en = ALL_ENRICH[les.id];
  if (!en) {
    throw new Error(`Missing enrichment for ${les.id}`);
  }
  const diagUrl = `/illustrations/diagrams/diag_${les.id}.svg`;
  const qLabel = QUARTER_ROMAN[les.quarter || 1] || "І тоқсан";
  const thBlocks = les.theory_blocks || [];
  const pairs = (les.game_pack?.match_pairs || []).slice(0, 4);
  const quizQ = les.game_pack?.kahoot_questions?.[0] || null;

  const slides = [
    // SLIDE 1: Cover Hero Slide
    {
      slide_no: 1,
      layout: "cover",
      kicker: `${les.grade}-СЫНЫП · ${qLabel.toUpperCase()} · БӨЛІМ ${les.unit_code || ""} · ОМ ${les.mzhbs_code || ""}`,
      title: les.title_kk,
      subtitle: les.summary_kk || thBlocks[0]?.body_kk || "",
      hero_img: en.hero_img,
      highlights: (les.objectives_kk || []).slice(0, 2),
      book_badge: en.books[0],
      speaker_notes: `Мұғалім кіріспесі: Сабақ тақырыбын хабарлап, оқу мақсаттарын (${les.mzhbs_code}) және негізгі ғылыми кітап дереккөзін (${en.books[0]}) таныстыру.`,
    },
    // SLIDE 2: Problem Hook + Objectives + Key Glossary Terms
    {
      slide_no: 2,
      layout: "hook_objectives",
      kicker: "02 · ОҚУ МАҚСАТТАРЫ ЖӘНЕ ЗЕРТТЕУ СҰРАҒЫ",
      title: "Неліктен бұл құбылыс орын алады? Негізгі ұғымдар",
      hook_question: en.hook_q,
      hook_answer: en.hook_a,
      objectives: les.objectives_kk || [],
      glossary: pairs.map((p) => ({ term: p.left, def: p.right })),
      speaker_notes: `Проблемалық сұрақты сыныпқа қойып 1 минут пікір тыңдаңыз, сонан соң ғылыми жауабы мен тірек терминдерді ашып көрсетіңіз.`,
    },
    // SLIDE 3: Fundamental Scientific Theory + Bespoke Vector Diagram
    {
      slide_no: 3,
      layout: "theory_diagram",
      kicker: "03 · ІРГЕЛІ ҒЫЛЫМИ ТЕОРИЯ ЖӘНЕ ЗАҢДЫЛЫҚТАР",
      title: thBlocks[0]?.heading_kk || "Теориялық негіздер мен құрылымдық модель",
      points: thBlocks.map((b) => ({ heading: b.heading_kk, body: b.body_kk })),
      diagram_url: diagUrl,
      speaker_notes: `Оқулықтағы (${en.books[0]}) негізгі анықтамалар мен заңдылықтарды оң жақтағы ғылыми схемамен байланыстыра түсіндіріңіз.`,
    },
    // SLIDE 4: Structured Scientific Comparison Matrix / Classification Table
    {
      slide_no: 4,
      layout: "comparison_table",
      kicker: "04 · ЖҮЙЕЛЕУ ЖӘНЕ САЛЫСТЫРМАЛЫ ТАЛДАУ КЕСТЕСІ",
      title: "Қасиеттер мен түрлердің ғылыми жіктелу матрицасы",
      headers: en.comp_headers,
      rows: en.comp_rows,
      takeaway: (les.key_laws_kk && les.key_laws_kk[0]) || en.hook_a,
      speaker_notes: `Салыстырмалы кесте арқылы оқушыларға ұғымдардың ұқсастығы мен айырмашылығын дәптерге қысқаша жүйелеп жаздырыңыз.`,
    },
    // SLIDE 5: 4-Stage Chemical / Physical Process Flowchart + Visual
    {
      slide_no: 5,
      layout: "process_flow",
      kicker: "05 · ПРОЦЕСС МЕХАНИЗМІ МЕН ҚАДАМДЫҚ АЛГОРИТМ",
      title: "Құбылыстың микроскопиялық механизмі және орындалу реті",
      steps: en.steps,
      side_img: en.hero_img,
      speaker_notes: `Процестің 4 кезеңін ретімен талдаңыз: әр кезеңдегі электрондық, иондық немесе фазалық өзгеріске назар аударыңыз (${en.books[1]}).`,
    },
    // SLIDE 6: Quantitative Laws, Equations & Physical Constants
    {
      slide_no: 6,
      layout: "formulas_laws",
      kicker: "06 · МАТЕМАТИКАЛЫҚ ӨРНЕКТЕР МЕН ТЕҢЕСТІРІЛГЕН ТЕҢДЕУЛЕР",
      title: "Тірек формулалар, реакция теңдеулері және ХБЖ (SI) бірліктері",
      formulas: [
        ...(les.formulas || []),
        { latex_or_text: en.lab.eq.split("|")[0].trim(), meaning_kk: "Негізгі зертханалық реакция / есептеу теңдеуі" },
      ],
      laws: les.key_laws_kk || (thBlocks.map((b) => b.body_kk)),
      diagram_url: diagUrl,
      speaker_notes: `Формуладағы әрбір шаманың физикалық мағынасы мен өлшем бірлігін (моль, г/моль, кДж, В, л) тақтада талдап көрсетіңіз.`,
    },
    // SLIDE 7: Laboratory Protocol, Analytical Signals & GHS Safety
    {
      slide_no: 7,
      layout: "lab_protocol",
      kicker: "07 · ЗЕРТХАНАЛЫҚ ДЕМОНСТРАЦИЯ ЖӘНЕ ҚАУІПСІЗДІК",
      title: "Тәжірибе хаттамасы, аналитикалық белгілер және 3D модель",
      reagents: en.lab.reagents,
      equation: en.lab.eq,
      observation: en.lab.obs,
      safety: en.lab.safety,
      lab_img: en.lab_img,
      linked_lab_id: les.linked_lab_id || "",
      speaker_notes: `Тәжірибені түсіндірген соң слайдтағы «3D Зертханада көрсету» батырмасын басып, интерактивті 3D модельде тікелей демонстрация жасай аласыз.`,
    },
    // SLIDE 8: Step-by-Step Worked Quantitative Problem
    {
      slide_no: 8,
      layout: "worked_problem",
      kicker: "08 · ЕСЕП ШЫҒАРУ ШЕБЕРХАНАСЫ (ҰБТ & ОЛИМПИАДА ҮЛГІСІ)",
      title: "Типтік сандық және сапалық есепті қадамдап талдау",
      problem: les.worked_example?.problem_kk || "",
      given: les.worked_example?.given_kk || "",
      steps: les.worked_example?.steps_kk || [],
      answer: les.worked_example?.answer_kk || "",
      descriptors: les.kmzh_plan?.descriptors_kk || [],
      speaker_notes: `Есептің берілгенін, формуласын және өлшем бірліктерін №130 бұйрық бағалау дескрипторларына сәйкес қадамдап түсіндіріңіз.`,
    },
    // SLIDE 9: Kazakhstan Chemical Industry, Nature & Modern Science
    {
      slide_no: 9,
      layout: "kazakhstan_industry",
      kicker: "09 · ҚАЗАҚСТАН ӨНЕРКӘСІБІ, ЭКОЛОГИЯ ЖӘНЕ ТЕХНОЛОГИЯ",
      title: "Тақырыптың Қазақстан өндірісі мен заманауи ғылымдағы орны",
      cards: en.kz_cards,
      hero_img: en.hero_img,
      speaker_notes: `Отандық химия-металлургия зауыттары мен табиғи кен орындары мысалында теорияның нақты экономикалық және экологиялық маңызын ашыңыз.`,
    },
    // SLIDE 10: Interactive Smartboard Check + Summary + Literature Citations
    {
      slide_no: 10,
      layout: "quiz_citations",
      kicker: "10 · САБАҚТЫ ҚОРЫТЫНДЫЛАУ ЖӘНЕ ҒЫЛЫМИ ӘДЕБИЕТТЕР",
      title: "Бекіту сұрағы, негізгі түйін және пайдаланылған кітаптар",
      quiz: quizQ
        ? {
            question: quizQ.question_kk,
            options: quizQ.options,
            correct_index: quizQ.correct_index,
            hint: quizQ.hint_kk || "",
          }
        : null,
      summary_points: (les.objectives_kk || []).concat([en.hook_a]).slice(0, 3),
      books: en.books,
      speaker_notes: `Сыныппен бекіту сұрағын орындап, одан әрі «Тақтада ойын ойнату» батырмасымен 5 командалық ойынға көшуге болады.`,
    },
  ];

  decksById[les.id] = {
    lesson_id: les.id,
    grade: les.grade,
    quarter: les.quarter || 1,
    unit_code: les.unit_code || "",
    mzhbs_code: les.mzhbs_code || "",
    title_kk: les.title_kk,
    slide_count: slides.length,
    books: en.books,
    slides,
  };
  totalSlides += slides.length;
}

const outPath = "/home/antigravity/chemlab_3d/src/data/lessonPresentations320.js";
const header = `// Auto-generated Scientific & Textbook Presentation Database: 32 Decks × 10 Slides = ${totalSlides} Slides\n`;
const body = `export const PRESENTATIONS_BY_LESSON_ID = ${JSON.stringify(decksById, null, 2)};\n`;
fs.writeFileSync(outPath, header + body, "utf-8");
console.log(`Wrote ${Object.keys(decksById).length} decks (${totalSlides} total slides) to ${outPath}`);
