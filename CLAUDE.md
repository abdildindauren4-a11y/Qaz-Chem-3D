# QazChem 3D — агентке арналған ережелер

Қазақ тіліндегі химия платформасы: 3D зертхана, 3D молекулалар, Менделеев кестесі, 7–11-сынып сабақтары, ойындар.
Стек: React 19, Vite 8, three.js, wouter (маршруттар), vitest, Playwright. Сайт: https://qaz-chem-3d.vercel.app (`main`-нен).

## Командалар
- `npm run dev` — әзірлеу; `npm run build` — жинау; `npx vite preview` — жиналғанын көру
- `npm run check:fast` — lint + vitest + build (әр өзгерістен кейін; Stop hook осыны іске қосады)
- `npm run check` — check:fast + өлшем + Playwright (PR алдында; CI да осыны іске қосады)
- `npm run size` — dist/assets өлшемі; `npm run check:size` — «/» бетінің JS ≤ 300 KiB gzip
- `npm run test:apparatus` — 36 аспап-тәжірибе 3D-сіз

## Құрылым
- `src/App.jsx` — қабық (бүйір мәзір, тема) және `<Switch>`; әр бет `React.lazy`
- `src/routes/routeTable.js` — URL кестесі (жалғыз дереккөз): `/`, `/zerthana[/ustel|reaktor|zal]`,
  `/molekulalar`, `/keste`, `/sabaqtar?synyp=&bolim=`, `/oiyndar?sabaq=`, `/anyqtama`; белгісіз жол → 404
- `src/routes/*Route.jsx` — бет + оның деректері (деректер тек сол беттің chunk-ына түседі)
- `src/pages/`, `src/components/three/` (3D), `src/components/lab/` (аспап панелі)
- `src/data/` — химиялық мазмұн (реакциялар, реагенттер, элементтер, сабақтар)
- `src/lab/engine/` — еркін зертхана ядросы (таза JS, react/three-сіз); `src/lab/data/*.json` — оның деректері
  (`reactions.json`, `substances.json` → `npm run lab:data`; `tables.json`, `rules.json` қолмен)
- `src/styles/tokens.css` — дизайн токендері; сипаттамасы `DESIGN.md`
- `tests/unit` (vitest), `tests/e2e` (Playwright: 390×844 және 1920×1080)
- `docs/handoff/` — еркін зертхананың толық жоспары; `docs/perf/baseline.md` — өлшем

## Ережелер
- Интерфейстегі барлық мәтін қазақша. Химия терминдері мектеп оқулығындағыдай.
- Түс, өлшем, қаріп тек `tokens.css` токендері арқылы (`var(--...)`). Жаңа токен ойлап таппаңыз.
- Жаңа бет: `routeTable.js`-ке жол + `src/routes/XRoute.jsx` + `App.jsx`-те lazy `<Route>` + тест.
- Ішкі сілтемелер URL арқылы (`navigate(path)`), күй (state) арқылы емес — «Артқа» жұмыс істеуі керек.
- Жаңа пакет қоспас бұрын иесінен сұраңыз. React/three/vite нұсқаларын өзгертпеңіз.
- `src/data` мазмұны мен 3D логикасын тек тапсырма сұраса ғана өзгертіңіз.
- Ауыр модульдерді (three.js, үлкен деректер) басты бетке статикалық импорттамаңыз.
- localStorage-ке кіру әрқашан `try/catch` ішінде.

## Git
- `main`-ге тікелей push жасамаңыз: тармақ + PR. Merge мен production deploy тек иесінің рұқсатымен.
- Коммит хабарламасы қазақша, бір коммит — бір мақсат.
- Тексерілмеген нәрсені «жасалды» демеңіз: командалардың нақты нәтижесін жазыңыз.
