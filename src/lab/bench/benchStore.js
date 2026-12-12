// Жарық үстелдің күйі: S2 журналы (әлем) + интерфейс күйі (таңдалған ұя).
// Таза JS (react/three-сіз) — vitest-те тексеріледі. React useSyncExternalStore арқылы жазылады.

import { createLabJournal, findReactions, substance, volume_mL } from "../engine/index.js";
import { ITEM_BY_KEY, SLOTS } from "./catalog.js";

export const HEAT_TO_C = 80;
const STEP = 0.25; // с — ядроның ішкі қадамымен бірдей
const GAS_ESCAPE_S = 25; // с — ашық пробиркадан газдың ұшып кету уақыты (e есе)
const MIN_POP_MOL = 2e-5; // моль H₂ — «пуф» естілетін ең аз мөлшер

const isNearWhite = (hex) => {
  if (!/^#[0-9a-f]{6}$/i.test(hex ?? "")) return true;
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) > 225 && ((n >> 8) & 255) > 225 && (n & 255) > 225;
};

// Бір ыдыстың көрінісі: 3D/2D сахна осыны ғана оқиды (ядроның ішкі құрылымын білмейді)
export function vesselView(world, slotId) {
  const v = world.vessels[slotId];
  if (!v) return null;
  const V = volume_mL(v);
  const solids = [];
  let colorW = 0;
  let rgb = [0, 0, 0];
  for (const [id, mol] of Object.entries(v.contents)) {
    const sub = substance(id);
    const phase = v.phases[id];
    if (phase === "s") {
      solids.push({ id, display: sub?.display ?? id, g: mol * (sub?.M ?? 0), color: sub?.color ?? null });
    } else if (phase === "aq" && sub?.color && !isNearWhite(sub.color)) {
      const n = parseInt(sub.color.slice(1), 16);
      rgb = [rgb[0] + ((n >> 16) & 255) * mol, rgb[1] + ((n >> 8) & 255) * mol, rgb[2] + (n & 255) * mol];
      colorW += mol;
    }
  }
  const liquidColor = colorW > 0 ? `#${rgb.map((c) => Math.round(c / colorW).toString(16).padStart(2, "0")).join("")}` : null;
  const activeIds = world.active[slotId] ?? [];
  const running = activeIds.length ? findReactions(v.contents).reactions.filter((r) => activeIds.includes(r.id)) : [];
  const gases = [...new Set(running.flatMap((r) => r.steps.flatMap((st) => st.products.filter((p) => p.phase === "g").map((p) => p.id))))].sort();
  const gassing = gases.length > 0;
  return {
    id: slotId,
    name_kk: v.name_kk,
    capacity_mL: v.capacity_mL,
    volume_mL: V,
    fill: Math.min(1, V / v.capacity_mL),
    liquidColor,
    solids: solids.sort((a, b) => a.id.localeCompare(b.id)),
    T: v.T,
    active: activeIds,
    gassing,
    gases,
    empty: Object.keys(v.contents).length === 0,
  };
}

const isReacting = (world) => Object.values(world.vessels).some((v) => (world.active[v.id]?.length ?? 0) > 0);
const isBusy = (world) => isReacting(world) || Object.values(world.vessels).some((v) => Math.abs(v.T - world.ambientC) > 2);
const COOL_STEP = 2; // с — тек суу жүріп жатса, журналға сирек жазамыз

