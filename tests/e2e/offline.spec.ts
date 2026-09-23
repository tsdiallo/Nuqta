import { expect, test } from "@playwright/test";

test("reopens the curriculum shell offline", async ({ page, context }) => {
  await page.goto("/parcours");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Parcours d’apprentissage" })).toBeVisible();

  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole("heading", { name: "Parcours d’apprentissage" })).toBeVisible();
});
