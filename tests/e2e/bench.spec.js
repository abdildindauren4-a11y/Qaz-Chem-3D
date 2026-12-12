import { expect, test } from "@playwright/test";

// Жарық үстел (S3a): тек таптармен — пробирка таңдау, сөреден зат қосу
for (const render of ["3d", "2d"]) {
  test(`жарық үстел (${render}): Zn + HCl тек таптармен`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(render === "2d" ? "/zerthana/zharyq?render=2d" : "/zerthana/zharyq");
    const stage = page.locator(".bench-stage");
    await expect(stage).toHaveAttribute("data-mode", render);
    if (render === "2d") await expect(page.locator(".bench-2d")).toBeVisible();
    else await expect(stage.locator("canvas")).toBeVisible();

    await page.getByRole("radio", { name: /2-пробирка/ }).click();
    await expect(page.getByRole("radio", { name: /2-пробирка/ })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("tab", { name: "Қышқылдар" }).click();
    await page.locator(".bench-item[data-key='HCl']").click();
    await page.getByRole("tab", { name: "Металдар" }).click();
    await page.locator(".bench-item[data-key='Zn']").click();
    await expect(page.locator(".bench-status")).toContainText("Zn + 2HCl → ZnCl₂ + H₂↑");
    await expect(page.locator(".bench-contents")).toContainText("Газ бөлініп жатыр");
    await expect(page.getByRole("radio", { name: /1-пробирка/ })).toContainText("бос");

    // S3b: сутек жиналады → сіріңке «пуф»
    await page.waitForTimeout(1500);
    await page.getByRole("tab", { name: "Су мен құралдар" }).click();
    await page.locator(".bench-item[data-key='tool:match']").click();
    await expect(page.locator(".bench-status")).toContainText("«Пуф!»");
    // бос пробиркада газ жоқ
    await page.getByRole("radio", { name: /3-пробирка/ }).click();
    await page.locator(".bench-item[data-key='tool:match']").click();
    await expect(page.locator(".bench-status")).toContainText("жанатын газ жиналмаған");

    await page.getByRole("button", { name: "Қайта бастау" }).click();
    await expect(page.getByRole("radio", { name: /2-пробирка/ })).toContainText("бос");
    expect(errors, errors.join("\n")).toEqual([]);
  });
}
