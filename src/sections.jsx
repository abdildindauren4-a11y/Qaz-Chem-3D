import React, {lazy} from "react";
import {MOLECULES_3D_CATALOG} from "./data/moleculesAndCrystalsData.js";

// Load each workspace together with its data, sharing the module cache with search.
const elements = () => import("./data/elementsEncyclopedia118.js");
const lessons = () => import("./data/fullCurriculum7to11AndGames.js");
const tables = () => import("./data/referenceTablesAndCurriculum.js");

export const sections = {
  lab: lazy(() => import("./components/three/InteractiveWorkbench3D.jsx")),
  room: lazy(async () => {
    const [{default: Room}, d] = await Promise.all([
      import("./pages/VirtualLabRoomPage.jsx"), import("./data/reactionsAndLabEngineData.js")
    ]);
    return {default: props => <Room {...props}
      reagents={d.LAB_REAGENTS} reactionsDb={d.CHEMICAL_REACTIONS_DB}
      resolveMixture={d.resolveReagentMixture} guidedExperiments={d.GUIDED_EXPERIMENTS_3D}
      titrationSystems={d.TITRATION_SYSTEMS} computeTitration={d.computeTitrationCurve}
      galvanicCells={d.GALVANIC_CELLS_DB} computeNernst={d.computeNernstPotential} />};
  }),
  molecules: lazy(async () => {
    const {default: Studio} = await import("./components/three/Molecule3DStudio.jsx");
    return {default: props => <Studio {...props} molecules={MOLECULES_3D_CATALOG}/>};
  }),
  periodic: lazy(async () => {
    const [{default: Table}, e, d] = await Promise.all([
      import("./pages/PeriodicEncyclopediaPage.jsx"),elements(),import("./data/isotopesAndSpectra118.js")
    ]);
    return {default: props => <Table {...props} elements={e.ELEMENTS_118} literatureSources={e.LITERATURE_SOURCES}
      isotopesByZ={d.ISOTOPES_BY_Z} spectraByZ={d.NIST_SPECTRA_BY_Z}/>};
  }),
  curriculum: lazy(async () => {
    const [{default: Course}, d, e, t] = await Promise.all([
      import("./pages/CurriculumAndOlympiadPage.jsx"),lessons(),elements(),tables()
    ]);
    return {default: props => <Course {...props} curriculumModules={d.FULL_LESSONS_7_TO_11}
      gradePathways={d.GRADE_PATHWAYS} quizBank={t.UNT_OLYMPIAD_BANK} literatureSources={e.LITERATURE_SOURCES}/>};
  }),
  games: lazy(async () => {
    const [{default: Games}, d] = await Promise.all([import("./pages/SmartboardGameArenaPage.jsx"), lessons()]);
    return {default: props => <Games {...props} lessons={d.FULL_LESSONS_7_TO_11} jeopardyByGrade={d.JEOPARDY_BOARDS_BY_GRADE}/>};
  }),
  reference: lazy(async () => {
    const [{default: Reference}, d, e] = await Promise.all([import("./pages/ReferenceAndCalculatorsPage.jsx"),tables(),elements()]);
    return {default: props => <Reference {...props} elementsBySymbol={e.ELEMENTS_BY_SYMBOL}
      solubilityTable={d.SOLUBILITY_TABLE} electrochemSeries={d.ELECTROCHEMICAL_SERIES} indicators={d.ACID_BASE_INDICATORS}/>};
  }),
};
