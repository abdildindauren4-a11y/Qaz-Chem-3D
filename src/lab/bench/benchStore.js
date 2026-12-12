// Жарық үстелдің күйі: S2 журналы (әлем) + интерфейс күйі (таңдалған ұя).
// Таза JS (react/three-сіз) — vitest-те тексеріледі. React useSyncExternalStore арқылы жазылады.

import { createLabJournal, equationText, findReactions, replayWorld, substance, volume_mL } from "../engine/index.js";
import { ITEM_BY_KEY, SLOTS } from "./catalog.js";
import { amountSheet, particleMix, verdictsFor } from "./insight.js";
import { ZN_HCL, protocolView } from "./protocol.js";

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
  const runningInfo = running.map((r) => ({ id: r.id, title_kk: r.title_kk ?? null, equation: equationText(r) }));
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
    running: runningInfo,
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
  // Тақта күйіне кіретін қосымша деректер (ядродан тыс): әр ыдыста болған реакциялар, «пуф» саны,
  // ыдыстан бөлінген газ (барлығы), протокол жауаптары
  let seen = {};
  let pops = {};
  let releasedBy = {};
  let bubblesSeen = false;
  let answers = {};
  const clearSide = () => {
    gas = {};
    seen = {};
    pops = {};
    releasedBy = {};
    bubblesSeen = false;
    msg = null;
  };
  const rememberRunning = (views) => {
    for (const v of views) {
      if (v.gassing) bubblesSeen = true;
      for (const r of v.running) {
        if (seen[v.id]?.[r.id]) continue;
        seen = { ...seen, [v.id]: { ...seen[v.id], [r.id]: r } };
      }
    }
  };

  const setFx = (kind, slot, extra = {}) => {
    fx = { seq: ++fxSeq, kind, slot, ...extra };
  };

  const facts = (world, views) => {
    const vs = Object.values(world.vessels);
    const cu = slots.flatMap((sl) => verdictsFor(world, sl.id)).find((x) => x.pair.includes("Cu") && x.rule === "metal_acid");
    const seenRxn = new Set(Object.values(seen).flatMap((m) => Object.keys(m)));
    return {
      hasAcid: vs.some((v) => (v.contents.HCl ?? 0) > 0) || seenRxn.has("rxn_zn_hcl"),
      hasZnWithAcid: vs.some((v) => (v.contents.Zn ?? 0) > 0 && (v.contents.HCl ?? 0) > 0),
      seenRxn,
      bubblesSeen: bubblesSeen || views.some((v) => v.gassing),
      pops: Object.values(pops).reduce((a, b) => a + b, 0),
      cuVerdict: cu?.reason_kk ?? null,
    };
  };

  const build = () => {
    const { world, actions } = journal.getState();
    const views = slots.map((s) => vesselView(world, s.id));
    snap = {
      world,
      selected,
      views,
      equations: Object.values(seen[selected] ?? {}),
      verdicts: verdictsFor(world, selected),
      sheet: amountSheet(world, selected, releasedBy),
      particles: particleMix(world, selected, gas[selected]),
      protocol: protocolView(ZN_HCL, answers, facts(world, views)),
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
    // Реакция осы қадамда басталса, қадамға дейін ыдыс әлі «газсыз» көрінеді — қадамнан кейінгісін де қосамыз
    const afterViews = slots.map((sl) => vesselView(journal.getState().world, sl.id));
    const byId = new Map(gassingNow.map((v) => [v.id, v]));
    for (const v of afterViews) if (v.gassing && !byId.has(v.id)) byId.set(v.id, v);
    gassingNow = [...byId.values()];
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
      for (const v of src) {
        next[v.id][id] = (next[v.id][id] ?? 0) + d / src.length;
        releasedBy = { ...releasedBy, [v.id]: { ...releasedBy[v.id], [id]: (releasedBy[v.id]?.[id] ?? 0) + d / src.length } };
      }
    }
    gas = next;
    rememberRunning(afterViews);
    notify();
  }

  // Жанып тұрған сіріңкені пробирка ауызына жақындату: сутек жиналса — «пуф»
  function ignite(slotId) {
    const h2 = gas[slotId]?.H2 ?? 0;
    const at = journal.getState().world.events.length;
    if (h2 > MIN_POP_MOL) {
      gas = { ...gas, [slotId]: { ...gas[slotId], H2: 0 } };
      pops = { ...pops, [slotId]: (pops[slotId] ?? 0) + 1 };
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
    // Протокол сұрағына жауап (болжам, түсіндірме)
    answer(stage, optionId) {
      if (stage !== "predict" && stage !== "explain") return;
      answers = { ...answers, [stage]: optionId };
      notify();
    },
    undo() {
      // Ядро қайта ойнатылады; қосымша деректер (газ, «пуф») сол күйге сәйкес келмейтіндіктен тазаланады
      gas = {};
      msg = null;
      journal.getState().undo();
    },
    reset() {
      pendingTick = false;
      acc = 0;
      clearSide();
      answers = {};
      fx = null;
      journal.getState().reset();
    },
    // Тақта күйі: бүкіл үстелді (журнал + қосымша деректер + протокол) бір объектіге жинау / қалпына келтіру
    exportState() {
      const merged = [];
      for (const a of journal.getState().actions) {
        const last = merged[merged.length - 1];
        if (a.type === "tick" && last?.type === "tick") last.dt = Math.round((last.dt + a.dt) * 1000) / 1000;
        else merged.push({ ...a });
      }
      return { v: 1, selected, actions: merged, side: { gas, seen, pops, releasedBy, bubblesSeen }, answers };
    },
    importState(st) {
      if (!st || st.v !== 1 || !Array.isArray(st.actions)) return false;
      try {
        const world = replayWorld(st.actions, { vessels: slots });
        silently(() => journal.setState({ world, actions: st.actions }));
      } catch {
        return false;
      }
      const side = st.side ?? {};
      gas = side.gas ?? {};
      seen = side.seen ?? {};
      pops = side.pops ?? {};
      releasedBy = side.releasedBy ?? {};
      bubblesSeen = Boolean(side.bubblesSeen);
      answers = st.answers ?? {};
      selected = slots.some((sl) => sl.id === st.selected) ? st.selected : slots[0].id;
      msg = null;
      fx = null;
      pendingTick = true;
      notify();
      return true;
    },
  };
}
