# QazChem 3D — дизайн жүйесі

Бұл құжат `src/styles/tokens.css` файлынан жазылған. **Жалғыз дереккөз — `tokens.css`.** Жаңа түс, өлшем немесе қаріп қажет болса, алдымен `tokens.css`-ке қосылады, сосын осы құжат жаңартылады. Компоненттерде түсті тікелей (`#0d9488`) жазбаңыз, `var(--accent-primary)` қолданыңыз.

## 1. Бағыт

- **Кімге:** 7–11-сынып оқушылары мен химия мұғалімдері (сабақта, интерактивті тақтада, телефонда).
- **Тіл:** интерфейс толығымен қазақша. Қаріптер қазақ әріптерін (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І) толық қамтиды және сайттың өзінде сақталады (`public/fonts`, `src/styles/fonts.css`).
- **Стиль:** күндізгі (ақшыл) тема негізгі, түнгі тема `data-theme="dark"` арқылы қосылады (`App.jsx`, бүйір мәзірдегі «Түнгі» батырмасы).
- **Негізгі түс:** көгілдір-жасыл (teal) `--accent-primary`. Қосымша түстер (көк, қызғылт сары, қызыл, жасыл) тек мағынасы бар жерде қолданылады: ескерту, қате, сәтті нәтиже, санат.

## 2. Тема қалай ауысады

- `:root` және `[data-theme="light"]` — күндізгі мәндер.
- `[data-theme="dark"]` — түнгі мәндер. Түнгі бағанда «—» тұрса, токен түнгі темада өзгермейді (күндізгі мәні қолданылады).
- Тема `document.documentElement` элементіне `data-theme` атрибуты арқылы қойылады.

## 3. Токендер

### 3.1. Қаріптер

| Токен | Күндізгі | Түнгі |
|---|---|---|
| `--font-sans` | `"Golos Text", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | — |
| `--font-display` | `"Rubik", "Golos Text", system-ui, sans-serif` | — |
| `--font-mono` | `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace` | — |

### 3.2. Беттер мен мәтін (фон, сия)

| Токен | Күндізгі | Түнгі |
|---|---|---|
| `--bg-canvas` | `#f5f7fb` | `#0b1120` |
| `--bg-surface` | `#ffffff` | `#111827` |
| `--bg-elevated` | `#f1f5f9` | `#1e293b` |
| `--bg-subtle` | `#e8eef5` | `#192335` |
| `--bg-input` | `#f8fafc` | `#0f172a` |
| `--bg-overlay` | `rgba(15, 23, 42, 0.52)` | `rgba(8, 13, 24, 0.84)` |
| `--bg-glass` | `rgba(255, 255, 255, 0.92)` | `rgba(17, 24, 39, 0.90)` |
| `--bg-stage` | `#e9eff7` | `#090f1c` |
| `--ink-primary` | `#0f172a` | `#f1f5f9` |
| `--ink-secondary` | `#334155` | `#cbd5e1` |
| `--ink-muted` | `#64748b` | `#94a3b8` |
| `--ink-inverse` | `#ffffff` | `#0f172a` |

### 3.3. Жиектер мен көлеңкелер

| Токен | Күндізгі | Түнгі |
|---|---|---|
| `--border-subtle` | `#e2e8f0` | `#1e293b` |
| `--border-strong` | `#cbd5e1` | `#334155` |
| `--border-focus` | `#0d9488` | `#2dd4bf` |
| `--shadow-card` | `0 1px 3px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03)` | `0 2px 8px rgba(0, 0, 0, 0.25)` |
| `--shadow-hover` | `0 10px 24px -6px rgba(15, 23, 42, 0.09), 0 3px 8px -2px rgba(15, 23, 42, 0.04)` | `0 12px 28px -6px rgba(0, 0, 0, 0.45)` |

### 3.4. Акцент түстер

