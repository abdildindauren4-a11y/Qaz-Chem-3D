import { describe, expect, it } from "vitest";
import {
  ROUTES,
  curriculumPath,
  gamesPath,
  labPath,
  labViewForSlug,
  pathForNavigate,
  readCurriculumParams,
  readGamesParams,
  readLabParams,
  routeIdForPath,
} from "../../src/routes/routeTable.js";

describe("маршрут кестесі", () => {
  it("7 бөлім, жолдары бірегей", () => {
    expect(ROUTES.map((r) => r.path)).toEqual(["/", "/zerthana", "/molekulalar", "/keste", "/sabaqtar", "/oiyndar", "/anyqtama"]);
    expect(new Set(ROUTES.map((r) => r.id)).size).toBe(7);
  });
  it.each(ROUTES.map((r) => [r.path, r.id]))("%s → %s", (path, id) => {
    expect(routeIdForPath(path)).toBe(id);
    expect(routeIdForPath(`${path}/`.replace("//", "/"))).toBe(id);
  });
  it("белгісіз жол → null (404)", () => {
    expect(routeIdForPath("/zhoq")).toBeNull();
    expect(routeIdForPath("/zerthana/zhoq")).toBeNull();
    expect(routeIdForPath("/zerthana/zal/artyq")).toBeNull();
  });
});

describe("зертхана көріністері", () => {
  it.each([
    ["ustel", "workbench"],
    ["reaktor", "beaker"],
    ["zal", "room"],
    ["zharyq", "lightbench"],
    [undefined, "workbench"],
    ["zhoq", null],
  ])("/zerthana/%s → %s", (slug, view) => {
    expect(labViewForSlug(slug)).toBe(view);
  });
  it("labPath ↔ readLabParams", () => {
    expect(labPath("room", { protocol: "p1" })).toBe("/zerthana/zal?protokol=p1");
    expect(labPath("beaker")).toBe("/zerthana/reaktor");
    expect(readLabParams("?protokol=p1&stansa=titr")).toEqual({ protocol: "p1", station: "titr" });
    expect(readLabParams("")).toEqual({ protocol: "", station: "" });
  });
});

describe("терең секірулер", () => {
  it("сабақтар: сынып пен қойынды", () => {
    expect(curriculumPath({ grade: "9" })).toBe("/sabaqtar?synyp=9");
    expect(curriculumPath({ tab: "unt_quiz" })).toBe("/sabaqtar?bolim=ubt");
    expect(readCurriculumParams("?synyp=9&bolim=ubt")).toEqual({ grade: "9", tab: "unt_quiz" });
    expect(readCurriculumParams("")).toEqual({ grade: "8", tab: "curriculum" });
    expect(readCurriculumParams("?synyp=99&bolim=zhoq")).toEqual({ grade: "8", tab: "curriculum" });
  });
  it("ойындар: сабақ", () => {
    expect(gamesPath({ lesson: "l7_1" })).toBe("/oiyndar?sabaq=l7_1");
    expect(readGamesParams("?sabaq=l7_1")).toEqual({ lesson: "l7_1" });
    expect(gamesPath()).toBe("/oiyndar");
  });
  it("бұрынғы onNavigate(route, subView) шақырулары", () => {
    expect(pathForNavigate("overview")).toBe("/");
    expect(pathForNavigate("lab")).toBe("/zerthana");
    expect(pathForNavigate("lab", "room")).toBe("/zerthana/zal");
    expect(pathForNavigate("lab", "beaker")).toBe("/zerthana/reaktor");
    expect(pathForNavigate("unt_quiz")).toBe("/sabaqtar?bolim=ubt");
    expect(pathForNavigate("reference")).toBe("/anyqtama");
  });
});
