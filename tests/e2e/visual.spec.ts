import { expect, test } from "@playwright/test";

for (const viewport of [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]) {
  test(`captures the home at ${viewport.width}px without overflow`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `artifacts/qa/home-${viewport.width}.png`, fullPage: true });
  });
}

test("captures parcours, QCM, and a pointer-driven trace at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/parcours");
  await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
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
  while (await page.getByRole("button", { name: "Notion suivante" }).count()) await page.getByRole("button", { name: "Notion suivante" }).click();
  await page.getByRole("button", { name: "Commencer les exercices" }).click();
  await page.getByRole("button", { name: "ب" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "bâ'" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "isolée" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();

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

  while (await page.getByRole("button", { name: "Notion suivante" }).count()) {
    await page.getByRole("button", { name: "Notion suivante" }).click();
  }
  await page.getByRole("button", { name: "Commencer les exercices" }).click();
  await page.getByRole("button", { name: "ج" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "djîm" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "isolée" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();

  const canvas = page.getByLabel("Zone de tracé");
  await expect(canvas).toBeVisible();
  await expect(page.getByText("Tracé guidé en préparation")).toHaveCount(0);
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.35);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.7, { steps: 12 });
  await page.waitForTimeout(90);
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Vérifier mon tracé" })).toBeEnabled();
  await page.screenshot({ path: "artifacts/qa/trace-jim-390.png", fullPage: true });
});