| Токен | Күндізгі | Түнгі |
|---|---|---|
| `--accent-primary` | `#0d9488` | `#14b8a6` |
| `--accent-primary-hover` | `#0f766e` | `#2dd4bf` |
| `--accent-primary-soft` | `rgba(13, 148, 136, 0.10)` | `rgba(20, 184, 166, 0.15)` |
| `--accent-secondary` | `#2563eb` | `#38bdf8` |
| `--accent-secondary-soft` | `rgba(37, 99, 235, 0.10)` | `rgba(56, 189, 248, 0.15)` |
| `--accent-amber` | `#d97706` | `#f59e0b` |
| `--accent-amber-soft` | `rgba(217, 119, 6, 0.11)` | `rgba(245, 158, 11, 0.15)` |
| `--accent-coral` | `#e11d48` | `#fb7185` |
| `--accent-coral-soft` | `rgba(225, 29, 72, 0.10)` | `rgba(251, 113, 133, 0.15)` |
| `--accent-emerald` | `#059669` | `#34d399` |
| `--accent-emerald-soft` | `rgba(5, 150, 105, 0.11)` | `rgba(52, 211, 153, 0.15)` |

### 3.5. Менделеев кестесі: элемент санаттары

| Токен | Күндізгі | Түнгі |
|---|---|---|
| `--cat-alkali` | `#dc2626` | `#f87171` |
| `--cat-alkali-bg` | `#fef2f2` | `rgba(248, 113, 113, 0.13)` |
| `--cat-alkaline` | `#ea580c` | `#fb923c` |
| `--cat-alkaline-bg` | `#fff7ed` | `rgba(251, 146, 60, 0.13)` |
| `--cat-transition` | `#0284c7` | `#38bdf8` |
| `--cat-transition-bg` | `#f0f9ff` | `rgba(56, 189, 248, 0.13)` |
| `--cat-post-transition` | `#059669` | `#34d399` |
| `--cat-post-transition-bg` | `#ecfdf5` | `rgba(52, 211, 153, 0.13)` |
| `--cat-metalloid` | `#0d9488` | `#2dd4bf` |
| `--cat-metalloid-bg` | `#f0fdfa` | `rgba(45, 212, 191, 0.13)` |
| `--cat-nonmetal` | `#16a34a` | `#4ade80` |
| `--cat-nonmetal-bg` | `#f0fdf4` | `rgba(74, 222, 128, 0.13)` |
| `--cat-halogen` | `#ca8a04` | `#facc15` |
| `--cat-halogen-bg` | `#fefce8` | `rgba(250, 204, 21, 0.13)` |
| `--cat-noble` | `#2563eb` | `#60a5fa` |
| `--cat-noble-bg` | `#eff6ff` | `rgba(96, 165, 250, 0.14)` |
| `--cat-lanthanide` | `#d97706` | `#fbbf24` |
| `--cat-lanthanide-bg` | `#fffbeb` | `rgba(251, 191, 36, 0.13)` |
| `--cat-actinide` | `#be123c` | `#fb7185` |
| `--cat-actinide-bg` | `#fff1f2` | `rgba(251, 113, 133, 0.13)` |
| `--cat-unknown` | `#475569` | `#94a3b8` |
| `--cat-unknown-bg` | `#f8fafc` | `rgba(148, 163, 184, 0.13)` |

### 3.6. Агрегаттық күйлер

| Токен | Күндізгі | Түнгі |
|---|---|---|
| `--phase-solid` | `#1e293b` | `#e2e8f0` |
| `--phase-liquid` | `#0284c7` | `#38bdf8` |
| `--phase-gas` | `#059669` | `#34d399` |
| `--phase-plasma` | `#d97706` | `#fbbf24` |

### 3.7. Ерігіштік кестесі

| Токен | Күндізгі | Түнгі |
|---|---|---|
| `--sol-soluble` | `#059669` | — |
| `--sol-soluble-bg` | `rgba(5, 150, 105, 0.12)` | — |
| `--sol-slightly` | `#d97706` | — |
| `--sol-slightly-bg` | `rgba(217, 119, 6, 0.12)` | — |
| `--sol-insoluble` | `#dc2626` | — |
| `--sol-insoluble-bg` | `rgba(220, 38, 38, 0.12)` | — |
| `--sol-hydrolysis` | `#0284c7` | — |
| `--sol-hydrolysis-bg` | `rgba(2, 132, 199, 0.12)` | — |