export function createBench({ slots = SLOTS } = {}) {
  const journal = createLabJournal({ vessels: slots });
  const listeners = new Set();
  let selected = slots[0].id;
  let pendingTick = false; // әрекеттен кейін кем дегенде бір қадам — реакция басталуы үшін
  let acc = 0;
  let snap = null;
  // Пробиркада жиналған газ (моль), ядродан тыс: ашық пробиркадан біртіндеп ұшып кетеді
  let gas = {};
  // Интерфейс эффектілері (құю, түйіршік түсуі, «пуф») — сахна мен дыбыс seq өзгергенде ойнатады
  let fx = null;
  let fxSeq = 0;
  // Үстелдің өз хабары (мысалы сіріңке) — ядро оқиғасынан жаңа болса күй жолында көрінеді
  let msg = null;

  const setFx = (kind, slot, extra = {}) => {
    fx = { seq: ++fxSeq, kind, slot, ...extra };
  };

  const build = () => {
    const { world, actions } = journal.getState();
    snap = {
      world,
      selected,
      views: slots.map((s) => vesselView(world, s.id)),
      canUndo: actions.some((a) => a.type !== "tick"),
      busy: pendingTick || isBusy(world),
      lastEvent: world.events[world.events.length - 1] ?? null,
      gas,
      fx,
    };
    snap.status = msg && msg.at >= world.events.length ? msg : snap.lastEvent;
  };
  const notify = () => {
    build();
    for (const fn of listeners) fn();
  };
  let quiet = false; // бір әрекетке бір хабар: ішкі dispatch кезінде жазылушыларға айтпаймыз
  journal.subscribe(() => {
    if (!quiet) notify();
  });
  const silently = (fn) => {
    quiet = true;
    try {
      fn();
    } finally {
      quiet = false;
    }
  };
  build();

  // Ядро газды жалпы released-ке жазады; оны газ шығарып жатқан пробиркаларға бөлеміз
  function collectGas(h, before, gassingNow) {
    silently(() => journal.getState().tick(h));
    const after = journal.getState().world.released;
    const next = {};
    for (const sl of slots) {
      const old = gas[sl.id] ?? {};
      const keep = {};
      for (const [id, mol] of Object.entries(old)) {
        const left = mol * Math.exp(-h / GAS_ESCAPE_S);
        if (left > 1e-9) keep[id] = left;
      }
      next[sl.id] = keep;
    }
    for (const id of Object.keys(after)) {
      const d = after[id] - (before[id] ?? 0);
      const src = gassingNow.filter((v) => v.gases.includes(id));
      if (!(d > 0) || !src.length) continue;
      for (const v of src) next[v.id][id] = (next[v.id][id] ?? 0) + d / src.length;
    }
    gas = next;
    notify();
  }

  // Жанып тұрған сіріңкені пробирка ауызына жақындату: сутек жиналса — «пуф»
  function ignite(slotId) {
    const h2 = gas[slotId]?.H2 ?? 0;
    const at = journal.getState().world.events.length;
    if (h2 > MIN_POP_MOL) {
      gas = { ...gas, [slotId]: { ...gas[slotId], H2: 0 } };
      msg = { kind: "reaction", text_kk: "«Пуф!» — сутек сіріңкеден тұтанды: 2H₂ + O₂ → 2H₂O. Бұл газдың сутек екенін дәлелдейді.", at, pop: true };
      setFx("pop", slotId);
    } else {
      msg = { kind: "info", text_kk: "Сіріңке жай жанып тұр — пробиркада жанатын газ жиналмаған.", at };
      setFx("match", slotId);
    }
    notify();
    return h2 > MIN_POP_MOL;
  }

  return {
    journal,
    getSnapshot: () => snap,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    select(slotId) {
      if (slotId === selected || !slots.some((s) => s.id === slotId)) return;
      selected = slotId;
      notify();
    },
    // Сөредегі затты (немесе құралды) таңдалған ыдысқа қолдану
    place(key, slotId = selected) {
      const item = ITEM_BY_KEY.get(key);
      if (!item) return false;
      if (item.tool === "match") return ignite(slotId);
      pendingTick = true;
      silently(() => {
        if (item.tool === "heat") journal.getState().dispatch({ type: "heat", vessel: slotId, T: HEAT_TO_C });
        else journal.getState().dispatch({ type: "add", vessel: slotId, id: item.id, ...item.dose });
      });
      const ok = !journal.getState().world.events.slice(-1)[0]?.rejected;
      if (ok) {
        const sub = item.tool ? null : substance(item.id);
        setFx(item.tool ? "heat" : sub?.phase === "s" ? "drop" : "pour", slotId, { color: sub?.color ?? null });
      }
      notify();
      return ok;
    },
    ignite: (slotId = selected) => ignite(slotId),
    // Нақты уақыт өтті: dt секунд (STEP-ке бөлшектеп). Бос үстелде журнал толмайды.
    advance(dt) {
      const world = journal.getState().world;
      if (!(dt > 0) || !(pendingTick || isBusy(world))) {
        acc = 0;
        return;
      }
      acc += dt;
      const need = pendingTick || isReacting(world) ? STEP : COOL_STEP;
      if (acc + 1e-9 < need) return;
      const h = Math.max(STEP, Math.round(acc / STEP) * STEP);
      acc = 0;
      pendingTick = false;
      const before = { ...world.released };
      const gassingNow = slots.map((sl) => vesselView(world, sl.id)).filter((v) => v.gassing);
      collectGas(h, before, gassingNow);
    },
    undo() {
      gas = {};
      msg = null;
      journal.getState().undo();
    },
    reset() {
      pendingTick = false;
      acc = 0;
      gas = {};
      msg = null;
      fx = null;
      journal.getState().reset();
    },
  };
}
