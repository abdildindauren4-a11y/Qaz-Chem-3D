// QazChem 3D — Full-Bleed 16:9 Image-Slide PowerPoint (.pptx) Exporter (All 32 Topics × 10 Image Slides)

async function fetchImageAsDataUri(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadLessonPptx(deck) {
  if (!deck || !Array.isArray(deck.slides)) return;
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();

  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 inches (exact 16:9)
  pptx.author = "QazChem 3D Platform";
  pptx.subject = `${deck.grade}-сынып химия сурет-слайд презентациясы`;
  pptx.title = deck.title_kk;

  for (const s of deck.slides) {
    const slide = pptx.addSlide();
    const imgUrl = `/slides_img/${deck.lesson_id}/slide_${String(s.slide_no).padStart(2, "0")}.jpg`;
    const dataUri = await fetchImageAsDataUri(imgUrl);

    if (dataUri) {
      slide.addImage({
        data: dataUri,
        x: 0,
        y: 0,
        w: 13.333,
        h: 7.5,
      });
    } else {
      slide.background = { color: "F8FAFC" };
      slide.addText(s.title || "", {
        x: 0.8, y: 1.2, w: 11.7, h: 1.5,
        fontSize: 28, bold: true, color: "0F172A", fontFace: "Arial",
      });
    }

    if (s.speaker_notes) {
      slide.addNotes(s.speaker_notes);
    }
  }

  const safeName = `QazChem_${deck.grade}_synyp_${deck.lesson_id}_10_slides.pptx`;
  await pptx.writeFile({ fileName: safeName });
}
