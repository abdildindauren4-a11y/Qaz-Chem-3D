/* 14 зертханалық хаттаманың әр қадамындағы `visual_state` кілтін 3D сахна түсінетін күйге айналдыру.
 *
 * Хаттама деректерінде күй мәтінмен жазылған («bright_yellow_amorphous_ppt»). Бұрын код оны объект деп
 * ойлап, әріптерге бөліп жіберетін — сондықтан хаттамалар 3D-де ештеңе өзгертпейтін.
 *
 * Өрістер (бәрі міндетті емес):
 *   reactionColor, reactionLevel (0–1)  — тартпа шкафтағы реакция колбасы
 *   precipitate {present, color_hex}    — колба түбіндегі тұнба
 *   gas {present, color_hex}            — көпіршіктер
 *   beakerColor                         — тартпа шкафтағы стақан (скруббер)
 *   tubeColors [..6]                    — сынауық сөресі (null — бос сынауық)
 *   titrationColor, buretteRemainingRatio, buretteColor, phValue — титрлеу орны
 *   flameOn, flameColor                 — Бунзен жанарғысы
 *   hotplateC                           — плита температурасы, °C
 *   galvanicColors [анод, катод], voltage — гальваникалық элемент
 *   distillActive, distillColor         — айдау қондырғысы
 */

const CLEAR = "#e0f2fe";
const NO_PPT = { present: false };
const NO_GAS = { present: false };
const ppt = (color_hex) => ({ present: true, color_hex });
const gas = (color_hex = "#f1f5f9") => ({ present: true, color_hex });

