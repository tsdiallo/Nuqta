import { expect, test, type Page } from "@playwright/test";
import { completed, seedProgress } from "./seed";

async function drawVisibleGuide(page: Page) {
  const canvas = page.getByLabel("Zone de tracé");
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  const runs = await canvas.evaluate((element) => {
    const target = element as HTMLCanvasElement;
    const context = target.getContext("2d");
    if (!context) return [];
    const image = context.getImageData(0, 0, target.width, target.height);
    const result: Array<[number, number, number]> = [];
    for (let y = 0; y < image.height; y += Math.max(1, Math.round(image.height / 32))) {
      let start = -1;
      for (let x = 0; x <= image.width; x += 1) {
        const visible = x < image.width && image.data[(y * image.width + x) * 4 + 3] > 20;
        if (visible && start < 0) start = x;
        if (!visible && start >= 0) {
          if (x - start >= 3) result.push([start / image.width, (x - 1) / image.width, y / image.height]);
          start = -1;
        }
      }
    }
    return result;
  });
  for (const [start, end, y] of runs) {
    await page.mouse.move(box.x + start * box.width, box.y + y * box.height);
    await page.mouse.down();
    await page.mouse.move(box.x + end * box.width, box.y + y * box.height, { steps: 3 });
    await page.mouse.up();
  }
  if (await page.getByRole("button", { name: "Vérifier mon tracé" }).isDisabled()) {
    const draw = async (points: Array<[number, number]>) => {
      await page.mouse.move(box.x + points[0][0] * box.width, box.y + points[0][1] * box.height);
      await page.mouse.down();
      for (const [x, y] of points.slice(1)) await page.mouse.move(box.x + x * box.width, box.y + y * box.height, { steps: 5 });
      await page.mouse.up();
    };
    await draw([[0.84, 0.35], [0.78, 0.58], [0.58, 0.7], [0.3, 0.68], [0.17, 0.52]]);
    await draw([[0.52, 0.24], [0.55, 0.24]]);
  }
}

test("learns from an error, completes the first lesson, and persists progress", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    for (const database of await indexedDB.databases()) {
      if (database.name) indexedDB.deleteDatabase(database.name);
    }
  });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-app-ready", "true");
  await page.getByRole("button", { name: "Plus tard" }).click();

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

  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Mémoriser" }).click();
  await page.getByRole("link", { name: /^Révisions/ }).click();
  await expect(page.getByText("Dans quel sens s'écrit la langue arabe ?")).toBeVisible();

  await page.getByRole("link", { name: "Profil" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter ma progression" }).click();
  expect((await download).suggestedFilename()).toMatch(/nuqta-progression-.*\.json/);

  await page.getByRole("button", { name: "Réinitialiser mes données" }).click();
  await page.getByRole("button", { name: "Annuler" }).click();
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Apprendre" }).click();
  await expect(page.getByText("1/5 leçons")).toBeVisible();

  await page.getByRole("link", { name: "Profil" }).click();
  await page.getByRole("button", { name: "Réinitialiser mes données" }).click();
  await page.getByRole("button", { name: "Tout effacer" }).click();
  await page.getByRole("button", { name: "Plus tard" }).click();
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Apprendre" }).click();
  await expect(page.getByText("0/5 leçons")).toBeVisible();
});

