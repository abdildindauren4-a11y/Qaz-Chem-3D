import React from "react";
import PeriodicEncyclopediaPage from "../pages/PeriodicEncyclopediaPage.jsx";
import { ELEMENTS_118, LITERATURE_SOURCES } from "../data/elementsEncyclopedia118.js";
import { ISOTOPES_BY_Z, NIST_SPECTRA_BY_Z } from "../data/isotopesAndSpectra118.js";

export default function PeriodicRoute() {
  return (
    <PeriodicEncyclopediaPage
      elements={ELEMENTS_118}
      isotopesByZ={ISOTOPES_BY_Z}
      spectraByZ={NIST_SPECTRA_BY_Z}
      literatureSources={LITERATURE_SOURCES}
    />
  );
}
