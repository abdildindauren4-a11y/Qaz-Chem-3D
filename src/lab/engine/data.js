// Деректер: substances.json, reactions.json, tables.json, rules.json + индекстер.

import SUBSTANCES_JSON from "../data/substances.json" with { type: "json" };
import REACTIONS_JSON from "../data/reactions.json" with { type: "json" };
import TABLES from "../data/tables.json" with { type: "json" };
import RULES from "../data/rules.json" with { type: "json" };
import { composition } from "./formula.js";

export { TABLES, RULES };
export const SUBSTANCES = SUBSTANCES_JSON.substances;
export const REACTIONS = REACTIONS_JSON.reactions;

export const SUBSTANCE_BY_ID = new Map(SUBSTANCES.map((s) => [s.id, s]));
export const REACTION_BY_ID = new Map(REACTIONS.map((r) => [r.id, r]));

// Каталог id (Zn_granules, NH4OH ...) → зат id
const REAGENT_TO_SUBSTANCE = new Map();
for (const s of SUBSTANCES) for (const rid of s.reagents ?? []) REAGENT_TO_SUBSTANCE.set(rid, s.id);

// Құрам кілті: «CH3COONa» мен «NaCH3COO» бір зат
export const compositionKey = (formula) =>
  Object.entries(composition(formula))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([el, n]) => el + n)
    .join("") + (String(formula).split("^")[1] ? "^" + String(formula).split("^")[1] : "");
const BY_COMPOSITION = new Map(SUBSTANCES.map((s) => [compositionKey(s.id), s.id]));
export const substanceByComposition = (formula) => BY_COMPOSITION.get(compositionKey(formula)) ?? null;

// Зат id-ін шешу: зат id, каталог id немесе құрамы бірдей формула. Шешілмесе — null
export function resolveId(id) {
  if (SUBSTANCE_BY_ID.has(id)) return id;
  if (REAGENT_TO_SUBSTANCE.has(id)) return REAGENT_TO_SUBSTANCE.get(id);
  try {
    return substanceByComposition(id);
  } catch {
    return null;
  }
}

export function substance(id) {
  const sid = resolveId(id);
  return sid ? SUBSTANCE_BY_ID.get(sid) : null;
}

export const ACTIVITY = TABLES.activity_series;
export const ACTIVITY_BY_EL = new Map(ACTIVITY.map((a, i) => [a.el, { ...a, index: i }]));
