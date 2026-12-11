import React from "react";
import CurriculumAndOlympiadPage from "../pages/CurriculumAndOlympiadPage.jsx";
import { LITERATURE_SOURCES } from "../data/elementsEncyclopedia118.js";
import { UNT_OLYMPIAD_BANK } from "../data/referenceTablesAndCurriculum.js";
import { GRADE_PATHWAYS, FULL_LESSONS_7_TO_11 } from "../data/fullCurriculum7to11AndGames.js";

export default function CurriculumRoute({ grade, tab, completedLessons, onToggleCompleteLesson, onOpenLabProtocol, onOpenLessonGame }) {
  return (
    <CurriculumAndOlympiadPage
      key={`${grade}-${tab}`}
      curriculumModules={FULL_LESSONS_7_TO_11}
      gradePathways={GRADE_PATHWAYS}
      quizBank={UNT_OLYMPIAD_BANK}
      literatureSources={LITERATURE_SOURCES}
      initialGrade={grade}
      initialTab={tab}
      completedLessons={completedLessons}
      onToggleCompleteLesson={onToggleCompleteLesson}
      onOpenLabProtocol={onOpenLabProtocol}
      onOpenLessonGame={onOpenLessonGame}
    />
  );
}
