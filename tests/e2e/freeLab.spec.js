import { expect, test } from "@playwright/test";

// S2: тақтадағы еркін тәжірибе Zn + HCl — нақты басулармен
test("еркін зертхана: HCl + Zn → H₂ жиналады, тапсырма орындалады", async ({ page }, info) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/zerthana/ustel");
  const panel = page.locator("section.freelab");
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Колба бос")).toBeVisible();

  // 1 М HCl, 50 мл (әдепкі) → құю
  await panel.getByText("Тұз қышқылы, HCl").click();
  await panel.getByRole("button", { name: "Колбаға құю" }).click();
  await expect(panel.locator(".freelab-contents")).toContainText("HCl");

  // Zn 0,654 г (әдепкі) → салу, уақыт ×20
  await panel.getByText("Мырыш түйіршіктері, Zn").click();
  await panel.getByRole("button", { name: "Колбаға салу" }).click();
  await expect(panel.locator(".freelab-log")).toContainText("Реакция басталды");
  await panel.getByText("×20").click();

  await expect(panel.locator(".freelab-goal")).toContainText("Орындалды", { timeout: 20000 });
  await expect(panel.locator(".freelab-log")).toContainText("шектеуші реагент — Zn");
  await expect(panel.locator(".freelab-contents")).toContainText("ZnCl₂");

  await panel.scrollIntoViewIfNeeded();
  await panel.screenshot({ path: info.outputPath("freelab.png") });
  await panel.screenshot({ path: `test-results/screens/${info.project.name}/freelab.png` });

  // Болдырмау: соңғы әрекет (Zn) алынады, газ қайта 0
  await panel.getByRole("button", { name: "Болдырмау" }).click();
  await expect(panel.locator(".freelab-contents")).not.toContainText("ZnCl₂");
  await panel.getByRole("button", { name: "Қайта бастау" }).click();
  await expect(panel.getByText("Колба бос")).toBeVisible();
  expect(errors, errors.join("\n")).toEqual([]);
});

test("еркін зертхана: Cu + HCl — реакция жүрмейді", async ({ page }) => {
  await page.goto("/zerthana/ustel");
  const panel = page.locator("section.freelab");
  await panel.getByRole("button", { name: "Колбаға құю" }).click();
  await panel.getByText("Мыс жоңқасы, Cu").click();
  await panel.getByRole("button", { name: "Колбаға салу" }).click();
  await expect(panel.locator(".freelab-log")).toContainText("Реакция жүрмейді");
});
