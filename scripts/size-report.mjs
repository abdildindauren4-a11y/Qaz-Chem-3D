// dist/assets өлшемін (raw, gzip) және бастапқы маршруттың JS көлемін есептейді.
// Қолдану: node scripts/size-report.mjs [--md] [--check] [--limit-kib=300] [--route=OverviewRoute]
//   --route  бастапқы маршрут бетінің lazy chunk атауы («/» үшін OverviewRoute; бос болса тек entry)
//   --md     Markdown кестесін шығарады
//   --check  бастапқы маршрут JS (gzip) шектен асса, 1 кодымен шығады
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const DIST = "dist";
const args = process.argv.slice(2);
const md = args.includes("--md");
const check = args.includes("--check");
const routeArg = args.find((a) => a.startsWith("--route="));
const routeChunk = routeArg ? routeArg.split("=")[1] : "OverviewRoute";
const limitKiB = Number((args.find((a) => a.startsWith("--limit-kib=")) || "--limit-kib=300").split("=")[1]);

if (!existsSync(join(DIST, "index.html"))) {
  console.error("dist/index.html жоқ: алдымен `npm run build` жасаңыз.");
  process.exit(2);
}

const gz = (buf) => gzipSync(buf, { level: 9 }).length;
const kib = (n) => (n / 1024).toFixed(1);

const assets = readdirSync(join(DIST, "assets"))
  .map((f) => {
    const buf = readFileSync(join(DIST, "assets", f));
    return { file: f, raw: statSync(join(DIST, "assets", f)).size, gzip: gz(buf) };
  })
  .sort((a, b) => b.raw - a.raw);

// Бастапқы маршрут: index.html-дегі модуль скрипті + modulepreload сілтемелері
// + олардың статикалық импорттары (Vite chunk-тары бір-бірін `from"./x.js"` арқылы шақырады)
const html = readFileSync(join(DIST, "index.html"), "utf8");
const entry = new Set();
for (const m of html.matchAll(/<script[^>]+type="module"[^>]+src="\/assets\/([^"]+)"/g)) entry.add(m[1]);
for (const m of html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="\/assets\/([^"]+)"/g)) entry.add(m[1]);
// «/» бетінің өз chunk-ы (React.lazy арқылы бірден жүктеледі)
if (routeChunk) {
  for (const f of readdirSync(join(DIST, "assets"))) if (f.startsWith(`${routeChunk}-`) && f.endsWith(".js")) entry.add(f);
}
const queue = [...entry];
while (queue.length) {
  const f = queue.pop();
  const p = join(DIST, "assets", f);
  if (!existsSync(p)) continue;
  const src = readFileSync(p, "utf8");
  // тек статикалық импорттар: import ... from "./x.js" немесе import "./x.js"; import("./x.js") — динамикалық, санамаймыз
  for (const m of src.matchAll(/(?:^|[;\s}])import\s*(?:[^"'()]*?from\s*)?["']\.\/([^"']+\.js)["']/g)) {
    if (!entry.has(m[1])) {
      entry.add(m[1]);
      queue.push(m[1]);
    }
  }
}
const initial = assets.filter((a) => entry.has(a.file) && a.file.endsWith(".js"));
const initialGzip = initial.reduce((s, a) => s + a.gzip, 0);
const initialRaw = initial.reduce((s, a) => s + a.raw, 0);
const total = assets.reduce((s, a) => ({ raw: s.raw + a.raw, gzip: s.gzip + a.gzip }), { raw: 0, gzip: 0 });

if (md) {
  console.log("| Файл | Raw, KiB | Gzip, KiB | Бастапқы |");
  console.log("|---|---:|---:|:---:|");
  for (const a of assets) console.log(`| \`${a.file}\` | ${kib(a.raw)} | ${kib(a.gzip)} | ${entry.has(a.file) ? "✓" : ""} |`);
  console.log(`| **Барлығы (${assets.length} файл)** | **${kib(total.raw)}** | **${kib(total.gzip)}** | |`);
  console.log("");
  console.log(`Бастапқы маршрут${routeChunk ? ` («/», ${routeChunk})` : ""} JS: **${kib(initialRaw)} KiB raw / ${kib(initialGzip)} KiB gzip** (${initial.length} файл). Шек: ${limitKiB} KiB gzip.`);
} else {
  for (const a of assets) console.log(`${entry.has(a.file) ? "*" : " "} ${a.file.padEnd(48)} ${kib(a.raw).padStart(9)} KiB  gzip ${kib(a.gzip).padStart(8)} KiB`);
  console.log(`Барлығы: ${kib(total.raw)} KiB raw / ${kib(total.gzip)} KiB gzip`);
  console.log(`Бастапқы маршрут JS: ${kib(initialRaw)} KiB raw / ${kib(initialGzip)} KiB gzip (шек ${limitKiB} KiB)`);
}
if (check && initialGzip > limitKiB * 1024) {
  console.error(`✗ Бастапқы маршрут JS ${kib(initialGzip)} KiB gzip > ${limitKiB} KiB`);
  process.exit(1);
}
if (check) console.log(`✓ Бастапқы маршрут JS ${kib(initialGzip)} KiB gzip ≤ ${limitKiB} KiB`);
