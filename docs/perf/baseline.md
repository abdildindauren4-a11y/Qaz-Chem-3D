# Өлшем: бастапқы нүкте (S1 алдында)

Өлшенген: `main` @ `e8640a8`, ешбір өзгеріссіз `npx vite build` (Vite 8). Gzip — Node `zlib` (level 9), `node scripts/size-report.mjs --md`.

| Файл | Raw, KiB | Gzip, KiB | Бастапқы |
|---|---:|---:|:---:|
| `index-Dnfs4sd8.js` | 4682.8 | 925.4 | ✓ |
| `pptxgen.es-D9aMthDJ.js` | 361.1 | 120.3 |  |
| `index-BHddh5Jz.css` | 82.1 | 13.5 |  |
| `__vite-browser-external-DeqrpakZ.js` | 0.1 | 0.1 |  |
| **Барлығы (4 файл)** | **5126.1** | **1059.3** | |

Бастапқы маршрут JS: **4682.8 KiB raw / 925.4 KiB gzip** (1 файл). Шек: 300 KiB gzip.

## Vite-тің өз есебі (kB = 1000 байт, gzip — Vite)

```
dist/index.html                                     13.87 kB │ gzip:   5.11 kB
dist/assets/index-BHddh5Jz.css                      84.06 kB │ gzip:  14.06 kB
dist/assets/__vite-browser-external-DeqrpakZ.js      0.09 kB │ gzip:   0.10 kB
dist/assets/pptxgen.es-D9aMthDJ.js                 369.76 kB │ gzip: 123.78 kB
dist/assets/index-Dnfs4sd8.js                    4,795.18 kB │ gzip: 964.38 kB
✓ built in 9.69s
```

Ескерту: барлық бет (3D зертхана, молекулалар, кесте, сабақтар, ойындар, анықтама) бір `index-*.js` файлында, сондықтан басты бетті ашу үшін ~925 KiB gzip JS жүктеледі. `dist/` толық көлемі ~94 МБ (негізінен `public/` ішіндегі .glb модельдер мен суреттер).
