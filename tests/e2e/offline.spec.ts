import { expect, test } from "@playwright/test";
import { completed, seedProgress } from "./seed";

// A fresh learner always gets the welcome dialog once progress is loaded: wait for it.
async function dismissFirstRun(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "Plus tard" }).click();
  // Closed once the choice is saved, so a following navigation cannot bring it back.
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

test("opens an unvisited lesson from the precached curriculum while offline", async ({ page, context }) => {
  await page.goto("/parcours");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Parcours d’apprentissage" })).toBeVisible();
  await dismissFirstRun(page);

  await context.setOffline(true);
  await page.goto("/lecon/n0u1l1");

  await expect(page.getByRole("heading", { name: "On écrit de droite à gauche" })).toBeVisible();
});

test("opens a precached level through a client link while offline", async ({ page, context }) => {
  await page.goto("/parcours");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await dismissFirstRun(page);
  await context.setOffline(true);

  await page.getByRole("link", { name: /Niveau 0/ }).click();

  await expect(page).toHaveURL(/\/parcours\/n0$/);
  await expect(page.getByRole("heading", { name: "Découverte et alphabet" })).toBeVisible();
});

test("opens a non-prefetched precached lesson through a client link while offline", async ({ page, context }) => {
  await seedProgress(page, { lessonProgress: { n0u1l1: completed, n0u2l1: completed } });
  await page.goto("/parcours/n0");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await dismissFirstRun(page);
  await context.setOffline(true);

  await page.getByRole("link", { name: /Lettres 11 à 20/ }).click();

  await expect(page).toHaveURL(/\/lecon\/n0u2l2$/);
  await expect(page.getByRole("heading", { name: "Lettres 11 à 20 (ز → ف)" })).toBeVisible();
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
