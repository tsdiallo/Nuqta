import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { seedProgress } from "./seed";

test("the digits level opens after level 0 and teaches a digit from discovery to tracing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { levelTests: { n0: { bestScore: 1, passed: true } }, profile: { firstName: null, onboardingSeen: true } });

  await page.goto("/parcours");
  await page.getByRole("link", { name: /^Niveau 14 / }).click();
  await expect(page.getByRole("heading", { name: "Les chiffres arabes ٠ à ٩" })).toBeVisible();
  await page.getByRole("link", { name: /Leçon 1 : Chiffres ٠ à ٤, leçon en cours/ }).click();

  await expect(page.getByRole("heading", { name: "Découvrir" })).toBeVisible();
  const card = page.getByTestId("session-step");
  await expect(card).toContainText("Dans un nombre, les chiffres se lisent de gauche à droite");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole("button", { name: "J’ai compris" }).click();
  await expect(page.getByRole("heading", { name: "Tracer" })).toBeVisible();
  await expect(page.getByLabel("Zone de tracé")).toBeVisible();
});
