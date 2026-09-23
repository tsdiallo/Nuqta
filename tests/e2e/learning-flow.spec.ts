import { expect, test } from "@playwright/test";

test("learns from an error, completes the first lesson, and persists progress", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    for (const database of await indexedDB.databases()) {
      if (database.name) indexedDB.deleteDatabase(database.name);
    }
  });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");

  await page.getByRole("link", { name: "Continuer" }).click();
  await expect(page.getByRole("heading", { name: "Comprendre avant de pratiquer" })).toBeVisible();
  while (await page.getByRole("button", { name: "Notion suivante" }).count()) await page.getByRole("button", { name: "Notion suivante" }).click();
  await page.getByRole("button", { name: "Commencer les exercices" }).click();
  await expect(page.getByRole("heading", { name: "Dans quel sens s'écrit la langue arabe ?" })).toBeVisible();

  await page.getByRole("button", { name: "De gauche à droite" }).click();
  await expect(page.getByRole("status")).toContainText("On reprend ensemble");
  await page.getByRole("button", { name: "Continuer" }).click();

  await page.getByRole("button", { name: "Que la paix soit sur vous" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "28" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "De droite à gauche" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();

  await expect(page).toHaveURL(/\/parcours$/);
  await expect(page.getByText("1/5 leçons")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1/5 leçons")).toBeVisible();

  await page.getByRole("link", { name: "Révisions" }).click();
  await expect(page.getByText("Dans quel sens s'écrit la langue arabe ?")).toBeVisible();

  await page.getByRole("link", { name: "Profil" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter ma progression" }).click();
  expect((await download).suggestedFilename()).toMatch(/nuqta-progression-.*\.json/);

  await page.getByRole("button", { name: "Réinitialiser mes données" }).click();
  await page.getByRole("button", { name: "Annuler" }).click();
  await page.getByRole("link", { name: "Parcours" }).click();
  await expect(page.getByText("1/5 leçons")).toBeVisible();

  await page.getByRole("link", { name: "Profil" }).click();
  await page.getByRole("button", { name: "Réinitialiser mes données" }).click();
  await page.getByRole("button", { name: "Tout effacer" }).click();
  await page.getByRole("link", { name: "Parcours" }).click();
  await expect(page.getByText("0/5 leçons")).toBeVisible();
});

test("a listening lesson offers scored letter choices", async ({ page }) => {
  await page.goto("/lecon/n0u2l1");
  await expect(page.getByRole("heading", { name: "Comprendre avant de pratiquer" })).toBeVisible();
  while (await page.getByRole("button", { name: "Notion suivante" }).count()) {
    await page.getByRole("button", { name: "Notion suivante" }).click();
  }
  await page.getByRole("button", { name: "Commencer les exercices" }).click();

  await expect(page.getByRole("button", { name: "Écouter" })).toBeVisible();
  await expect(page.getByRole("button", { name: "ج" })).toBeVisible();
  expect(await page.locator("button").filter({ has: page.locator('[lang="ar"]') }).count()).toBeGreaterThanOrEqual(2);

  await page.getByRole("button", { name: "ج" }).click();
  await expect(page.getByRole("status")).toContainText("Bonne réponse !");
  await expect(page.getByText("Continuer sans notation")).toHaveCount(0);
});
