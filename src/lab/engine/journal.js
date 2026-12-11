// Журнал: zustand (vanilla) + immer. Әр әрекет журналға жазылады және күйге қолданылады.
// replay(actions) сол әрекеттерді таза күйге қайта қолданады — нәтиже тірі күйге тең.

import { createStore } from "zustand/vanilla";
import { immer } from "zustand/middleware/immer";
import { produce } from "immer";
import { applyAction, createWorldState } from "./world.js";

export function replayWorld(actions, opts) {
  return produce(createWorldState(opts), (draft) => {
    for (const a of actions) applyAction(draft, a);
  });
}

export function createLabJournal(opts = {}) {
  return createStore(
    immer((set, get) => ({
      world: createWorldState(opts),
      actions: [],
      dispatch(action) {
        set((s) => {
          applyAction(s.world, action);
          s.actions.push(action);
        });
      },
      tick(dt) {
        get().dispatch({ type: "tick", dt });
      },
      // Соңғы оқушы әрекетін (tick емес) алып тастап, қалғанын қайта ойнату
      undo() {
        const acts = get().actions;
        const i = acts.findLastIndex((a) => a.type !== "tick");
        if (i < 0) return;
        const kept = [...acts.slice(0, i), ...acts.slice(i + 1)];
        set((s) => {
          s.world = replayWorld(kept, opts);
          s.actions = kept;
        });
      },
      reset() {
        set((s) => {
          s.world = createWorldState(opts);
          s.actions = [];
        });
      },
      serialize() {
        return JSON.stringify({ opts, actions: get().actions });
      },
    })),
  );
}
