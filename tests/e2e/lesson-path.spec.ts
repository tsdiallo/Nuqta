import { expect, test, type Page } from "@playwright/test";

async function seed(page: Page, state: { lessonProgress: Record<string, unknown>; levelTests: Record<string, unknown> }) {
  await page.goto("/");
  await page.evaluate(async (partial) => {
    const request = indexedDB.open("keyval-store", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onupgradeneeded = () => request.result.createObjectStore("keyval");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction("keyval", "readwrite");
    transaction.objectStore("keyval").put({
      version: 3, startedAt: new Date().toISOString(), mastery: {}, srsCards: {},
      preferences: { dailyGoal: 20, motion: "system" }, profile: { firstName: null, onboardingSeen: true },
      gamification: { xp: 0, bestCombo: 0, skills: {} }, activity: { days: {}, frozenDays: [], freezes: 0 },
      ...partial,
    }, "nuqta:learning-state:v1");
    await new Promise<void>((resolve, reject) => { transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); });
  }, state);
}

const done = { completed: true, score: 1, attempts: 1 };

test("the level path shows done, current and locked lessons, and locks the test", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, { lessonProgress: { n0u1l1: done, n0u2l1: { ...done, score: 0.8 } }, levelTests: {} });
  await page.goto("/parcours/n0");

  await expect(page.getByRole("link", { name: /Leçon 1 : On écrit de droite à gauche, terminée/ })).toBeVisible();
  const current = page.getByRole("link", { name: /Leçon 3 : Lettres 11 à 20.*leçon en cours/ });
  await expect(current).toHaveAttribute("aria-current", "step");
  const locked = page.getByRole("link", { name: /Leçon 5 : .*verrouillée/ });
  await expect(locked).toHaveAttribute("aria-disabled", "true");
  await expect(locked).not.toHaveAttribute("href");
  await expect(page.getByText("2/5 leçons terminées")).toBeVisible();
  await expect(page.getByRole("group", { name: "Test de passage, verrouillé" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await current.click();
  await expect(page).toHaveURL(/\/lecon\/n0u2l2$/);

  // A later lesson cannot be opened by URL either.
  await page.goto("/lecon/n0u3l1");
  await expect(page.getByRole("heading", { name: "Étape encore verrouillée" })).toBeVisible();
});

test("a passed level earns a crown and moves the learner to the next level", async ({ page }) => {
  await seed(page, { lessonProgress: Object.fromEntries(["n0u1l1", "n0u2l1", "n0u2l2", "n0u2l3", "n0u3l1"].map((id) => [id, done])), levelTests: { n0: { bestScore: 0.9, passed: true } } });
  await page.goto("/parcours");
  await expect(page.getByText(/1 \/ \d+ couronnes/)).toBeVisible();
  await expect(page.getByRole("link", { name: /^Niveau 0 / })).toContainText("couronne obtenue");
  await expect(page.getByRole("link", { name: /^Niveau 1 / })).toContainText("En cours");

  await page.goto("/parcours/n0");
  await expect(page.getByRole("link", { name: "Test de passage, couronne obtenue" })).toBeVisible();
  await expect(page.getByText("Couronne obtenue · meilleur score 90 %")).toBeVisible();
});
