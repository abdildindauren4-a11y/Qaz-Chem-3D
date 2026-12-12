/* Сайттың URL кестесі. Таза JS (React-сыз), сондықтан vitest-те тексеріледі.
 * Бөлімнің ішкі id-і (overview, lab, ...) бұрынғы күйінде қалды — беттер соны күтеді. */

export const ROUTES = [
  { id: "overview", path: "/", label: "Басты бет" },
  { id: "lab", path: "/zerthana", label: "3D Зертхана" },
  { id: "molecules", path: "/molekulalar", label: "3D Молекулалар" },
  { id: "periodic", path: "/keste", label: "Менделеев кестесі" },
  { id: "curriculum", path: "/sabaqtar", label: "Сабақтар 7–11" },
  { id: "games", path: "/oiyndar", label: "Ойындар" },
  { id: "reference", path: "/anyqtama", label: "Есеп & Кесте" },
];

export const ROUTE_BY_ID = Object.fromEntries(ROUTES.map((r) => [r.id, r]));

/* Зертхананың көріністері: ішкі labView ↔ URL-дегі :korinis */
export const LAB_VIEWS = [
  { view: "workbench", slug: "ustel", label: "3D Үстел" },
  { view: "beaker", slug: "reaktor", label: "BEAKER 3D Реактор" },
  { view: "room", slug: "zal", label: "Зертхана залы 3D" },
  { view: "lightbench", slug: "zharyq", label: "Жарық үстел" },
];
export const DEFAULT_LAB_VIEW = "workbench";

const VIEW_BY_SLUG = Object.fromEntries(LAB_VIEWS.map((v) => [v.slug, v.view]));
const SLUG_BY_VIEW = Object.fromEntries(LAB_VIEWS.map((v) => [v.view, v.slug]));

/* Сабақтар бетінің қойындылары: ішкі initialTab ↔ ?bolim= */
export const CURRICULUM_TABS = [
  { tab: "curriculum", slug: "sabaqtar" },
  { tab: "unt_quiz", slug: "ubt" },
  { tab: "sources", slug: "derekkozder" },
];
export const DEFAULT_CURRICULUM_TAB = "curriculum";
export const DEFAULT_GRADE = "8";
export const GRADES = ["7", "8", "9", "10", "11"];

const TAB_BY_SLUG = Object.fromEntries(CURRICULUM_TABS.map((t) => [t.slug, t.tab]));
const SLUG_BY_TAB = Object.fromEntries(CURRICULUM_TABS.map((t) => [t.tab, t.slug]));

/* Терең секірулердің URL параметрлері */
export const PARAMS = {
  protocol: "protokol", // /zerthana/zal?protokol=<id>
  station: "stansa", // /zerthana/zal?stansa=<id>
  grade: "synyp", // /sabaqtar?synyp=9
  tab: "bolim", // /sabaqtar?bolim=ubt
  lesson: "sabaq", // /oiyndar?sabaq=<lessonId>
};

const withQuery = (path, query) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `${path}?${s}` : path;
};

/* ---------- URL жасау ---------- */

export function pathForRoute(id) {
  return ROUTE_BY_ID[id]?.path ?? "/";
}

export function labPath(view = DEFAULT_LAB_VIEW, { protocol, station } = {}) {
  const slug = SLUG_BY_VIEW[view];
  const base = slug ? `/zerthana/${slug}` : "/zerthana";
  return withQuery(base, { [PARAMS.protocol]: protocol, [PARAMS.station]: station });
}

export function curriculumPath({ grade, tab } = {}) {
  const tabSlug = tab && tab !== DEFAULT_CURRICULUM_TAB ? SLUG_BY_TAB[tab] : undefined;
  return withQuery("/sabaqtar", { [PARAMS.grade]: grade, [PARAMS.tab]: tabSlug });
}

export function gamesPath({ lesson } = {}) {
  return withQuery("/oiyndar", { [PARAMS.lesson]: lesson });
}

/* Бұрынғы handleNavigate(route, subView) шақыруларын URL-ге аударады */
export function pathForNavigate(route, subView = null) {
  if (route === "unt_quiz") return curriculumPath({ tab: "unt_quiz" });
  if (route === "lab") return subView ? labPath(subView) : pathForRoute("lab");
  return pathForRoute(route);
}

/* ---------- URL оқу ---------- */

/* Жолдан бөлім id-ін табады. Белгісіз жол → null (404). */
export function routeIdForPath(pathname) {
  const clean = pathname.replace(/\/+$/, "") || "/";
  const exact = ROUTES.find((r) => r.path === clean);
  if (exact) return exact.id;
  if (/^\/zerthana\/[^/]+$/.test(clean) && labViewForSlug(clean.split("/")[2])) return "lab";
  return null;
}

export function labViewForSlug(slug) {
  if (slug === undefined || slug === null || slug === "") return DEFAULT_LAB_VIEW;
  return VIEW_BY_SLUG[slug] ?? null;
}

export function readLabParams(search) {
  const q = new URLSearchParams(search);
  return { protocol: q.get(PARAMS.protocol) || "", station: q.get(PARAMS.station) || "" };
}

export function readCurriculumParams(search) {
  const q = new URLSearchParams(search);
  const grade = q.get(PARAMS.grade);
  const tab = TAB_BY_SLUG[q.get(PARAMS.tab)] ?? DEFAULT_CURRICULUM_TAB;
  return { grade: GRADES.includes(grade) ? grade : DEFAULT_GRADE, tab };
}

export function readGamesParams(search) {
  return { lesson: new URLSearchParams(search).get(PARAMS.lesson) || "" };
}
