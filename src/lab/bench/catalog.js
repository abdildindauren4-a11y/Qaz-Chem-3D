// Жарық үстелдің сөресі: 5 санат. Таза JS — тек S2 ядросының зат id-лері.
// Әр зат бір «тап» = бір өлшем (мектептегідей: бір түйіршік, 2 мл ерітінді т.б.).

export const SHELF = [
  {
    id: "metals",
    label: "Металдар",
    items: [
      { id: "Zn", label: "Мырыш", note: "түйіршік", dose: { g: 0.2 } },
      { id: "Cu", label: "Мыс", note: "жоңқа", dose: { g: 0.2 } },
      { id: "Mg", label: "Магний", note: "таспа", dose: { g: 0.05 } },
      { id: "Fe", label: "Темір", note: "үгінді", dose: { g: 0.2 } },
    ],
  },
  {
    id: "acids",
    label: "Қышқылдар",
    items: [
      { id: "HCl", label: "Тұз қышқылы", note: "1 М, 2 мл", dose: { mL: 2, molarity: 1 } },
      { id: "H2SO4", label: "Күкірт қышқылы", note: "0,5 М, 2 мл", dose: { mL: 2, molarity: 0.5 } },
    ],
  },
  {
    id: "bases",
    label: "Негіздер",
    items: [{ id: "NaOH", label: "Натрий гидроксиді", note: "1 М, 2 мл", dose: { mL: 2, molarity: 1 } }],
  },
  {
    id: "salts",
    label: "Тұздар",
    items: [
      { id: "CuSO4", label: "Мыс(II) сульфаты", note: "0,5 М, 2 мл", dose: { mL: 2, molarity: 0.5 } },
      { id: "NaCl", label: "Натрий хлориді", note: "1 М, 2 мл", dose: { mL: 2, molarity: 1 } },
      { id: "AgNO3", label: "Күміс нитраты", note: "0,1 М, 2 мл", dose: { mL: 2, molarity: 0.1 } },
    ],
  },
  {
    id: "tools",
    label: "Су мен құралдар",
    items: [
      { id: "H2O", label: "Су", note: "2 мл", dose: { mL: 2 } },
      { tool: "heat", label: "Спиртовка", note: "80 °C-қа дейін" },
      { tool: "match", label: "Сіріңке", note: "ауызына жақындату" },
    ],
  },
];

export const SHELF_ITEMS = SHELF.flatMap((c) => c.items.map((it) => ({ ...it, category: c.id, key: it.tool ? `tool:${it.tool}` : it.id })));
export const ITEM_BY_KEY = new Map(SHELF_ITEMS.map((it) => [it.key, it]));

// Ыдыс ұялары: штативтегі үш пробирка
export const SLOTS = [
  { id: "t1", name_kk: "1-пробирка", capacity_mL: 20 },
  { id: "t2", name_kk: "2-пробирка", capacity_mL: 20 },
  { id: "t3", name_kk: "3-пробирка", capacity_mL: 20 },
];