export const GUIDED_VISUAL_STATES = {
  // PbI₂ «алтын жаңбыр»
  clear_liquid_fill_25ml: { reactionColor: CLEAR, reactionLevel: 0.45, precipitate: NO_PPT, gas: NO_GAS },
  bright_yellow_amorphous_ppt: { reactionColor: "#fde047", reactionLevel: 0.7, precipitate: ppt("#facc15") },
  yellow_suspension_150ml: { reactionColor: "#fde68a", reactionLevel: 1, precipitate: ppt("#facc15") },
  clear_hot_solution_85C: { reactionColor: "#fef9c3", precipitate: NO_PPT, hotplateC: 85 },
  golden_hexagonal_glitter_crystals: { reactionColor: "#f8fafc", precipitate: ppt("#fbbf24"), hotplateC: 0 },

  // Қышқыл-негіздік титрлеу
  burette_meniscus_zero: { buretteRemainingRatio: 1, buretteColor: "#f1f5f9", titrationColor: "#f8fafc" },
  flask_aliquot_25ml: { titrationColor: "#f8fafc", phValue: 12.9 },
  magenta_alkaline_solution: { titrationColor: "#db2777", phValue: 12.9 },
  colorless_equivalence_endpoint: { titrationColor: "#f8fafc", buretteRemainingRatio: 0.5, phValue: 7.0 },
  titration_curve_complete: { titrationColor: "#f8fafc", buretteRemainingRatio: 0.46, phValue: 2.4 },

  // Мыс + азот қышқылы (тартпа шкаф)
  airflow_active_05ms: { reactionColor: CLEAR, reactionLevel: 0.4, precipitate: NO_PPT, gas: NO_GAS },
  blue_litmus_scrubber: { beakerColor: "#3b82f6", gasTube: true },
  brown_no2_plume_and_teal_liquid: { reactionColor: "#14b8a6", reactionLevel: 0.6, gas: gas("#b45309") },
  gas_absorbed_clear: { gas: NO_GAS, beakerColor: "#f472b6" },
  sky_blue_cu_nitrate: { reactionColor: "#38bdf8", gas: NO_GAS },

  // Жалын сынағы
  roaring_blue_cone_flame: { flameOn: true, flameColor: "#3b82f6" },
  clean_blue_flame: { flameOn: true, flameColor: "#60a5fa" },
  sodium_yellow_potassium_violet: { flameOn: true, flameColor: "#facc15" },
  emerald_green_flame: { flameOn: true, flameColor: "#10b981" },
  burner_off_safe: { flameOn: false },

  // Даниэль-Якоби элементі
  two_half_cells_filled: { galvanicColors: ["#f1f5f9", "#38bdf8"], voltage: null },
  electrodes_immersed: { galvanicColors: ["#f1f5f9", "#38bdf8"], voltage: 0 },
  circuit_ionically_closed: { voltage: 1.1 },
  voltmeter_display_1_10V: { voltage: 1.1 },
  voltmeter_display_1_13V: { voltage: 1.13 },

  // Аниондарды анықтау детективі
  four_clear_unknowns: { tubeColors: ["#f8fafc", "#f8fafc", "#f8fafc", "#f8fafc", null, null], precipitate: NO_PPT, gas: NO_GAS },
  tube_effervescence_co2: { tubeColors: ["#f8fafc", "#f8fafc", "#f8fafc", "#f8fafc", null, null], reactionColor: CLEAR, gas: gas() },
  white_baso4_precipitate: { tubeColors: ["#f8fafc", "#ffffff", "#f8fafc", "#f8fafc", null, null], gas: NO_GAS, precipitate: ppt("#ffffff") },
  agcl_white_and_agi_yellow: { tubeColors: ["#f8fafc", "#ffffff", "#f1f5f9", "#fef08a", null, null], precipitate: ppt("#fef08a") },
  detective_matrix_solved: { tubeColors: ["#e0f2fe", "#ffffff", "#f1f5f9", "#fef08a", null, null] },

  // Амфотерлі гидроксидтер
  white_gelatinous_precipitates: { tubeColors: ["#f1f5f9", "#f1f5f9", null, null, null, null], reactionColor: "#f1f5f9", precipitate: ppt("#ffffff") },
  precipitates_dissolved_acid: { tubeColors: [CLEAR, CLEAR, null, null, null, null], reactionColor: CLEAR, precipitate: NO_PPT },
  precipitates_dissolved_alkali: { tubeColors: [CLEAR, CLEAR, null, null, null, null], reactionColor: CLEAR, precipitate: NO_PPT },
  aloh3_remains_zn_dissolves: { tubeColors: ["#f1f5f9", CLEAR, null, null, null, null], precipitate: ppt("#ffffff") },

  // Перманганаттың әр ортадағы тотықсыздануы
  three_violet_permanganate_tubes: { tubeColors: ["#7e22ce", "#7e22ce", "#7e22ce", null, null, null] },
  colorless_mn2_solution: { tubeColors: ["#fdf4ff", "#7e22ce", "#7e22ce", null, null, null] },
  brown_mno2_precipitate: { tubeColors: ["#fdf4ff", "#78350f", "#7e22ce", null, null, null] },
  emerald_green_manganate: { tubeColors: ["#fdf4ff", "#78350f", "#15803d", null, null, null] },

  // Айдау (дистилляция)
  blue_brine_with_boiling_chips: { distillColor: "#60a5fa", distillActive: false },
  countercurrent_cooling_active: { distillActive: false },
  vapor_condensing_100C: { distillActive: true },
  pure_distillate_verified: { distillActive: true },

  // Перманганатометрия
  permanganate_upper_meniscus: { buretteColor: "#7e22ce", buretteRemainingRatio: 1, titrationColor: "#fef9c3", phValue: 1.2 },
  acidified_fe2_clear: { titrationColor: "#f7fee7", phValue: 1.0 },
  faint_pink_permanganate_endpoint: { titrationColor: "#f9a8d4", buretteRemainingRatio: 0.62, phValue: 1.1 },
  redox_calculation_done: { titrationColor: "#f9a8d4", buretteRemainingRatio: 0.62 },

  // H₂O₂ каталитикалық ыдырауы
  water_filled_inverted_cylinder: { reactionColor: CLEAR, reactionLevel: 0.5, precipitate: NO_PPT, gas: NO_GAS },
  vigorous_o2_bubbling: { reactionColor: "#e7e5e4", precipitate: ppt("#292524"), gas: gas() },
  splint_reignites_brightly: { gas: gas() },

  // Химиялық тепе-теңдік
  deep_blood_red_shift: { tubeColors: ["#f97316", "#7f1d1d", "#991b1b", null, null, null] },
  orange_to_yellow_reversible: { tubeColors: ["#f97316", "#facc15", "#f97316", null, null, null] },
  thermochromic_pink_blue_cycle: { tubeColors: ["#f472b6", "#2563eb", "#f472b6", null, null, null] },

  // Сілтілік металдар мен су
  clear_water_ready: { reactionColor: CLEAR, reactionLevel: 0.6, precipitate: NO_PPT, gas: NO_GAS },
  sodium_silver_sphere_magenta_trail: { reactionColor: "#f472b6", gas: gas() },
  potassium_lilac_flame_burst: { reactionColor: "#f9a8d4", gas: gas(), flameOn: true, flameColor: "#b565f7" },

  // Металдардың ығыстыру қатары
  wells_filled_color_coded: { tubeColors: ["#38bdf8", "#f8fafc", "#a3e635", "#f8fafc", "#fef9c3", "#e2e8f0"] },
  displacement_reactions_running: { tubeColors: ["#7dd3fc", "#e5e7eb", "#bef264", "#f1f5f9", "#fef08a", "#e2e8f0"] },
  dendrites_copper_silver_formed: { tubeColors: ["#bae6fd", "#d4d4d8", "#d9f99d", "#f1f5f9", "#fef08a", "#e2e8f0"], precipitate: ppt("#b45309") },
};

