import { expect, test } from "@playwright/test";
import { seedProgress } from "./seed";

// A fake microphone, allowed without a prompt. PW_EXECUTABLE_PATH only serves local runs.
test.use({ launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"], ...(process.env.PW_EXECUTABLE_PATH ? { executablePath: process.env.PW_EXECUTABLE_PATH } : {}) } });

test("records the learner's recitation of a verse, keeps it on the device, and deletes it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/coran/1");
  const verse = page.locator("li#v2");
  await verse.getByRole("button", { name: "M’enregistrer, verset 2" }).click();
  await verse.getByRole("button", { name: "M’enregistrer", exact: true }).click();
  await expect(verse.getByRole("button", { name: /Arrêter/ })).toBeVisible();
  await page.waitForTimeout(1300);
  await verse.getByRole("button", { name: /Arrêter/ }).click();
  await expect(verse.getByRole("button", { name: /Ma récitation · 0:0[1-2]/ })).toBeVisible();
  await expect(verse.getByRole("button", { name: "Référence" })).toBeVisible();

  await page.reload();
  await page.locator("li#v2").getByRole("button", { name: "M’enregistrer, verset 2" }).click();
  await expect(page.locator("li#v2").getByRole("button", { name: /Ma récitation/ })).toBeVisible();
  await page.locator("li#v2").getByRole("button", { name: "Supprimer mon enregistrement" }).click();
  await expect(page.locator("li#v2").getByRole("button", { name: /Ma récitation/ })).toHaveCount(0);
});
