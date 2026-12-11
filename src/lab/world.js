// Зертхана әлемі: барлық өзгеріс тек әрекет (action) арқылы жүреді.
// Әрекеттер уақытымен сақталады → журнал, «Болдырмау» және replay (детерминизм) мүмкін.

import { findNoReaction, findReaction, gasVolume_mL, limitingReagent, react } from "./chemistry.js";
import { addSolid, addSolution, createVessel, freeSpace_mL, molOf, pH } from "./vessel.js";
import { substance } from "./substances.js";

const SUBSTEP = 0.05; // с
const COOLING = 0.003; // 1/с — бөлме ауасына суу (Ньютон заңы)

const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

export function createLabWorld({ ambientC = 25, vessels = [{ id: "flask", name_kk: "Колба", capacity_mL: 250 }] } = {}) {
  const state = {
    t: 0,
    ambientC,
    vessels: Object.fromEntries(vessels.map((v) => [v.id, createVessel({ ...v, T: ambientC })])),
    gas: {}, // жиналған газ, моль (газ өлшегіш цилиндрде)
    solidStart: {},
    active: {}, // ыдыс бойынша жүріп жатқан реакция id
  };
  const events = [];
  const actions = [];
  const emit = (kind, text_kk, extra = {}) => events.push({ t: round(state.t, 2), kind, text_kk, ...extra });

  function vessel(id) {
    const v = state.vessels[id];
    if (!v) throw new Error(`Ыдыс жоқ: ${id}`);
    return v;
  }

  function checkStart(v) {
    const rxn = findReaction(v);
    if (rxn && state.active[v.id] !== rxn.id) {
      state.active[v.id] = rxn.id;
      state.solidStart.Zn = molOf(v, "Zn");
      emit("reaction", `Реакция басталды: ${rxn.equation}. Мырыш бетінен H₂ көпіршіктері шығады.`, { rxn: rxn.id });
      return;
    }
    const none = findNoReaction(v);
    if (!rxn && none) emit("info", `Реакция жүрмейді. ${none.reason_kk}`);
  }

  function dispatch(action) {
    const v = vessel(action.vessel ?? "flask");
    if (action.type === "addSolid") {
      const s = substance(action.id);
      if (!(action.g > 0)) return reject(action, "Массасы нөлден үлкен болуы керек.");
      if (action.g / s.density > freeSpace_mL(v)) return reject(action, `${v.name_kk} сыймайды.`);
      addSolid(v, action.id, action.g, state.ambientC);
      emit("action", `${v.name_kk}: ${round(action.g, 3)} г ${s.display} салынды.`);
    } else if (action.type === "addSolution") {
      const s = substance(action.id);
      if (!(action.mL > 0)) return reject(action, "Көлемі нөлден үлкен болуы керек.");
      if (action.mL > freeSpace_mL(v) + 1e-9) return reject(action, `${v.name_kk} толып кетеді: бос орын ${round(freeSpace_mL(v), 1)} мл.`);
      addSolution(v, action.id, action.molarity ?? 0, action.mL, state.ambientC);
      const what = action.id === "H2O" ? "су" : `${action.molarity} М ${s.display}`;
      emit("action", `${v.name_kk}: ${round(action.mL, 1)} мл ${what} құйылды.`);
    } else {
      return reject(action, `Белгісіз әрекет: ${action.type}`);
    }
    actions.push({ ...action, t: round(state.t, 3) });
    checkStart(v);
    return true;
  }

  function reject(action, text_kk) {
    emit("warning", text_kk, { rejected: action.type });
    return false;
  }

  function stepOnce(dt) {
    state.t += dt;
    for (const v of Object.values(state.vessels)) {
      const { gas, rxn } = react(v, dt, state);
      for (const [id, mol] of Object.entries(gas)) state.gas[id] = (state.gas[id] ?? 0) + mol;
      v.T += (state.ambientC - v.T) * COOLING * dt;
      if (state.active[v.id] && (!rxn || !findReaction(v))) {
        const stopped = state.active[v.id];
        delete state.active[v.id];
        if (stopped) {
          const used = molOf(v, "Zn") > 0 ? "HCl" : "Zn";
          emit("reaction", `Реакция тоқтады: ${used === "Zn" ? "мырыш" : "тұз қышқылы"} толық жұмсалды (шектеуші реагент — ${used}).`, { limiting: used });
        }
      }
    }
  }

  function step(dt) {
    let left = dt;
    while (left > 1e-9) {
      const h = Math.min(SUBSTEP, left);
      stepOnce(h);
      left -= h;
    }
  }

  function readings(vesselId = "flask") {
    const v = vessel(vesselId);
    const rxn = findReaction(v);
    const lim = rxn ? limitingReagent(rxn, v) : null;
    const nH2 = state.gas.H2 ?? 0;
    return {
      t: round(state.t, 1),
      T: round(v.T, 2),
      pH: pH(v) == null ? null : round(pH(v), 2),
      liquid_mL: round(v.liquid_mL, 1),
      H2_mol: nH2,
      H2_mL: round(gasVolume_mL(nH2, state.ambientC), 1),
      reacting: Boolean(rxn),
      limiting: lim?.id ?? null,
      contents: Object.entries(v.contents).map(([id, mol]) => {
        const s = substance(id);
        return { id, display: s.display, name_kk: s.name_kk, phase: s.phase, mol, g: mol * s.M };
      }),
    };
  }

  return {
    state,
    events,
    actions,
    dispatch,
    step,
    readings,
    serialize: () => JSON.stringify({ ambientC: state.ambientC, actions }),
  };
}

// Әрекеттер тізімін қайта ойнату: әр әрекет өз уақытында, соңында untilT-ге дейін
export function replay(actions, { untilT, ...opts } = {}) {
  const w = createLabWorld(opts);
  for (const a of actions) {
    if (a.t > w.state.t) w.step(a.t - w.state.t);
    const { t: _t, ...rest } = a;
    w.dispatch(rest);
  }
  if (untilT != null && untilT > w.state.t) w.step(untilT - w.state.t);
  return w;
}
