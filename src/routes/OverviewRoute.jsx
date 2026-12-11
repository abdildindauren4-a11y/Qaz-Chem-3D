import React from "react";
import PlatformOverviewPage from "../pages/PlatformOverviewPage.jsx";
import { GRADE_PATHWAYS } from "../data/fullCurriculum7to11AndGames.js";

export default function OverviewRoute({ onNavigate, onOpenGrade }) {
  return <PlatformOverviewPage onNavigate={onNavigate} onOpenGrade={onOpenGrade} gradePathways={GRADE_PATHWAYS} />;
}