### 3.8. Диаграммалар

| Токен | Күндізгі | Түнгі |
|---|---|---|
| `--diag-paper` | `#ffffff` | `#111827` |
| `--diag-paper-2` | `#f8fafc` | `#1e293b` |
| `--diag-ink` | `#0f172a` | `#f1f5f9` |
| `--diag-muted` | `#475569` | `#94a3b8` |
| `--diag-rule` | `#cbd5e1` | `#334155` |
| `--diag-accent` | `#e11d48` | `#fb7185` |
| `--diag-accent-tint` | `rgba(225, 29, 72, 0.09)` | `rgba(251, 113, 133, 0.15)` |
| `--diag-link` | `#0d9488` | `#2dd4bf` |

### 3.9. Өлшемдер, бұрыштар, контейнер

| Токен | Күндізгі | Түнгі |
|---|---|---|
| `--container-max` | `1440px` | — |
| `--gutter` | `clamp(16px, 2.5vw, 32px)` | — |
| `--gap-grid` | `20px` | — |
| `--radius-sm` | `8px` | — |
| `--radius-md` | `14px` | — |
| `--radius-lg` | `18px` | — |
| `--radius-pill` | `999px` | — |

### 3.10. Қозғалыс (анимация уақыты)

| Токен | Күндізгі | Түнгі |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | — |
| `--dur-fast` | `150ms` | — |
| `--dur-med` | `240ms` | — |

## 4. Қолдану ережелері

- **Мәтін:** негізгі мәтін `--ink-primary`, қосымша `--ink-secondary`, түсіндірме мен белгі `--ink-muted`. Түсті фон үстіндегі мәтін `--ink-inverse`.
- **Беттер:** бет фоны `--bg-canvas`, карточка мен панель `--bg-surface`, ішкі блок `--bg-elevated` / `--bg-subtle`, енгізу өрісі `--bg-input`, 3D сахна фоны `--bg-stage`.
- **Жиек және фокус:** әдепкі жиек `--border-subtle`, айқын жиек `--border-strong`, пернетақта фокусы `--border-focus` (фокус әрқашан көрінуі керек).
- **Акцент:** негізгі әрекет батырмасы `--accent-primary` (hover: `--accent-primary-hover`), белгіленген күйдің фоны `*-soft` нұсқалары.
- **Мағыналы түстер:** ескерту `--accent-amber`, қате/қауіп `--accent-coral`, сәтті нәтиже `--accent-emerald`. Түстің өзіне ғана сүйенбей, белгі немесе мәтін қосыңыз.
- **Химиялық деректер:** элемент санаты `--cat-*` (фоны `--cat-*-bg`), агрегаттық күй `--phase-*`, ерігіштік `--sol-*`. Бұл түстер тек осы мағынада қолданылады.
- **Формулалар мен сандар:** `--font-mono`, сандар бағанда тураланатындай `font-variant-numeric: tabular-nums`.
- **Бұрыштар:** кіші элементтер `--radius-sm`, карточкалар `--radius-md`, үлкен панельдер `--radius-lg`, белгі-«таблетка» `--radius-pill`.
- **Аралықтар:** беттің шеттері `--gutter`, тор аралығы `--gap-grid`, ең кең контейнер `--container-max`.
- **Анимация:** `--dur-fast` / `--dur-med` және `--ease-out`. `prefers-reduced-motion` қосулы болса, анимацияны азайтыңыз.

## 5. Тексеру

- Жаңа компонент екі темада да (күндізгі/түнгі) және телефонда (390×844) тексеріледі: `npm run test:e2e` скриншот жасайды.
- Түс контрасты мәтін үшін кемінде 4.5:1 болуы керек.