/** Хаттаманың 0..stepIdx қадамдарының күйлерін жинақтап біріктіреді (тәжірибе біртіндеп дамиды). */
export function resolveGuidedVisualState(experiment, stepIdx) {
  const merged = {};
  const steps = experiment?.steps || [];
  for (let i = 0; i <= Math.min(stepIdx, steps.length - 1); i += 1) {
    const key = steps[i]?.visual_state;
    const st = typeof key === "string" ? GUIDED_VISUAL_STATES[key] : key && typeof key === "object" ? key : null;
    if (st) Object.assign(merged, st);
  }
  return merged;
}

/* Хаттама деректеріндегі station_id кейде 3D-дегі нақты орынмен сәйкес келмейді (мысалы, «Алтын жаңбыр»
 * колбасы тартпа шкафта тұр, ал қадам «таразы» дейді). Камераны қадамның өз көрінісі бойынша бағыттаймыз. */
export function stationForGuidedStep(step) {
  const st = typeof step?.visual_state === "string" ? GUIDED_VISUAL_STATES[step.visual_state] : null;
  if (st) {
    if ("voltage" in st || st.galvanicColors) return "Station_Electrochem";
    if ("distillActive" in st || st.distillColor) return "Station_Distillation";
    if ("titrationColor" in st || "buretteRemainingRatio" in st || st.buretteColor) return "Station_Titration";
    if ("flameOn" in st && !st.reactionColor) return "Station_FlameBunsen";
    if (st.reactionColor || st.tubeColors || st.precipitate || st.gas || st.beakerColor || "hotplateC" in st) return "Station_FumeHood";
  }
  return step?.station_id || "Station_FumeHood";
}

/* Хаттама қадамдарындағы нақты құю/салу әрекеттері — 3D-де сынауық сөреден алынып, колбаға құйылады.
 *   pours — сөредегі реактивтер (LAB_REAGENTS id), құйылу ретімен;
 *   keep  — колбадағы бұрынғы ерітінді сақталады (true) немесе таза колбадан басталады (false).
 * Сынауық ішіндегі тамшылату, гальваника, айдау, титрлеу қадамдары бұл тізімде жоқ: олар күйін
 * біртіндеп ауыстыру арқылы көрсетіледі. */
export const GUIDED_POURS = {
  // 1. «Алтын жаңбыр» (PbI₂)
  clear_liquid_fill_25ml: { pours: ["Pb(NO3)2"], keep: false },
  bright_yellow_amorphous_ppt: { pours: ["KI"], keep: true },
  yellow_suspension_150ml: { pours: ["H2O"], keep: true },
  // 3. Мыс + концентрлі HNO₃ (тартпа шкаф)
  brown_no2_plume_and_teal_liquid: { pours: ["Cu_turnings", "HNO3"], keep: false },
  sky_blue_cu_nitrate: { pours: ["H2O"], keep: true },
  // 6. Аниондар детективі
  tube_effervescence_co2: { pours: ["Na2CO3", "HCl"], keep: false },
  white_baso4_precipitate: { pours: ["Na2SO4", "BaCl2"], keep: false },
  agcl_white_and_agi_yellow: { pours: ["KI", "AgNO3"], keep: false },
  // 7. Амфотерлі гидроксидтер
  white_gelatinous_precipitates: { pours: ["AlCl3", "NaOH"], keep: false },
  precipitates_dissolved_acid: { pours: ["HCl"], keep: true },
  precipitates_dissolved_alkali: { pours: ["AlCl3", "NaOH", "NaOH"], keep: false },
  aloh3_remains_zn_dissolves: { pours: ["AlCl3", "NH4OH"], keep: false },
  // 11. H₂O₂ каталитикалық ыдырауы
  water_filled_inverted_cylinder: { pours: ["H2O"], keep: false },
  vigorous_o2_bubbling: { pours: ["H2O2", "FeCl3"], keep: false },
  // 13. Сілтілік металдар мен су
  clear_water_ready: { pours: ["H2O", "Phenolphthalein"], keep: false },
  sodium_silver_sphere_magenta_trail: { pours: ["Na_metal"], keep: true },
  potassium_lilac_flame_burst: { pours: ["K_metal"], keep: true },
};

export function guidedPourFor(step) {
  const key = typeof step?.visual_state === "string" ? step.visual_state : null;
  return key ? GUIDED_POURS[key] || null : null;
}
