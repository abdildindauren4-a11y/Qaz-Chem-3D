#!/usr/bin/env node
/**
 * QazChem 3D — Барлық 320 слайдты тікелей Nano Banana 2.1 (Google AI Studio API)
 * арқылы автоматты генерациялау скрипті (авто-жалғастыру / resume қолдауымен).
 *
 * Маңызды: Google AI Studio-да Nano Banana сурет модельдері тек Paid Tier 1
 * (Set up Billing қосылған) кілттерінде жұмыс істейді (Free Tier лимиті = 0).
 *
 * Іске қосу:
 *   GEMINI_API_KEY="AQ...." node scripts/generate_all_320_nanobanana_api.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const JOBS_FILE = path.join(__dirname, "nb_320_prompts.json");
const STATE_FILE = path.join(__dirname, ".nb_generated_manifest.json");

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.NANO_BANANA_MODEL || "gemini-nano-banana-2.1";
const CONCURRENCY = Number(process.env.CONCURRENCY || 4);

if (!API_KEY) {
  console.error("Қате: GEMINI_API_KEY орнатылмаған!");
  console.error('Үлгі: GEMINI_API_KEY="AQ...." node scripts/generate_all_320_nanobanana_api.mjs');
  process.exit(1);
}

const jobs = JSON.parse(fs.readFileSync(JOBS_FILE, "utf8"));
const doneSet = new Set(
  fs.existsSync(STATE_FILE)
    ? JSON.parse(fs.readFileSync(STATE_FILE, "utf8"))
    : jobs.filter((j) => j.already_nb).map((j) => j.rel_key)
);

function saveState() {
  fs.writeFileSync(STATE_FILE, JSON.stringify([...doneSet].sort(), null, 2));
}

function extractBase64FromInteraction(data) {
  for (const step of data?.steps || []) {
    for (const part of step?.content || []) {
      if (part?.type === "image" && part?.data) return part.data;
      if (part?.image?.data) return part.image.data;
      if (part?.inlineData?.data) return part.inlineData.data;
    }
  }
  const candParts = data?.candidates?.[0]?.content?.parts || [];
  const p = candParts.find((x) => x.inlineData && x.inlineData.data);
  return p ? p.inlineData.data : null;
}

async function generateSlide(job) {
  const endpoint = "https://generativelanguage.googleapis.com/v1/interactions";
  const body = {
    model: MODEL,
    input: job.prompt,
    generation_config: {
      image_config: { aspect_ratio: "16:9" }
    },
    response_format: {
      type: "image",
      mime_type: "image/jpeg"
    },
    store: false
  };

  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY
      },
      body: JSON.stringify(body)
    });

    if (res.status === 429 || res.status >= 500) {
      const errTxt = await res.text();
      if (errTxt.includes("limit: 0")) {
        throw new Error(`Google AI Studio Free Tier лимиті = 0 (Paid Tier 1 / Billing қосу қажет): ${errTxt}`);
      }
      const waitMs = attempt * 6000;
      console.warn(`[Retry ${attempt}/4] ${job.rel_key} (HTTP ${res.status}), ${waitMs / 1000}s күту...`);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }

    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error(`HTTP ${res.status} on ${job.rel_key}: ${errTxt.slice(0, 320)}`);
    }

    const data = await res.json();
    const b64 = extractBase64FromInteraction(data);
    if (!b64) {
      throw new Error(`Сурет қайтпады (${job.rel_key})`);
    }

    const outFile = path.join(ROOT_DIR, "public", "slides_img", job.rel_key);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, Buffer.from(b64, "base64"));
    doneSet.add(job.rel_key);
    saveState();
    console.log(`[✓ ${doneSet.size}/${jobs.length}] Сақталды: public/slides_img/${job.rel_key}`);
    return;
  }
  throw new Error(`Лимиттен асты: ${job.rel_key}`);
}

async function main() {
  saveState();
  const pending = jobs.filter((j) => !doneSet.has(j.rel_key));
  console.log(`Жалпы слайд: ${jobs.length} | Дайын Nano Banana: ${doneSet.size} | Қалғаны: ${pending.length}`);

  let idx = 0;
  async function worker() {
    while (idx < pending.length) {
      const current = pending[idx++];
      await generateSlide(current);
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, pending.length) }, () => worker()));
  console.log("Барлық 320/320 Nano Banana 2.1 слайдтары толық дайын!");
}

main().catch((err) => {
  console.error("Тоқтатылды:", err.message);
  process.exit(1);
});
