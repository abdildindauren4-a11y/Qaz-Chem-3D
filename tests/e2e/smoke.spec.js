import { expect, test } from "@playwright/test";

// Әр URL ашылады, бетте JS қатесі жоқ, скриншот сақталады
const PAGES = [
  { url: "/", text: "QazChem 3D" },
  { url: "/zerthana", canvas: true },
  { url: "/zerthana/ustel", canvas: true },
  { url: "/zerthana/reaktor", canvas: true },
  { url: "/zerthana/zal", canvas: true },
  { url: "/zerthana/zharyq", canvas: true },
  { url: "/molekulalar" },
  { url: "/keste" },
  { url: "/sabaqtar" },
  { url: "/sabaqtar?synyp=9" },
  { url: "/sabaqtar?bolim=ubt" },
  { url: "/oiyndar" },
  { url: "/anyqtama" },
  { url: "/bul-bet-zhoq", text: "Бет табылмады" },
];

const shotName = (url) => (url === "/" ? "basty" : url.replace(/^\//, "").replace(/[/?=&]/g, "_"));

for (const p of PAGES) {
  test(`ашылады: ${p.url}`, async ({ page }, info) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(p.url);
    expect(res?.status(), "SPA rewrite: сервер index.html береді").toBeLessThan(400);
    await expect(page.locator("main.page-container")).toBeVisible();
    // lazy бет жүктелді: «Жүктелуде…» кетті
    await expect(page.locator(".route-loading")).toHaveCount(0);
    if (p.text) await expect(page.getByText(p.text).first()).toBeVisible();
    if (p.canvas) await expect(page.locator("main canvas").first()).toBeVisible();
    await page.waitForTimeout(p.canvas ? 2500 : 600);
    await page.screenshot({ path: info.outputPath(`${shotName(p.url)}.png`) });
    await page.screenshot({ path: `test-results/screens/${info.project.name}/${shotName(p.url)}.png` });
    expect(errors, errors.join("\n")).toEqual([]);
  });
}

test("«Артқа» батырмасы сайттың ішінде қалады", async ({ page, baseURL }) => {
  await page.goto("/");
  await expect(page.locator(".route-loading")).toHaveCount(0);
  const isPhone = (page.viewportSize()?.width ?? 1000) < 700;
  const openNav = async () => {
    if (isPhone) await page.getByRole("button", { name: "Мәзір" }).click();
  };

  await openNav();
  await page.locator(".side-nav-item", { hasText: "Менделеев кестесі" }).click();
  await expect(page).toHaveURL(`${baseURL}/keste`);

  await openNav();
  await page.locator(".side-nav-item", { hasText: "Ойындар" }).click();
  await expect(page).toHaveURL(`${baseURL}/oiyndar`);

  await page.goBack();
  await expect(page).toHaveURL(`${baseURL}/keste`);
  await expect(page.locator(".side-nav-item.is-active")).toContainText("Менделеев кестесі");

  await page.goBack();
  await expect(page).toHaveURL(`${baseURL}/`);
  await expect(page.locator(".side-nav-item.is-active")).toContainText("Басты бет");

  await page.goForward();
  await expect(page).toHaveURL(`${baseURL}/keste`);
});

test("басты беттен зертхана залына өту URL-ді өзгертеді", async ({ page, baseURL }) => {
  await page.goto("/");
  await expect(page.locator(".route-loading")).toHaveCount(0);
  await page.getByRole("button", { name: "3D Зал" }).click();
  await expect(page).toHaveURL(`${baseURL}/zerthana/zal`);
  await expect(page.locator("main canvas").first()).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(`${baseURL}/`);
});
