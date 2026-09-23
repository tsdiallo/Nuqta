import { expect, test } from "@playwright/test";

test("opens an unvisited lesson from the precached curriculum while offline", async ({ page, context }) => {
  await page.goto("/parcours");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Parcours d’apprentissage" })).toBeVisible();

  await context.setOffline(true);
  await page.goto("/lecon/n0u1l1");

  await expect(page.getByRole("heading", { name: "On écrit de droite à gauche" })).toBeVisible();
});

test("shows the offline experience for an unknown offline route", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await context.setOffline(true);

  await page.goto("/route-qui-nexiste-pas");

  await expect(page.getByRole("heading", { name: "Vous êtes hors ligne" })).toBeVisible();
  await expect(page.getByText("This page could not be found")).toHaveCount(0);
});
