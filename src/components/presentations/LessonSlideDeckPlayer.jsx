import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FlaskConical,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { downloadLessonPptx } from "../../engines/pptxExportEngine.js";

const SHORT_SLIDE_LABELS = [
  "01 · Мұқаба",
  "02 · Сұрақ & Термин",
  "03 · Теория & Схема",
  "04 · Салыстыру",
  "05 · Механизм",
  "06 · Формулалар",
  "07 · Тәжірибе",
  "08 · Есеп талдау",
  "09 · Қазақстан",
  "10 · Бекіту & Кітап",
];

export default function LessonSlideDeckPlayer({ deck, onOpenLabProtocol }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const stageRef = useRef(null);

  useEffect(() => {
    setSlideIdx(0);
  }, [deck?.lesson_id]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight") setSlideIdx((i) => Math.min((deck?.slides?.length || 10) - 1, i + 1));
      if (e.key === "ArrowLeft") setSlideIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deck]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  if (!deck || !Array.isArray(deck.slides) || deck.slides.length === 0) return null;

  const total = deck.slides.length;
  const s = deck.slides[slideIdx] || deck.slides[0];
  const activeImgUrl = `/slides_img/${deck.lesson_id}/slide_${String(s.slide_no).padStart(2, "0")}.jpg`;

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleDownloadPptx = async () => {
    try {
      setDownloading(true);
      await downloadLessonPptx(deck);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      ref={stageRef}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        backgroundColor: isFullscreen ? "#0b1120" : undefined,
        padding: isFullscreen ? "18px 28px" : undefined,
        overflowY: isFullscreen ? "auto" : undefined,
      }}
    >
      {/* 1. Compact Slide Deck Control Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span className="tag-badge teal chem-mono" style={{ fontSize: "0.82rem", padding: "5px 12px" }}>
            СУРЕТ-СЛАЙД {String(s.slide_no).padStart(2, "0")} / {total}
          </span>
          <span style={{ fontSize: "0.86rem", fontWeight: 600, color: isFullscreen ? "#cbd5e1" : "var(--ink-secondary)" }}>
            {SHORT_SLIDE_LABELS[slideIdx] || s.title}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {s.slide_no === 7 && onOpenLabProtocol && (
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: "8px 13px", fontSize: "0.82rem" }}
              onClick={() => onOpenLabProtocol(s.linked_lab_id)}
            >
              <FlaskConical size={15} />
              3D Зертханада көрсету
            </button>
          )}
          <a
            href={activeImgUrl}
            download={`${deck.lesson_id}_slide_${String(s.slide_no).padStart(2, "0")}.jpg`}
            className="btn-secondary"
            style={{ padding: "8px 13px", fontSize: "0.82rem", textDecoration: "none" }}
          >
            <ImageIcon size={15} />
            Слайд суреті (JPG)
          </a>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: "8px 14px", fontSize: "0.82rem" }}
            disabled={downloading}
            onClick={handleDownloadPptx}
          >
            <Download size={15} />
            {downloading ? "PPTX жиналуда..." : "PPTX жүктеу (10 слайд)"}
          </button>
          <button
            type="button"
            className="btn-primary"
            style={{ padding: "8px 15px", fontSize: "0.82rem" }}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            {isFullscreen ? "Шығу" : "Слайд-шоу (Толық экран)"}
          </button>
        </div>
      </div>

      {/* 2. Full-Bleed 16:9 High-Resolution Image Slide Stage */}
      <div
        className="ratio-16x9"
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: "16 / 9",
          maxHeight: isFullscreen ? "78vh" : undefined,
          margin: "0 auto",
          borderRadius: "16px",
          overflow: "hidden",
          border: "1.5px solid var(--border-strong)",
          boxShadow: "0 16px 36px -10px rgba(15, 23, 42, 0.18)",
          backgroundColor: "#f8fafc",
        }}
      >
        <img
          key={activeImgUrl}
          src={activeImgUrl}
          alt={`${deck.title_kk} — Слайд ${s.slide_no}`}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            display: "block",
            backgroundColor: "#f4f8fb",
          }}
        />

        {/* Subtle Left / Right Click Hotzones on Slide Edges */}
        {slideIdx > 0 && (
          <button
            type="button"
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            aria-label="Алдыңғы слайд"
            style={{
              position: "absolute",
              left: "12px",
              top: "50%",
              transform: "translateY(-50%)",
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              border: "1px solid rgba(15,23,42,0.15)",
              backgroundColor: "rgba(255,255,255,0.88)",
              color: "#0f172a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
            }}
          >
            <ArrowLeft size={18} />
          </button>
        )}

        {slideIdx < total - 1 && (
          <button
            type="button"
            onClick={() => setSlideIdx((i) => Math.min(total - 1, i + 1))}
            aria-label="Келесі слайд"
            style={{
              position: "absolute",
              right: "12px",
              top: "50%",
              transform: "translateY(-50%)",
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              border: "1px solid rgba(15,23,42,0.15)",
              backgroundColor: "rgba(255,255,255,0.88)",
              color: "#0f172a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
            }}
          >
            <ArrowRight size={18} />
          </button>
        )}
      </div>

      {/* 3. Visual 10-Slide Miniature Image Filmstrip (PowerPoint / Keynote Thumbnail Rail) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(10, minmax(84px, 1fr))",
          gap: "8px",
          overflowX: "auto",
          paddingBottom: "4px",
        }}
      >
        {deck.slides.map((sl, idx) => {
          const active = idx === slideIdx;
          const thumbUrl = `/slides_img/${deck.lesson_id}/slide_${String(sl.slide_no).padStart(2, "0")}.jpg`;
          return (
            <button
              key={sl.slide_no}
              type="button"
              onClick={() => setSlideIdx(idx)}
              style={{
                padding: "4px",
                borderRadius: "10px",
                border: `2px solid ${active ? "var(--accent-primary)" : "var(--border-subtle)"}`,
                backgroundColor: active ? "var(--accent-primary-soft)" : "var(--bg-surface)",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                textAlign: "left",
                minWidth: 0,
              }}
            >
              <img
                src={thumbUrl}
                alt={`Слайд ${sl.slide_no}`}
                loading="lazy"
                style={{
                  width: "100%",
                  aspectRatio: "16 / 9",
                  objectFit: "cover",
                  borderRadius: "6px",
                  display: "block",
                  border: "1px solid var(--border-subtle)",
                }}
              />
              <div
                style={{
                  fontSize: "0.66rem",
                  fontWeight: 700,
                  color: active ? "var(--accent-primary)" : "var(--ink-secondary)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  padding: "0 2px",
                }}
              >
                {SHORT_SLIDE_LABELS[idx] || `Слайд ${sl.slide_no}`}
              </div>
            </button>
          );
        })}
      </div>

      {/* 4. Teacher Speaker Notes Strip */}
      {s.speaker_notes && !isFullscreen && (
        <div
          style={{
            padding: "11px 16px",
            borderRadius: "10px",
            backgroundColor: "var(--bg-input)",
            border: "1px solid var(--border-subtle)",
            fontSize: "0.84rem",
            color: "var(--ink-secondary)",
          }}
        >
          <strong style={{ color: "var(--ink-primary)" }}>Мұғалімге әдістемелік ескертпе: </strong>
          {s.speaker_notes}
        </div>
      )}
    </div>
  );
}
