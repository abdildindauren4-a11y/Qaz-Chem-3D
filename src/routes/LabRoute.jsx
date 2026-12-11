import React from "react";
import InteractiveWorkbench3D from "../components/three/InteractiveWorkbench3D.jsx";
import VirtualLabRoomPage from "../pages/VirtualLabRoomPage.jsx";
import FreeLabPanel from "../components/lab/FreeLabPanel.jsx";
import {
  LAB_REAGENTS,
  CHEMICAL_REACTIONS_DB,
  resolveReagentMixture,
  GUIDED_EXPERIMENTS_3D,
  TITRATION_SYSTEMS,
  computeTitrationCurve,
  GALVANIC_CELLS_DB,
  computeNernstPotential,
} from "../data/reactionsAndLabEngineData.js";

/* labView: "workbench" | "beaker" | "room" (URL: /zerthana/:korinis) */
export default function LabRoute({ labView, protocolId, stationId, onSwitchView }) {
  if (labView !== "room") {
    return (
      <>
        <InteractiveWorkbench3D
          key={labView}
          initialStudioMode={labView === "beaker" ? "beaker" : "bench"}
          onSwitchToFullRoom={() => onSwitchView("room")}
        />
        {/* S2: тақтадағы еркін тәжірибе (Zn + HCl). 3D логикасы өзгермейді */}
        {labView === "workbench" && <FreeLabPanel />}
      </>
    );
  }
  return (
    <VirtualLabRoomPage
      key={protocolId || stationId || "default-lab"}
      reagents={LAB_REAGENTS}
      reactionsDb={CHEMICAL_REACTIONS_DB}
      resolveMixture={resolveReagentMixture}
      guidedExperiments={GUIDED_EXPERIMENTS_3D}
      titrationSystems={TITRATION_SYSTEMS}
      computeTitration={computeTitrationCurve}
      galvanicCells={GALVANIC_CELLS_DB}
      computeNernst={computeNernstPotential}
      initialProtocolId={protocolId}
      initialStation={stationId}
      onSwitchToWorkbench={() => onSwitchView("workbench")}
    />
  );
}