test("a letter lesson starts with discovery, audio, then scoreable tracing", async ({ page }) => {
  await seedProgress(page, { lessonProgress: { n0u1l1: completed } });
  await page.goto("/lecon/n0u2l1");
  await page.getByRole("button", { name: "Plus tard" }).click();
  await expect(page.getByRole("heading", { name: "Découvrir" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Écouter" })).toBeVisible();
  await page.getByRole("button", { name: "J’ai compris" }).click();
  if (await page.getByRole("heading", { name: "Écouter" }).count()) {
    await page.getByTestId("session-step").locator(".grid.gap-3 button").first().click();
    await page.getByRole("button", { name: "Continuer", exact: true }).click();
  }
  await expect(page.getByRole("heading", { name: "Tracer" })).toBeVisible();
  await expect(page.getByLabel("Zone de tracé")).toBeVisible();
  await expect(page.getByRole("button", { name: "Vérifier mon tracé" })).toBeDisabled();
  await expect(page.getByText(/ne contient pas encore de choix exploitables/i)).toHaveCount(0);
  const keyboardFallback = page.getByRole("button", { name: /je ne peux pas tracer/i });
  await keyboardFallback.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Étape non notée");
  await expect(page.getByText("0 XP")).toBeVisible();
});

test("completes a randomized letter session, delays a mistake, and shows rewards", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(async () => {
    const request = indexedDB.open("keyval-store", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onupgradeneeded = () => request.result.createObjectStore("keyval");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction("keyval", "readwrite");
    transaction.objectStore("keyval").put({
      version: 2,
      startedAt: new Date().toISOString(),
      lessonProgress: { n4u1l1: { completed: true, score: 1, attempts: 1 } },
      levelTests: Object.fromEntries(["n0", "n1", "n2", "n3"].map((id) => [id, { bestScore: 1, passed: true }])),
      mastery: {}, srsCards: {}, preferences: { weeklyGoal: 3, motion: "system" },
      profile: { firstName: null, onboardingSeen: true },
      gamification: { xp: 0, bestCombo: 0, skills: {} },
    }, "nuqta:learning-state:v1");
    await new Promise<void>((resolve, reject) => { transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); });
  });
  await page.goto("/lecon/n4u2l1");

  let failedId = "";
  let originalOrder: string[] = [];
  let stepsAfterFailure = 0;
  let challengeCaptured = false;
  const seenVariants = new Set<string>();
  for (let guard = 0; guard < 20 && !(await page.getByRole("heading", { name: "Leçon terminée !" }).count()); guard += 1) {
    const stage = await page.locator("header h2").textContent();
    const currentId = (await page.getByTestId("session-step").getAttribute("data-step-id")) ?? "";
    for (const variant of ["dictation", "assembly"]) if (currentId.includes(`:${variant}`)) seenVariants.add(variant);
    if (currentId.includes(":assembly")) {
      // نُور rebuilt tile by tile, right to left.
      for (const tile of ["نُ", "و", "ر"]) await page.getByRole("button", { name: `Lettre ${tile}` }).click();
      await expect(page.getByRole("group", { name: "Mot formé" })).toHaveText("نُور");
      await page.getByRole("button", { name: "Vérifier le mot" }).click();
      await expect(page.getByRole("status")).toContainText("Bonne réponse");
      await page.getByRole("button", { name: "Continuer", exact: true }).click();
      continue;
    }
    if (stage === "Découvrir") {
      await page.getByRole("button", { name: "J’ai compris" }).click();
      continue;
    }
    if (stage === "Tracer" || await page.getByLabel("Zone de tracé").count()) {
      await drawVisibleGuide(page);
      await page.getByRole("button", { name: "Vérifier mon tracé" }).click();
      await expect(page.getByRole("status")).toBeVisible();
      await page.getByRole("button", { name: "Continuer", exact: true }).click();
      continue;
    }

    const step = page.getByTestId("session-step");
    if (stage === "Défi final" && !challengeCaptured) {
      challengeCaptured = true;
      await page.screenshot({ path: "artifacts/qa/letter-challenge-390.png", fullPage: true });
    }
    const stepId = (await step.getAttribute("data-step-id")) ?? "";
    const choiceButtons = step.locator(".grid.gap-3 button");
    const choices = await choiceButtons.allTextContents();
    let correct = "ن";
    if (stepId.includes(":read")) correct = "noûr";
    else if (stepId.includes(":form")) {
      const question = (await step.locator("h2").last().textContent()) ?? "";
      correct = question.includes("initiale") ? "نـ" : question.includes("mediane") ? "ـنـ" : question.includes("finale") ? "ـن" : "ن";
    } else if (stepId.includes("n4u2l1ee2")) correct = "noûn";

    if (!failedId && choices.length > 1) {
      failedId = stepId;
      originalOrder = choices;
      await choiceButtons.filter({ hasNotText: new RegExp(`^${correct}$`) }).first().click();
    } else {
      if (failedId && stepId !== failedId) stepsAfterFailure += 1;
      if (stepId === failedId) {
        expect(stepsAfterFailure).toBeGreaterThan(0);
        expect(choices).not.toEqual(originalOrder);
      }
      await page.getByRole("button", { name: correct, exact: true }).click();
    }
    await page.getByRole("button", { name: "Continuer" }).click();
  }

  await expect(page.getByRole("heading", { name: "Leçon terminée !" })).toBeVisible();
  expect([...seenVariants].sort()).toEqual(["assembly", "dictation"]);
  await expect(page.getByText(/XP$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuer le parcours" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Refaire le défi" })).toBeVisible();
  await expect(page.getByText("Continuer sans notation")).toHaveCount(0);
  await page.screenshot({ path: "artifacts/qa/letter-result-390.png", fullPage: true });
});
