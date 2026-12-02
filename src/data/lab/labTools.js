/* Шкафта сақталатын және жұмыс орнына шығарылатын құралдар.
 *   groups  — бөлмедегі сапалы модель топтары (labUpgrades.js: `Upgrade_<id>`)
 *   station — құрал қойылатын жұмыс орны (зертханашы сол жерге апарады)
 *   thumb   — «3D Құралдар» каталогындағы сурет */
import { APPARATUS_CATALOG } from "./apparatusCatalog.js";

const thumbOf = (id) => APPARATUS_CATALOG.find((a) => a.id === id)?.thumb || "";

export const LAB_TOOLS = [
  { id: "reaction_flask", title_kk: "Конустық колба (реакция)", groups: ["reaction_flask"], station: "Station_FumeHood", thumb: thumbOf("erlenmeyer_250ml") },
  { id: "scrubber_beaker", title_kk: "Стақан (лакмус ерітіндісі)", groups: ["scrubber_beaker"], station: "Station_FumeHood", thumb: thumbOf("beaker_400ml") },
  { id: "burette", title_kk: "Бюретка (50 мл)", groups: ["burette"], station: "Station_Titration", thumb: thumbOf("burette_50ml") },
  { id: "titration_flask", title_kk: "Конустық колба (титрлеу)", groups: ["titration_flask"], station: "Station_Titration", thumb: thumbOf("erlenmeyer_250ml") },
  { id: "ph_meter", title_kk: "pH-метр", groups: ["ph_meter"], station: "Station_Titration", thumb: thumbOf("ph_meter") },
  { id: "bunsen", title_kk: "Бунзен жанарғысы", groups: ["bunsen"], station: "Station_FlameBunsen", thumb: thumbOf("bunsen_burner") },
  { id: "ghs_bottles", title_kk: "Реактив бөтелкелері (GHS)", groups: ["ghs_bottles"], station: "Station_FlameBunsen", thumb: thumbOf("ghs_reagent_bottles") },
  { id: "balance", title_kk: "Аналитикалық таразы", groups: ["balance"], station: "Station_Analytical", thumb: thumbOf("analytical_balance") },
  { id: "volumetric", title_kk: "Өлшеуіш колбалар", groups: ["volumetric_a", "volumetric_b"], station: "Station_Analytical", thumb: thumbOf("volumetric_flask_250ml") },
  { id: "daniell", title_kk: "Даниэль-Якоби элементі", groups: ["daniell"], station: "Station_Electrochem", thumb: thumbOf("daniell_cell") },
  { id: "kipp", title_kk: "Кипп аппараты", groups: ["kipp"], station: "Station_Distillation", thumb: thumbOf("kipps_apparatus") },
  { id: "hoffmann", title_kk: "Гофман электролизері", groups: ["hoffmann"], station: "Station_Instruments", thumb: thumbOf("hoffmann_voltameter") },
  { id: "soxhlet", title_kk: "Сокслет экстракторы", groups: ["soxhlet"], station: "Station_Instruments", thumb: thumbOf("soxhlet_extractor") },
  { id: "sep_funnel", title_kk: "Бөлгіш воронка", groups: ["sep_funnel"], station: "Station_Instruments", thumb: thumbOf("separatory_funnel_500ml") },
  { id: "buchner", title_kk: "Бюхнер сүзгісі", groups: ["buchner"], station: "Station_Instruments", thumb: thumbOf("buchner_vacuum_filtration") },
  { id: "rotavap", title_kk: "Ротавапор", groups: ["rotavap"], station: "Station_Instruments", thumb: thumbOf("rotary_evaporator") },
  { id: "uv_vis", title_kk: "УФ-спектрофотометр", groups: ["uv_vis"], station: "Station_Instruments", thumb: thumbOf("uv_vis_spectrophotometer") },
  { id: "centrifuge", title_kk: "Центрифуга", groups: ["centrifuge"], station: "Station_Analysis", thumb: thumbOf("lab_centrifuge") },
  { id: "calorimeter", title_kk: "Бомбалық калориметр", groups: ["calorimeter"], station: "Station_Analysis", thumb: thumbOf("bomb_calorimeter") },
  { id: "mortar", title_kk: "Келі-келсап, тигель", groups: ["mortar"], station: "Station_Analysis", thumb: thumbOf("mortar_pestle_crucible_set") },
];

export const LAB_TOOL_IDS = LAB_TOOLS.map((t) => t.id);

/* Жұмыс режимі үшін міндетті құралдар */
export const MODE_TOOL_REQUIREMENTS = {
  mixer: ["reaction_flask"],
  titration: ["burette", "titration_flask"],
  flame: ["bunsen"],
  galvanic: ["daniell"],
};

export const toolTitle = (id) => LAB_TOOLS.find((t) => t.id === id)?.title_kk || id;
