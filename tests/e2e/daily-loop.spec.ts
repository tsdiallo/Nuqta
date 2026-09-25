import { expect, test } from "@playwright/test";

test("shows the streak and daily goal, opens practice, and applies a new daily goal", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(async () => {
    const key = (offset: number) => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    };
    const request = indexedDB.open("keyval-store", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onupgradeneeded = () => request.result.createObjectStore("keyval");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction("keyval", "readwrite");
    transaction.objectStore("keyval").put({
      version: 3,
      startedAt: new Date().toISOString(),
      lessonProgress: { n0u1l1: { completed: true, score: 1, attempts: 1 } },
      levelTests: { n0: { bestScore: 1, passed: true } },
      mastery: { lettre_b: 0.3 },
      srsCards: {},
      preferences: { dailyGoal: 10, motion: "system" },
      profile: { firstName: "Mariam", onboardingSeen: true },
      gamification: { xp: 80, bestCombo: 3, skills: {} },
      activity: { days: { [key(-2)]: 20, [key(-1)]: 15 }, frozenDays: [], freezes: 1 },
    }, "nuqta:learning-state:v1");
    await new Promise<void>((resolve, reject) => { transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); });
  });
  await page.reload();

  const today = page.getByRole("region", { name: "Activité du jour" });
  await expect(today.getByText("jours de série")).toBeVisible();
  await expect(today.getByText("2", { exact: true })).toBeVisible();
  await expect(today.getByText("Pratiquez aujourd’hui pour la garder")).toBeVisible();
  await expect(today.getByText("1 gel de série")).toBeVisible();
  await expect(today.getByText("0 / 10 XP")).toBeVisible();

  await page.getByRole("link", { name: /Entraînement/ }).click();
  await expect(page).toHaveURL(/\/entrainement$/);
  await expect(page.getByRole("heading", { name: "Découvrir" })).toBeVisible();

  await page.goto("/profil");
  await page.getByText("Intense", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /Intense/ })).toBeChecked();
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Activité du jour" }).getByText("0 / 30 XP")).toBeVisible();
});
