import { expect, test } from "@playwright/test";

test("reviewing unlocks a badge, announced once and listed in the profile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(async () => {
    const card = (id: string, reps: number) => ({
      id, contentId: id, contentType: "exercise", front: `Question ${id}`, back: `Réponse ${id}`,
      due: new Date(Date.now() - 60_000).toISOString(), stability: 1, difficulty: 5, elapsedDays: 0, scheduledDays: 0,
      learningSteps: 0, reps, lapses: 0, state: 2,
    });
    const request = indexedDB.open("keyval-store", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onupgradeneeded = () => request.result.createObjectStore("keyval");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction("keyval", "readwrite");
    transaction.objectStore("keyval").put({
      version: 3, startedAt: new Date().toISOString(),
      lessonProgress: { n0u1l1: { completed: true, score: 0.9, attempts: 1 } }, levelTests: {}, mastery: {},
      srsCards: { "exercise:a": card("exercise:a", 10), "exercise:b": card("exercise:b", 9) },
      preferences: { dailyGoal: 20, motion: "system" }, profile: { firstName: null, onboardingSeen: true },
      gamification: { xp: 0, bestCombo: 0, skills: {} }, activity: { days: {}, frozenDays: [], freezes: 0 },
    }, "nuqta:learning-state:v1");
    await new Promise<void>((resolve, reject) => { transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); });
  });

  await page.goto("/revisions");
  await expect(page.getByText("2 cartes à revoir", { exact: false })).toBeVisible();
  // "Premiers pas" was already earned before this visit: it must not be announced.
  await expect(page.getByText("Nouveau badge !")).toHaveCount(0);

  await page.getByRole("button", { name: "Voir la réponse" }).click();
  await page.getByRole("button", { name: "Bien" }).click();
  await expect(page.getByText("Nouveau badge !")).toBeVisible();
  await expect(page.getByText("Mémoire solide")).toBeVisible();

  await page.getByRole("link", { name: "Profil" }).click();
  const badges = page.getByRole("region", { name: "Badges" });
  await expect(badges.getByRole("listitem", { name: /^Mémoire solide, obtenu/ })).toBeVisible();
  await expect(badges.getByRole("listitem", { name: /^Premiers pas, obtenu/ })).toBeVisible();
  await expect(badges.getByRole("listitem", { name: /^Collectionneur, 0 sur 5/ })).toBeVisible();
});
