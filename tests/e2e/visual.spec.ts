import { expect, test } from "@playwright/test";
import { completed, seedProgress } from "./seed";

for (const viewport of [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]) {
  test(`captures the home at ${viewport.width}px without overflow`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await seedProgress(page, { lessonProgress: { n0u1l1: completed } });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `artifacts/qa/home-${viewport.width}.png`, fullPage: true });
    await page.getByRole("button", { name: "Plus tard" }).click();
    // The dialog closes once the choice is saved: navigating earlier can race the IndexedDB write.
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.goto("/lecon/n0u2l1");
    await expect(page.getByRole("heading", { name: "Découvrir" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `artifacts/qa/discovery-${viewport.width}.png`, fullPage: true });
    await page.getByRole("button", { name: "J’ai compris" }).click();
    if (await page.getByRole("heading", { name: "Écouter" }).count()) {
      await page.getByTestId("session-step").locator(".grid.gap-3 button").first().click();
      await page.getByRole("button", { name: "Continuer", exact: true }).click();
    }
    await expect(page.getByLabel("Zone de tracé")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `artifacts/qa/trace-${viewport.width}.png`, fullPage: true });
  });
}

test("captures parcours, QCM, and a pointer-driven trace at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/parcours");
  await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
  // A learner without a first name always gets the welcome dialog: wait for it and close it.
  await page.getByRole("button", { name: "Plus tard" }).click();
  await page.screenshot({ path: "artifacts/qa/parcours-390.png", fullPage: true });

  await page.goto("/lecon/n0u1l1");
  await page.screenshot({ path: "artifacts/qa/course-390.png", fullPage: true });
  while (await page.getByRole("button", { name: "Notion suivante" }).count()) await page.getByRole("button", { name: "Notion suivante" }).click();
  await page.getByRole("button", { name: "Commencer les exercices" }).click();
  await page.screenshot({ path: "artifacts/qa/qcm-390.png", fullPage: true });

  await page.goto("/lecon/n1u1l1");
  await page.evaluate(async () => {
    const request = indexedDB.open("keyval-store", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => { request.onupgradeneeded = () => request.result.createObjectStore("keyval"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    const transaction = database.transaction("keyval", "readwrite");
    transaction.objectStore("keyval").put({ version: 1, startedAt: new Date().toISOString(), lessonProgress: {}, levelTests: { n0: { bestScore: 1, passed: true } }, mastery: {}, srsCards: {}, preferences: { weeklyGoal: 3, motion: "system" } }, "nuqta:learning-state:v1");
    await new Promise<void>((resolve, reject) => { transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); });
  });
  await page.reload();
  // A learner without a first name always gets the welcome dialog: wait for it and close it.
  await page.getByRole("button", { name: "Plus tard" }).click();
  await expect(page.getByRole("heading", { name: "Découvrir" })).toBeVisible();
  await page.getByRole("button", { name: "J’ai compris" }).click();
  if (await page.getByRole("heading", { name: "Écouter" }).count()) {
    await page.getByTestId("session-step").locator(".grid.gap-3 button").first().click();
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
  }

  const canvas = page.getByLabel("Zone de tracé");
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  const draw = async (points: [number, number][]) => {
    await page.mouse.move(box.x + points[0][0] * box.width, box.y + points[0][1] * box.height);
    await page.mouse.down();
    for (const [x, y] of points.slice(1)) await page.mouse.move(box.x + x * box.width, box.y + y * box.height, { steps: 4 });
    await page.waitForTimeout(90);
    await page.mouse.up();
  };
  await draw([[0.84, 0.35], [0.78, 0.58], [0.58, 0.7], [0.3, 0.68], [0.17, 0.52]]);
  await draw([[0.525, 0.82], [0.555, 0.82]]);
  await expect(page.getByRole("button", { name: "Vérifier mon tracé" })).toBeEnabled();
  await page.screenshot({ path: "artifacts/qa/trace-390.png", fullPage: true });
});

test("offers a pointer-driven trace for a letter without an editorial guide", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/lecon/n2u1l1");
  await page.evaluate(async () => {
    const request = indexedDB.open("keyval-store", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onupgradeneeded = () => request.result.createObjectStore("keyval");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction("keyval", "readwrite");
    transaction.objectStore("keyval").put(
      {
        version: 1,
        startedAt: new Date().toISOString(),
        lessonProgress: {},
        levelTests: {
          n0: { bestScore: 1, passed: true },
          n1: { bestScore: 1, passed: true },
        },
        mastery: {},
        srsCards: {},
        preferences: { weeklyGoal: 3, motion: "system" },
      },
      "nuqta:learning-state:v1",
    );
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  });
  await page.reload();
  // A learner without a first name always gets the welcome dialog: wait for it and close it.
  await page.getByRole("button", { name: "Plus tard" }).click();
  await expect(page.getByRole("heading", { name: "Découvrir" })).toBeVisible();
  await page.getByRole("button", { name: "J’ai compris" }).click();
  if (await page.getByRole("heading", { name: "Écouter" }).count()) {
    await page.getByTestId("session-step").locator(".grid.gap-3 button").first().click();
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
  }

  const canvas = page.getByLabel("Zone de tracé");
  await expect(canvas).toBeVisible();
  await expect(page.getByText("Tracé guidé en préparation")).toHaveCount(0);
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  const guideRuns = await canvas.evaluate((element) => {
    const target = element as HTMLCanvasElement;
    const context = target.getContext("2d");
    if (!context) return [];
    const image = context.getImageData(0, 0, target.width, target.height);
    const runs: Array<[number, number, number]> = [];
    for (let y = 0; y < image.height; y += Math.max(1, Math.round(image.height / 28))) {
      let start = -1;
      for (let x = 0; x <= image.width; x += 1) {
        const visible = x < image.width && image.data[(y * image.width + x) * 4 + 3] > 20;
        if (visible && start < 0) start = x;
        if (!visible && start >= 0) {
          if (x - start >= 3) runs.push([start / image.width, (x - 1) / image.width, y / image.height]);
          start = -1;
        }
      }
    }
    return runs;
  });
  expect(guideRuns.length).toBeGreaterThan(5);
  for (const [start, end, y] of guideRuns) {
    await page.mouse.move(box.x + start * box.width, box.y + y * box.height);
    await page.mouse.down();
    await page.mouse.move(box.x + end * box.width, box.y + y * box.height, { steps: 4 });
    await page.waitForTimeout(90);
    await page.mouse.up();
  }
  await expect(page.getByRole("button", { name: "Vérifier mon tracé" })).toBeEnabled();
  await page.getByRole("button", { name: "Vérifier mon tracé" }).click();
  await expect(page.getByRole("status")).toContainText("Bonne réponse !");
  await page.screenshot({ path: "artifacts/qa/trace-jim-390.png", fullPage: true });
});
