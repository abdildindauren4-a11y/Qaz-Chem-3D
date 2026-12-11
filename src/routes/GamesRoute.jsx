import React from "react";
import SmartboardGameArenaPage from "../pages/SmartboardGameArenaPage.jsx";
import { FULL_LESSONS_7_TO_11, JEOPARDY_BOARDS_BY_GRADE } from "../data/fullCurriculum7to11AndGames.js";

export default function GamesRoute({ lessonId, onEarnXp }) {
  return (
    <SmartboardGameArenaPage
      key={lessonId || "default-arena"}
      lessons={FULL_LESSONS_7_TO_11}
      jeopardyByGrade={JEOPARDY_BOARDS_BY_GRADE}
      initialLessonId={lessonId}
      onEarnXp={onEarnXp}
    />
  );
}
