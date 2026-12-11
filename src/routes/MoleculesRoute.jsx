import React from "react";
import Molecule3DStudio from "../components/three/Molecule3DStudio.jsx";
import { MOLECULES_3D_CATALOG } from "../data/moleculesAndCrystalsData.js";

export default function MoleculesRoute() {
  return <Molecule3DStudio molecules={MOLECULES_3D_CATALOG} />;
}
