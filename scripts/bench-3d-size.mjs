// Жарық үстелдің 3D бөлігі: benchScene3D chunk-ы + оның статикалық импорттары (three.js). Шек: 250 KiB gzip.
// Қолдану: node scripts/bench-3d-size.mjs [--limit-kib=250]   (алдымен npm run build)
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const DIR = join("dist", "assets");
const limit = Number((process.argv.find((a) => a.startsWith("--limit-kib=")) || "--limit-kib=250").split("=")[1]);
const start = existsSync(DIR) && readdirSync(DIR).find((f) => f.startsWith("benchScene3D-") && f.endsWith(".js"));
if (!start) {
  console.error("✗ benchScene3D chunk-ы табылмады: алдымен `npm run build` жасаңыз.");
  process.exit(2);
}
const seen = new Set([start]);
const queue = [start];
while (queue.length) {
  const src = readFileSync(join(DIR, queue.pop()), "utf8");
  for (const m of src.matchAll(/(?:^|[;\s}])import\s*(?:[^"'()]*?from\s*)?["']\.\/([^"']+\.js)["']/g)) {
    if (!seen.has(m[1])) seen.add(m[1]) && queue.push(m[1]);
  }
}
// Беттің өзі (LightBenchRoute, React т.б.) 3D-ге жатпайды — тек 3D chunk-тың өз тәуелділіктері
const files = [...seen].filter((f) => !f.startsWith("index-") && !f.startsWith("LightBenchRoute-"));
const gz = files.reduce((s, f) => s + gzipSync(readFileSync(join(DIR, f)), { level: 9 }).length, 0);
const kib = (gz / 1024).toFixed(1);
console.log(`Жарық үстел 3D: ${kib} KiB gzip (${files.join(", ")}), шек ${limit} KiB`);
if (gz > limit * 1024) {
  console.error(`✗ ${kib} KiB > ${limit} KiB`);
  process.exit(1);
}
