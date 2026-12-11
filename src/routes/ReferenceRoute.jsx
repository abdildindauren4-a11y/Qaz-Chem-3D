import React from "react";
import ReferenceAndCalculatorsPage from "../pages/ReferenceAndCalculatorsPage.jsx";
import { ELEMENTS_BY_SYMBOL } from "../data/elementsEncyclopedia118.js";
import { SOLUBILITY_TABLE, ELECTROCHEMICAL_SERIES, ACID_BASE_INDICATORS } from "../data/referenceTablesAndCurriculum.js";

export default function ReferenceRoute() {
  return (
    <ReferenceAndCalculatorsPage
      elementsBySymbol={ELEMENTS_BY_SYMBOL}
      solubilityTable={SOLUBILITY_TABLE}
      electrochemSeries={ELECTROCHEMICAL_SERIES}
      indicators={ACID_BASE_INDICATORS}
    />
  );
}
