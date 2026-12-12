import { expect, test } from "@playwright/test";

// S3c: Zn + HCl тек таптармен — «болжа → істе → бақыла → түсіндір», Cu + HCl себебі, тақта күйі
test("протокол: Zn + HCl соңына дейін, Cu + HCl себебімен, күй сақталады", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/zerthana/zharyq");
  await expect(page.locator(".bench-stage")).toHaveAttribute("data-mode", /3d|2d/);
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
