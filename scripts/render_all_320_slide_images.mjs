import { chromium } from "/home/antigravity/sketch-to-3d/node_modules/playwright/index.mjs";
import fs from "node:fs";
import path from "node:path";
import { PRESENTATIONS_BY_LESSON_ID } from "../src/data/lessonPresentations320.js";

const OUT_BASE = "/home/antigravity/chemlab_3d/public/slides_img";
const SERVER_URL = "http://localhost:5173";

const esc = (s) =>
  String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const ACCENTS = ["#0d9488", "#2563eb", "#d97706", "#e11d48", "#059669"];

function buildSlideInnerHtml(deck, s) {
  const pillText = `${deck.grade}-СЫНЫП · БӨЛІМ ${deck.unit_code} · СЛАЙД ${String(s.slide_no).padStart(2, "0")}/10`;
  const footerBook = (deck.books && deck.books[0]) ? deck.books[0] : "Оспанова М.Қ. Химия оқулығы · IUPAC";
  const upperTitle = String(s.title || "").toUpperCase();

  let bodyHtml = "";

  if (s.layout === "cover") {
    const cards = (s.highlights || []).concat([s.subtitle || ""]).slice(0, 3);
    bodyHtml = `
      <div style="display:grid;grid-template-columns:1.08fr 0.92fr;gap:34px;align-items:center;height:100%;">
        <div style="display:flex;flex-direction:column;gap:20px;">
          ${cards
            .map(
              (txt, i) => `
            <div style="background:#ffffff;border-radius:20px;padding:22px 26px;box-shadow:0 10px 26px rgba(15,23,42,0.06);border:1.5px solid #e2e8f0;display:flex;align-items:center;gap:20px;">
              <div style="width:56px;height:56px;border-radius:16px;background:${ACCENTS[i % ACCENTS.length]};color:#fff;font-family:'Rubik',sans-serif;font-size:24px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                0${i + 1}
              </div>
              <div style="font-size:21px;font-weight:600;color:#1e293b;line-height:1.4;">${esc(txt)}</div>
            </div>`
            )
            .join("")}
        </div>
        <div style="height:520px;border-radius:26px;overflow:hidden;border:4px solid #ffffff;box-shadow:0 18px 40px rgba(15,23,42,0.14);background:#0f172a;">
          <img src="${esc(s.hero_img)}" style="width:100%;height:100%;object-fit:cover;display:block;" />
        </div>
      </div>`;
  } else if (s.layout === "hook_objectives") {
    const glos = (s.glossary || []).slice(0, 4);
    bodyHtml = `
      <div style="display:flex;flex-direction:column;gap:24px;height:100%;justify-content:space-between;">
        <div style="background:linear-gradient(90deg,#fffbeb 0%,#fef3c7 100%);border:2px solid #f59e0b;border-radius:20px;padding:22px 28px;box-shadow:0 8px 20px rgba(245,158,11,0.08);">
          <div style="font-size:16px;font-weight:800;color:#b45309;letter-spacing:0.05em;margin-bottom:6px;">ЗЕРТТЕУ СҰРАҒЫ ЖӘНЕ ҒЫЛЫМИ ЖАУАП</div>
          <div style="font-size:22px;font-weight:700;color:#0f172a;line-height:1.35;">${esc(s.hook_question)}</div>
          <div style="font-size:19px;color:#334155;margin-top:10px;line-height:1.42;"><strong style="color:#059669;">Жауабы:</strong> ${esc(s.hook_answer)}</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:20px;flex:1;">
          ${glos
            .map(
              (g, idx) => `
            <div style="background:#ffffff;border-radius:20px;padding:24px 22px;border:1.5px solid #e2e8f0;border-top:6px solid ${ACCENTS[idx % ACCENTS.length]};box-shadow:0 10px 24px rgba(15,23,42,0.05);display:flex;flex-direction:column;justify-content:space-between;">
              <div>
                <div style="display:inline-block;padding:5px 12px;border-radius:999px;background:#f1f5f9;color:${ACCENTS[idx % ACCENTS.length]};font-family:'JetBrains Mono',monospace;font-size:14px;font-weight:700;margin-bottom:12px;">ТЕРМИН 0${idx + 1}</div>
                <div style="font-family:'Rubik',sans-serif;font-size:23px;font-weight:700;color:#0f172a;line-height:1.25;">${esc(g.term)}</div>
              </div>
              <div style="font-size:18px;color:#475569;line-height:1.45;margin-top:12px;">${esc(g.def)}</div>
            </div>`
            )
            .join("")}
        </div>
      </div>`;
  } else if (s.layout === "theory_diagram") {
    const pts = (s.points || []).slice(0, 3);
    bodyHtml = `
      <div style="display:grid;grid-template-columns:0.96fr 1.04fr;gap:28px;align-items:center;height:100%;">
        <div style="display:flex;flex-direction:column;gap:16px;">
          ${pts
            .map(
              (pt, i) => `
            <div style="background:#ffffff;border-radius:18px;padding:18px 22px;border:1.5px solid #e2e8f0;border-left:7px solid ${ACCENTS[i % ACCENTS.length]};box-shadow:0 8px 22px rgba(15,23,42,0.05);">
              <div style="font-family:'Rubik',sans-serif;font-size:21px;font-weight:700;color:#0f172a;margin-bottom:6px;">${i + 1}. ${esc(pt.heading)}</div>
              <div style="font-size:17.5px;color:#334155;line-height:1.45;">${esc(pt.body)}</div>
            </div>`
            )
            .join("")}
        </div>
        <div style="background:#ffffff;border-radius:22px;padding:14px;border:2px solid #cbd5e1;box-shadow:0 14px 32px rgba(15,23,42,0.08);">
          <img src="${esc(s.diagram_url)}" style="width:100%;height:auto;display:block;" />
        </div>
      </div>`;
  } else if (s.layout === "comparison_table") {
    bodyHtml = `
      <div style="display:flex;flex-direction:column;justify-content:space-between;gap:20px;height:100%;">
        <div style="background:#ffffff;border-radius:20px;overflow:hidden;border:2px solid #cbd5e1;box-shadow:0 12px 28px rgba(15,23,42,0.06);">
          <table style="width:100%;border-collapse:collapse;font-size:19px;">
            <thead>
              <tr style="background:linear-gradient(90deg,#0d9488 0%,#0284c7 100%);color:#ffffff;">
                ${(s.headers || [])
                  .map((h) => `<th style="padding:18px 20px;text-align:left;font-family:'Rubik',sans-serif;font-weight:700;">${esc(h)}</th>`)
                  .join("")}
              </tr>
            </thead>
            <tbody>
              ${(s.rows || [])
                .map(
                  (row, rIdx) => `
                <tr style="background:${rIdx % 2 === 0 ? "#ffffff" : "#f8fafc"};border-top:1.5px solid #e2e8f0;">
                  ${row
                    .map(
                      (cell, cIdx) => `
                    <td style="padding:17px 20px;color:${cIdx === 0 ? "#0f172a" : "#334155"};font-weight:${cIdx === 0 ? "700" : "500"};line-height:1.38;">${esc(cell)}</td>`
                    )
                    .join("")}
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
        <div style="background:#f0fdfa;border:2px solid #14b8a6;border-radius:16px;padding:16px 24px;font-size:19px;color:#0f172a;">
          <strong style="color:#0d9488;">Түйінді заңдылық:</strong> ${esc(s.takeaway)}
        </div>
      </div>`;
  } else if (s.layout === "process_flow") {
    bodyHtml = `
      <div style="display:grid;grid-template-columns:1.25fr 0.75fr;gap:28px;align-items:stretch;height:100%;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;">
          ${(s.steps || [])
            .map(
              (st, idx) => `
            <div style="background:#ffffff;border-radius:20px;padding:22px 24px;border:2px solid #e2e8f0;border-top:6px solid ${ACCENTS[idx % ACCENTS.length]};box-shadow:0 10px 24px rgba(15,23,42,0.05);display:flex;flex-direction:column;gap:10px;">
              <div style="font-family:'Rubik',sans-serif;font-size:21px;font-weight:800;color:${ACCENTS[idx % ACCENTS.length]};">${esc(st.stage)}</div>
              <div style="font-size:18.5px;color:#334155;line-height:1.48;">${esc(st.detail)}</div>
            </div>`
            )
            .join("")}
        </div>
        <div style="border-radius:24px;overflow:hidden;border:3px solid #ffffff;box-shadow:0 14px 32px rgba(15,23,42,0.12);">
          <img src="${esc(s.side_img)}" style="width:100%;height:100%;object-fit:cover;display:block;" />
        </div>
      </div>`;
  } else if (s.layout === "formulas_laws") {
    bodyHtml = `
      <div style="display:grid;grid-template-columns:0.98fr 1.02fr;gap:28px;align-items:center;height:100%;">
        <div style="display:flex;flex-direction:column;gap:16px;">
          ${(s.formulas || [])
            .slice(0, 3)
            .map(
              (fm, idx) => `
            <div style="background:#ffffff;border-radius:20px;padding:20px 24px;border:2px solid ${ACCENTS[idx % ACCENTS.length]};box-shadow:0 10px 24px rgba(15,23,42,0.06);">
              <div style="font-family:'JetBrains Mono',monospace;font-size:24px;font-weight:800;color:${ACCENTS[idx % ACCENTS.length]};">${esc(fm.latex_or_text)}</div>
              <div style="font-size:18px;color:#475569;margin-top:6px;font-weight:600;">${esc(fm.meaning_kk)}</div>
            </div>`
            )
            .join("")}
          ${(s.laws || [])
            .slice(0, 1)
            .map(
              (lw) => `
            <div style="background:#fffbeb;border-left:6px solid #d97706;border-radius:14px;padding:16px 20px;font-size:17.5px;color:#1e293b;line-height:1.44;">
              ${esc(lw)}
            </div>`
            )
            .join("")}
        </div>
        <div style="background:#ffffff;border-radius:22px;padding:14px;border:2px solid #cbd5e1;box-shadow:0 14px 32px rgba(15,23,42,0.08);">
          <img src="${esc(s.diagram_url)}" style="width:100%;height:auto;display:block;" />
        </div>
      </div>`;
  } else if (s.layout === "lab_protocol") {
    bodyHtml = `
      <div style="display:grid;grid-template-columns:1.15fr 0.85fr;gap:28px;align-items:stretch;height:100%;">
        <div style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
          <div style="background:#ffffff;border-radius:18px;padding:18px 22px;border:1.5px solid #cbd5e1;">
            <div style="font-size:14px;font-weight:800;color:#0d9488;letter-spacing:0.05em;">РЕАКТИВТЕР МЕН ҚҰРАЛ-ЖАБДЫҚТАР</div>
            <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:4px;">${esc(s.reagents)}</div>
          </div>
          <div style="background:#eff6ff;border-radius:18px;padding:18px 22px;border:2px solid #3b82f6;">
            <div style="font-size:14px;font-weight:800;color:#1d4ed8;letter-spacing:0.05em;">ТЕҢЕСТІРІЛГЕН ХИМИЯЛЫҚ ТЕҢДЕУ</div>
            <div style="font-family:'JetBrains Mono',monospace;font-size:21px;font-weight:800;color:#0f172a;margin-top:6px;">${esc(s.equation)}</div>
          </div>
          <div style="background:#ffffff;border-radius:18px;padding:18px 22px;border:1.5px solid #cbd5e1;">
            <div style="font-size:14px;font-weight:800;color:#059669;letter-spacing:0.05em;">АНАЛИТИКАЛЫҚ БАҚЫЛАУ БЕЛГІСІ</div>
            <div style="font-size:19px;color:#334155;margin-top:4px;line-height:1.42;">${esc(s.observation)}</div>
          </div>
          <div style="background:#fff1f2;border-radius:18px;padding:16px 22px;border:2px solid #fb7185;font-size:18px;font-weight:600;color:#9f1239;">
            ⚠ Қауіпсіздік техникасы: ${esc(s.safety)}
          </div>
        </div>
        <div style="border-radius:24px;overflow:hidden;border:4px solid #ffffff;box-shadow:0 16px 36px rgba(15,23,42,0.14);">
          <img src="${esc(s.lab_img)}" style="width:100%;height:100%;object-fit:cover;display:block;" />
        </div>
      </div>`;
  } else if (s.layout === "worked_problem") {
    bodyHtml = `
      <div style="display:grid;grid-template-columns:0.9fr 1.1fr;gap:28px;align-items:stretch;height:100%;">
        <div style="background:#ffffff;border-radius:22px;padding:26px;border:2px solid #cbd5e1;box-shadow:0 10px 26px rgba(15,23,42,0.05);display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <span style="display:inline-block;padding:6px 16px;border-radius:999px;background:#fef3c7;color:#b45309;font-weight:800;font-size:15px;margin-bottom:14px;">ЕСЕП ШАРТЫ</span>
            <div style="font-size:21px;font-weight:700;color:#0f172a;line-height:1.48;">${esc(s.problem)}</div>
          </div>
          <div style="background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:16px;padding:18px 20px;margin-top:18px;">
            <div style="font-size:14px;font-weight:800;color:#0d9488;">БЕРІЛГЕНІ:</div>
            <div style="font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:700;color:#0f172a;margin-top:4px;">${esc(s.given || "Стандартты жағдай (298 K)")}</div>
          </div>
        </div>
        <div style="background:#ffffff;border-radius:22px;padding:26px;border:2px solid #cbd5e1;box-shadow:0 10px 26px rgba(15,23,42,0.05);display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="font-size:16px;font-weight:800;color:#2563eb;letter-spacing:0.05em;margin-bottom:14px;">ҚАДАМДЫҚ ШЕШУ АЛГОРИТМІ</div>
            <div style="display:flex;flex-direction:column;gap:14px;">
              ${(s.steps || [])
                .map(
                  (st, idx) => `
                <div style="display:flex;gap:14px;align-items:flex-start;background:#f8fafc;padding:14px 16px;border-radius:14px;border-left:5px solid #2563eb;">
                  <span style="font-family:'JetBrains Mono',monospace;font-size:19px;font-weight:800;color:#2563eb;">0${idx + 1}.</span>
                  <span style="font-size:19px;color:#1e293b;line-height:1.42;">${esc(st)}</span>
                </div>`
                )
                .join("")}
            </div>
          </div>
          <div style="background:#ecfdf5;border:2.5px solid #059669;border-radius:16px;padding:18px 22px;font-family:'JetBrains Mono',monospace;font-size:22px;font-weight:800;color:#047857;">
            ✓ Жауабы: ${esc(s.answer)}
          </div>
        </div>
      </div>`;
  } else if (s.layout === "kazakhstan_industry") {
    bodyHtml = `
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;align-items:stretch;height:100%;">
        ${(s.cards || [])
          .map(
            (c, idx) => `
          <div style="background:#ffffff;border-radius:22px;padding:28px 26px;border:2px solid #e2e8f0;border-top:8px solid ${ACCENTS[idx % ACCENTS.length]};box-shadow:0 12px 28px rgba(15,23,42,0.06);display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div style="width:52px;height:52px;border-radius:15px;background:${ACCENTS[idx % ACCENTS.length]}18;color:${ACCENTS[idx % ACCENTS.length]};font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:800;display:flex;align-items:center;justify-content:center;margin-bottom:18px;">
                KZ·0${idx + 1}
              </div>
              <div style="font-family:'Rubik',sans-serif;font-size:24px;font-weight:700;color:#0f172a;line-height:1.3;margin-bottom:14px;">${esc(c.title)}</div>
              <div style="font-size:19px;color:#334155;line-height:1.55;">${esc(c.body)}</div>
            </div>
            <div style="font-size:14px;font-weight:700;color:${ACCENTS[idx % ACCENTS.length]};letter-spacing:0.04em;margin-top:18px;">ҚАЗАҚСТАН ХИМИЯ ИНДУСТРИЯСЫ</div>
          </div>`
          )
          .join("")}
      </div>`;
  } else {
    // Slide 10: Quiz + Book Citations
    const q = s.quiz;
    bodyHtml = `
      <div style="display:grid;grid-template-columns:1.05fr 0.95fr;gap:28px;align-items:stretch;height:100%;">
        <div style="background:#ffffff;border-radius:22px;padding:26px;border:2px solid #cbd5e1;box-shadow:0 10px 26px rgba(15,23,42,0.05);display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="font-size:15px;font-weight:800;color:#d97706;letter-spacing:0.05em;margin-bottom:8px;">БАҚЫЛАУ СҰРАҒЫ (ДҰРЫС ЖАУАБЫ БЕЛГІЛЕНГЕН)</div>
            <div style="font-size:21px;font-weight:700;color:#0f172a;line-height:1.38;margin-bottom:16px;">${esc(q?.question || "")}</div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${(q?.options || [])
                .map((opt, idx) => {
                  const ok = idx === q?.correct_index;
                  return `
                  <div style="padding:13px 18px;border-radius:14px;border:2px solid ${ok ? "#059669" : "#e2e8f0"};background:${ok ? "#ecfdf5" : "#f8fafc"};font-size:18.5px;font-weight:${ok ? "700" : "600"};color:${ok ? "#065f46" : "#334155"};">
                    <span style="font-family:'JetBrains Mono',monospace;font-weight:800;margin-right:10px;">${String.fromCharCode(65 + idx)})</span>${esc(opt)} ${ok ? " ✓" : ""}
                  </div>`;
                })
                .join("")}
            </div>
          </div>
        </div>
        <div style="background:#ffffff;border-radius:22px;padding:26px;border:2px solid #cbd5e1;box-shadow:0 10px 26px rgba(15,23,42,0.05);display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="font-size:15px;font-weight:800;color:#0d9488;letter-spacing:0.05em;margin-bottom:14px;">НЕГІЗГІ ОҚУЛЫҚТАР МЕН ҒЫЛЫМИ ЕҢБЕКТЕР</div>
            <div style="display:flex;flex-direction:column;gap:14px;">
              ${(s.books || [])
                .map(
                  (bk, idx) => `
                <div style="padding:14px 18px;border-radius:14px;background:#f8fafc;border-left:5px solid ${ACCENTS[idx % ACCENTS.length]};font-size:18px;color:#1e293b;line-height:1.44;">
                  ${esc(bk)}
                </div>`
                )
                .join("")}
            </div>
          </div>
          <div style="background:#f0fdfa;border-radius:14px;padding:14px 18px;font-size:17.5px;color:#0f766e;font-weight:700;">
            Сабақ қорытындысы: ${esc((s.summary_points || [])[0] || "")}
          </div>
        </div>
      </div>`;
  }

  return `
    <div style="width:1600px;height:900px;padding:34px 56px 28px;background:linear-gradient(135deg,#eef6fa 0%,#f8fafc 50%,#fef9f0 100%);display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;font-family:'Golos Text',sans-serif;overflow:hidden;position:relative;">
      <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px;">
        <div style="display:inline-flex;align-items:center;padding:7px 24px;border-radius:999px;background:#ffffff;border:2px solid #0d9488;box-shadow:0 4px 12px rgba(13,148,136,0.12);font-size:16px;font-weight:800;color:#0f172a;letter-spacing:0.04em;">
          ${esc(pillText)}
        </div>
        <h1 style="margin:0;font-family:'Rubik',sans-serif;font-size:38px;font-weight:800;color:#0b1324;line-height:1.16;max-width:1420px;letter-spacing:-0.015em;">
          ${esc(upperTitle)}
        </h1>
      </div>

      <div style="flex:1;margin:22px 0 18px;min-height:0;">
        ${bodyHtml}
      </div>

      <div style="border-top:1.5px solid #cbd5e1;padding-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:600;color:#475569;">
        <span>${esc(footerBook)}</span>
        <span style="font-family:'JetBrains Mono',monospace;color:#0d9488;font-weight:700;">QazChem 3D · Слайд ${String(s.slide_no).padStart(2, "0")}/10</span>
      </div>
    </div>
  `;
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);

  await page.goto(SERVER_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);

  // Replace body with clean 1600x900 slide render mount while keeping loaded CSS & fonts!
  await page.evaluate(() => {
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflow = "hidden";
    document.body.innerHTML = '<div id="slide-mount" style="width:1600px;height:900px;"></div>';
  });

  const decks = Object.values(PRESENTATIONS_BY_LESSON_ID);
  let generated = 0;
  let preservedNanoBanana = 0;

  for (const deck of decks) {
    const dir = path.join(OUT_BASE, deck.lesson_id);
    fs.mkdirSync(dir, { recursive: true });

    for (const s of deck.slides) {
      const fname = `slide_${String(s.slide_no).padStart(2, "0")}.jpg`;
      const outPath = path.join(dir, fname);

      // Keep already rendered & genuine Nano Banana full-slide JPGs intact!
      if (fs.existsSync(outPath) && fs.statSync(outPath).size > 40000) {
        preservedNanoBanana += 1;
        continue;
      }

      const htmlMarkup = buildSlideInnerHtml(deck, s);
      await page.evaluate((markup) => {
        const mount = document.getElementById("slide-mount");
        mount.innerHTML = markup;
      }, htmlMarkup);

      // Ensure any <img> inside mount is decoded
      await page.evaluate(async () => {
        const imgs = Array.from(document.querySelectorAll("#slide-mount img"));
        await Promise.all(
          imgs.map((img) =>
            img.complete
              ? Promise.resolve()
              : new Promise((res) => {
                  img.onload = res;
                  img.onerror = res;
                })
          )
        );
      });

      const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 90 });
      fs.writeFileSync(outPath, Buffer.from(data, "base64"));
      generated += 1;
    }
  }

  console.log(`DONE! Preserved Nano Banana slides: ${preservedNanoBanana}, Rendered HD JPG slides: ${generated}, Total: ${preservedNanoBanana + generated}`);
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
