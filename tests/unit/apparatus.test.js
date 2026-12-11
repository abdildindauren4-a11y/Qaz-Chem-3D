import { describe, expect, it } from "vitest";
import { APPARATUS_EXPERIMENTS, checkQuiz, simulateExperiment } from "../../scripts/apparatusSim.mjs";

describe("аспап-тәжірибелер (3D-сіз)", () => {
  it("36 тәжірибе бар", () => {
    expect(APPARATUS_EXPERIMENTS).toHaveLength(36);
  });
  for (const mode of ["auto", "manual"]) {
    describe(mode === "auto" ? "көрсетілім" : "өзім істеймін", () => {
      it.each(APPARATUS_EXPERIMENTS.map((e) => [e.id, e]))("%s аяғына дейін жетеді", (_id, e) => {
        expect(simulateExperiment(e, mode)).toEqual([]);
      });
    });
  }
  it("тексеру сұрақтарының жауаптары дұрыс", () => {
    expect(checkQuiz()).toEqual([]);
  });
});
