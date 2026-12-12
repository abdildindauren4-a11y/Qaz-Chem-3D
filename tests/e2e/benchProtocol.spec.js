import { expect, test } from "@playwright/test";

// S3c/S3d: Zn + HCl тек таптармен — «болжа → істе → бақыла → түсіндір», Cu + HCl себебі, тақта күйі.
// Екі рет: 3D-мен және WebGL мүлде жоқ браузерде (2D режим).
for (const render of ["3d", "webgl-жоқ"]) {
test(`протокол (${render}): Zn + HCl соңына дейін, Cu + HCl себебімен, күй сақталады`, async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  if (render !== "3d") {
    // WebGL-ді өшіреміз: ескі тақта/драйвер бұғатталған компьютер сияқты
    await page.addInitScript(() => {
      delete window.WebGL2RenderingContext;
      delete window.WebGLRenderingContext;
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/i.test(type) ? null : orig.call(this, type, ...rest);
      };
    });
  }
  await page.goto("/zerthana/zharyq");
  await expect(page.locator(".bench-stage")).toHaveAttribute("data-mode", render === "3d" ? "3d" : "2d");
  if (render !== "3d") {
    await expect(page.locator(".bench-2d")).toBeVisible();
    await expect(page.locator(".bench-mode-note")).toContainText("(WebGL) жоқ");
    await expect(page.locator(".bench-stage canvas")).toHaveCount(0);
  }
  const stage = (name) => page.locator(".bench-stages li", { hasText: name });

  // 1. Болжа
  await expect(stage("Болжа")).toHaveAttribute("aria-current", "step");
  await page.getByRole("button", { name: "Ештеңе болмайды" }).click();
  await expect(stage("Істе")).toHaveAttribute("aria-current", "step");

  // 2. Істе
  await page.getByRole("tab", { name: "Қышқылдар" }).click();
  await page.locator(".bench-item[data-key='HCl']").click();
  await page.getByRole("tab", { name: "Металдар" }).click();
  await page.locator(".bench-item[data-key='Zn']").click();
  await expect(stage("Бақыла")).toHaveAttribute("aria-current", "step");
  await expect(page.locator(".bench-chips .bench-eq").first()).toHaveText("Zn + 2HCl → ZnCl₂ + H₂↑");

  // 3. Бақыла: көпіршік (автоматты) + сіріңке
  await page.waitForTimeout(1200);
  await page.getByRole("tab", { name: "Су мен құралдар" }).click();
  await page.locator(".bench-item[data-key='tool:match']").click();
  await expect(stage("Түсіндір")).toHaveAttribute("aria-current", "step");
  if (render !== "3d") await expect(page.locator(".bench-2d-flash")).toHaveCount(1);
  await expect(page.locator(".bench-compare")).toContainText("сәйкес келмеді");

  // 4. Түсіндір: алдымен қате, сосын дұрыс
  await page.getByRole("button", { name: "Zn + 2HCl → ZnCl₂ + Cl₂↑" }).click();
  await expect(page.locator(".bench-feedback.is-wrong")).toBeVisible();
  await page.getByRole("button", { name: "Zn + 2HCl → ZnCl₂ + H₂↑" }).click();
  await expect(page.locator(".bench-feedback.is-right")).toContainText("Дұрыс!");

  // Мөлшер парағы: H₂ көлемі
  await page.getByRole("tab", { name: "Мөлшер" }).click();
  await expect(page.locator(".bench-sheet")).toContainText("H₂↑");
  await page.getByRole("tab", { name: "Бөлшектер" }).click();
  await expect(page.locator(".bench-legend")).toContainText("Cl⁻");

  // Cu + HCl — реакция жоқ, себебі көрсетіледі
  await page.getByRole("radio", { name: /3-пробирка/ }).click();
  await page.getByRole("tab", { name: "Қышқылдар" }).click();
  await page.locator(".bench-item[data-key='HCl']").click();
  await page.getByRole("tab", { name: "Металдар" }).click();
  await page.locator(".bench-item[data-key='Cu']").click();
  const none = page.locator(".bench-eq.is-none");
  await expect(none).toContainText("Реакция жоқ: Cu + HCl");
  await none.locator("summary").click();
  await expect(none).toContainText("сутектен кейін тұр");

  // Тақта күйі: беттің қайта жүктелуінен кейін протокол аяқталған күйде қалады
  await expect(page).toHaveURL(/#kuy=/);
  await page.reload();
  await page.getByRole("tab", { name: /Тәжірибе/ }).click();
  await expect(page.locator(".bench-feedback.is-right")).toBeVisible();
  await expect(page.getByRole("radio", { name: /3-пробирка/ })).toHaveAttribute("aria-checked", "true");

  // Тақта режимі және «Қайта бастау» күйді тазалайды
  await page.getByRole("button", { name: "Тақта режимі" }).click();
  await expect(page).toHaveURL(/taqta=1/);
  await expect(page.locator(".bench")).toHaveClass(/is-board/);
  await page.getByRole("button", { name: "Қайта бастау" }).click();
  await expect(page).not.toHaveURL(/#kuy=/);
  expect(errors, errors.join("\n")).toEqual([]);
});
}

test("2D/3D ауыстырғыш: күй сақталады", async ({ page }) => {
  await page.goto("/zerthana/zharyq");
  await expect(page.locator(".bench-stage")).toHaveAttribute("data-mode", "3d");
  await page.getByRole("tab", { name: "Қышқылдар" }).click();
  await page.locator(".bench-item[data-key='HCl']").click();
  await page.getByRole("button", { name: "2D көрініс" }).click();
  await expect(page.locator(".bench-stage")).toHaveAttribute("data-mode", "2d");
  await expect(page).toHaveURL(/render=2d/);
  await expect(page.locator(".bench-2d-liquid")).toHaveCount(1);
  await page.getByRole("button", { name: "3D көрініс" }).click();
  await expect(page.locator(".bench-stage")).toHaveAttribute("data-mode", "3d");
  await expect(page.locator(".bench-stage canvas")).toHaveCount(1);
});

test("жарық үстел: көлденең айналдыру жоқ (бет экранға сыяды)", async ({ page }) => {
  await page.goto("/zerthana/zharyq?taqta=1");
  await expect(page.locator(".bench-stage")).toHaveAttribute("data-mode", /3d|2d/);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(1);
  for (const b of await page.locator(".bench-actions button").all()) await expect(b).toBeInViewport();
});
