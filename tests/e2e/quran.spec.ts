import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { seedProgress } from "./seed";

// Silence (50 ms by default): recitation requests are answered locally, so the test needs no network.
function silentWav(ms = 50) {
  const samples = Math.round(8 * ms);
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write("RIFF", 0); buffer.writeUInt32LE(36 + samples * 2, 4); buffer.write("WAVE", 8);
  buffer.write("fmt ", 12); buffer.writeUInt32LE(16, 16); buffer.writeUInt16LE(1, 20); buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(8000, 24); buffer.writeUInt32LE(16000, 28); buffer.writeUInt16LE(2, 32); buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36); buffer.writeUInt32LE(samples * 2, 40);
  return buffer;
}

async function serveRecitation(page: Page, durationMs = 50) {
  const requested: string[] = [];
  const body = silentWav(durationMs);
  // Routed on the context so requests from the service worker are answered too (Chromium).
  await page.context().route(/everyayah\.com|audio\.qurancdn\.com|verses\.quran\.com/, async (route) => {
    requested.push(new URL(route.request().url()).pathname);
    // Like everyayah.com and audio.qurancdn.com, which allow cross-origin downloads.
    await route.fulfill({ status: 200, contentType: "audio/wav", headers: { "Access-Control-Allow-Origin": "*" }, body });
  });
  return requested;
}

const seriousViolations = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");

test("the Quran index lists the 114 surahs and finds one by name", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Coran" }).click();
  await expect(page.getByRole("heading", { name: "Le Coran" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Sourates" }).getByRole("listitem")).toHaveCount(114);
  expect(await seriousViolations(page)).toEqual([]);

  await page.getByRole("searchbox", { name: "Chercher une sourate" }).fill("baqara");
  await expect(page.getByRole("list", { name: "Sourates" }).getByRole("listitem")).toHaveCount(1);
  await page.getByRole("list", { name: "Sourates" }).getByRole("link", { name: /Al-Baqarah/ }).click();
  await expect(page.getByRole("heading", { name: "Al-Baqarah" })).toBeVisible();
  // Opening a verse by its address, e.g. from a bookmark or « Reprendre ».
  await page.goto("/coran");
  await page.goto("/coran/2#v142");
  // Al-Baqarah has 286 verses: first wait for them, then for the scroll to the verse.
  await expect(page.locator("#v142")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("#v142")).toBeInViewport({ timeout: 10_000 });
  await expect(page.getByRole("button", { name: "Lire depuis 142" })).toBeVisible();
  // The verses are drawn in steps; all of them end up on the page.
  await expect(page.locator("li.verse-item")).toHaveCount(286, { timeout: 15_000 });
});

test("learning to write the Quran: listen and copy a verse, write it from memory, then resume at the next one", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true }, preferences: { dailyGoal: 20, motion: "system", reminder: { enabled: false, time: "19:00" }, writing: { keyboard: "native", harakat: "ignored" } } });
  await serveRecitation(page);
  await page.goto("/coran");
  await page.getByRole("tab", { name: "Apprendre à écrire le Coran" }).click();
  await expect(page.getByRole("list", { name: "Parcours d’écriture" }).getByRole("listitem")).toHaveCount(114);
  await expect(page.getByRole("list", { name: "Parcours d’écriture" }).getByRole("listitem").nth(1)).toContainText("An-Nas");
  expect(await seriousViolations(page)).toEqual([]);
  await page.getByRole("link", { name: /Commencer Al-Fatihah/ }).click();

  await expect(page.getByRole("heading", { name: "Écoutez, puis recopiez" })).toBeVisible();
  const answer = page.getByRole("textbox", { name: "Votre verset en arabe" });
  await answer.fill("بسم الله الرحمن الرحيم");
  await answer.press("Enter");
  await expect(page.getByRole("heading", { name: "Écrivez-le de mémoire" })).toBeVisible();
  await expect(page.locator("[data-masked]")).toHaveCount(4);
  await answer.fill("بسم الله الرحمن الرحيم");
  await answer.press("Enter");
  await expect(page.getByText("Verset 2 · étape 1 sur 2")).toBeVisible();
  await expect(page.getByText("1/7 versets écrits de mémoire")).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);

  await page.reload();
  await expect(page.getByText("Verset 2 · étape 1 sur 2")).toBeVisible();
  await page.goto("/coran");
  await page.getByRole("tab", { name: "Apprendre à écrire le Coran" }).click();
  await expect(page.getByRole("link", { name: /Continuer Al-Fatihah · 1\/7 versets/ })).toBeVisible();
});

test("tajweed colors the text with a legend, and stays on after a reload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/coran/1");
  await expect(page.locator("li#v1")).toBeVisible();
  await expect(page.locator("li#v1 .tj-h")).toHaveCount(0);
  await page.getByRole("button", { name: "Couleurs du tajwid" }).click();
  await expect(page.locator("li#v1 .tj-h").first()).toBeVisible();
  await page.getByText("Légende du tajwid").click();
  await expect(page.getByText("Qalqala, rebond")).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
  await page.reload();
  await expect(page.locator("li#v1 .tj-h").first()).toBeVisible();
});

test("the reader recites verse after verse, says a word, and remembers where the learner stopped", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  const requested = await serveRecitation(page);
  await page.goto("/coran/1");
  await expect(page.getByRole("heading", { name: "Al-Fatihah" })).toBeVisible();
  await expect(page.locator("li#v7")).toContainText("le chemin de ceux que Tu as comblés");
  expect(await seriousViolations(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Continuous reading moves on by itself once a verse ends.
  await page.getByRole("button", { name: "Lire depuis 1" }).click();
  await expect.poll(() => requested).toContain("/data/Alafasy_128kbps/001002.mp3");
  expect(requested[0]).toBe("/data/Alafasy_128kbps/001001.mp3");
  await page.getByRole("button", { name: "Pause", exact: true }).click();

  // Word by word: touching the third word of verse 1:2 plays its own recording.
  await page.locator("li#v2 p[lang=ar] button").nth(2).click();
  await expect.poll(() => requested).toContain("/wbw/001_002_003.mp3");

  await page.getByRole("button", { name: "Traduction" }).click();
  await expect(page.locator("li#v7")).not.toContainText("le chemin");
  await page.reload();
  await expect(page.locator("li#v7")).toBeVisible();
  await expect(page.locator("li#v7")).not.toContainText("le chemin");

  await page.goto("/");
  await expect(page.getByRole("link", { name: /Le Coran Reprendre à la sourate 1, verset \d/ })).toBeVisible();
});

test("a verse can be rewritten, memorized with masking, bookmarked and added to the reviews", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true }, preferences: { dailyGoal: 20, motion: "system", reminder: { enabled: false, time: "19:00" }, writing: { keyboard: "native", harakat: "ignored" } } });
  await serveRecitation(page);
  await page.goto("/coran/1");
  const verse = page.locator("li#v2");
  await expect(verse).toContainText("Louange à Allah");

  // Rewrite from memory: the text is hidden, a wrong word is shown in the correction, then the right verse earns XP.
  await verse.getByRole("button", { name: "Écrire le verset 2" }).click();
  await verse.getByRole("switch", { name: "De mémoire" }).check();
  await expect(verse.locator("[data-masked]")).toHaveCount(4);
  const answer = verse.getByRole("textbox", { name: "Votre verset en arabe" });
  await answer.fill("الحمد لله ربي العلمين");
  await verse.getByRole("button", { name: "Vérifier" }).click();
  await expect(verse.getByText("Presque : voici la correction mot par mot")).toBeVisible();
  await expect(verse.locator('[data-status="extra"]')).toHaveCount(1);
  await expect(verse.locator('[data-status="missing"]')).toHaveCount(1);
  await answer.fill("الحمد لله رب العلمين");
  await answer.press("Enter");
  await expect(verse.getByText("Verset juste ! +10 XP")).toBeVisible();
  await verse.getByRole("button", { name: "Fermer" }).click();
  expect(await seriousViolations(page)).toEqual([]);

  // Progressive masking: one word in two, then a touch reveals a hidden word.
  await page.getByRole("button", { name: "Mémoriser : Texte complet" }).click();
  await expect(verse.getByRole("button", { name: "Mot 2 masqué" })).toBeVisible();
  await verse.getByRole("button", { name: "Mot 2 masqué" }).click();
  await expect(verse.getByRole("button", { name: "Mot 2 masqué" })).toHaveCount(0);

  await verse.getByRole("button", { name: "Favori, verset 2" }).click();
  await expect(verse.getByRole("button", { name: "Favori, verset 2" })).toHaveAttribute("aria-pressed", "true");
  await verse.getByRole("button", { name: "Réviser le verset 2" }).click();
  await expect(verse.getByRole("button", { name: "Verset 2 dans les révisions" })).toBeDisabled();

  await page.goto("/coran");
  await page.getByRole("tab", { name: "Mes versets" }).click();
  await expect(page.getByRole("list", { name: "Favoris" })).toContainText("Al-Fatihah · verset 2");

  await page.goto("/revisions");
  await expect(page.getByText("Al-Fatihah 1:2")).toBeVisible();
  await page.getByRole("button", { name: /voir la réponse/i }).click();
  const imported = await page.evaluate(async () => ((await (await fetch("/data/quran/sourates/001.json")).json()) as { verses: { words: string[] }[] }).verses[1].words.join(" "));
  await expect(page.getByText(imported, { exact: true })).toBeVisible();
});

test("translations are compared, verses annotated and collected, and goals follow the verses heard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await serveRecitation(page);

  // A goal first, from the suggestions.
  await page.goto("/coran?onglet=objectifs");
  await expect(page.getByRole("tab", { name: "Objectifs" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "+ 5 versets par jour" }).click();
  await expect(page.getByRole("progressbar", { name: "5 versets par jour" })).toHaveAttribute("aria-valuenow", "0");
  await page.getByRole("button", { name: "Ajouter l’objectif" }).click();
  await expect(page.getByRole("list", { name: "Mes objectifs" }).getByRole("listitem")).toHaveCount(2);
  expect(await seriousViolations(page)).toEqual([]);

  // Two translations side by side, each with its translator, unchanged, and the translator's notes.
  await page.goto("/coran/1");
  await page.getByRole("button", { name: "Réglages" }).click();
  const dialog = page.getByRole("dialog", { name: "Réglages de lecture" });
  await expect(dialog.getByRole("checkbox", { name: /Muhammad Hamidullah/ })).toBeDisabled();
  await dialog.getByRole("checkbox", { name: /Rachid Maach/ }).check();
  await expect(dialog.getByText("Centre Rowad de traduction (QuranEnc.com) · version 1.0.3")).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
  await dialog.getByRole("button", { name: "Fermer les réglages" }).click();
  const verse = page.locator("li#v2");
  const imported = await page.evaluate(async () => ((await (await fetch("/data/quran/traductions/maach/001.json")).json()) as [string, string][])[1]);
  await expect(verse.getByRole("region", { name: "Traduction Muhammad Hamidullah" })).toContainText("Louange à Allah");
  const maach = verse.getByRole("region", { name: "Traduction Rachid Maach" });
  await expect(maach.getByText(imported[0], { exact: true })).toBeVisible();
  await maach.getByText("Notes du traducteur").click();
  await expect(maach.getByText(imported[1], { exact: true })).toBeVisible();

  // A note on the verse, one on a word, and a new collection.
  await verse.getByRole("button", { name: "Notes et collections, verset 2" }).click();
  const study = verse.getByRole("region", { name: "Notes et collections, verset 2" });
  await study.getByRole("textbox", { name: "Note sur le verset 2" }).fill("La louange revient à Allah seul.");
  await study.getByRole("button", { name: "Enregistrer la note" }).click();
  await expect(study.getByText("Note enregistrée.")).toBeVisible();
  await study.getByLabel("Porte sur").selectOption({ index: 2 });
  await study.getByRole("textbox", { name: "Note sur le mot 2" }).fill("Allah");
  await study.getByRole("button", { name: "Enregistrer la note" }).click();
  await study.getByRole("textbox", { name: "Nom de la nouvelle collection" }).fill("Louanges");
  await study.getByRole("button", { name: "Créer" }).click();
  await expect(study.getByRole("checkbox", { name: "Louanges" })).toBeChecked();
  expect(await seriousViolations(page)).toEqual([]);
  await study.getByRole("button", { name: "Fermer" }).click();
  await expect(verse.getByText("La louange revient à Allah seul.")).toBeVisible();
  await expect(verse.getByText("Ma note sur le mot 2 :")).toBeAttached();

  // A verse heard to the end counts toward the goals.
  await page.locator("li#v1").getByRole("button", { name: "Écouter le verset 1" }).click();
  await expect(page.locator("li#v1").getByRole("button", { name: "Écouter le verset 1" })).toBeVisible();
  await page.goto("/coran?onglet=objectifs");
  await expect(page.getByRole("progressbar", { name: "5 versets par jour" })).toHaveAttribute("aria-valuenow", "1");

  await page.getByRole("tab", { name: "Mes versets" }).click();
  await expect(page.getByRole("list", { name: "Louanges" })).toContainText("Al-Fatihah · verset 2");
  await expect(page.getByRole("region", { name: "Mes notes" })).toContainText("La louange revient à Allah seul.");
  expect(await seriousViolations(page)).toEqual([]);

  await page.goto("/");
  await expect(page.getByRole("region", { name: "Objectifs Coran" })).toContainText("5 versets par jour");
});

test("the search finds verses by a French or Arabic word, with or without vowels", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/coran");
  const search = page.getByRole("searchbox", { name: "Chercher une sourate ou un verset" });
  const results = page.getByRole("list", { name: "Résultats de la recherche" });

  await search.fill("somnolence sommeil");
  await expect(results.getByRole("listitem")).toHaveCount(1);
  await expect(results).toContainText("Al-Baqarah · 2:255");
  expect(await seriousViolations(page)).toEqual([]);

  await search.fill("الصلاة");
  await expect(results.getByRole("link", { name: /Al-Baqarah · 2:3/ })).toBeVisible();
  const count = await page.getByRole("region", { name: "Versets trouvés" }).getByText(/^\d+ versets/).textContent();
  await search.fill("الصَّلَاةَ");
  await expect(page.getByRole("region", { name: "Versets trouvés" }).getByText(/^\d+ versets/)).toHaveText(count!);
  await expect(page.getByRole("button", { name: /Afficher plus/ })).toBeVisible();

  await results.getByRole("link", { name: /Al-Baqarah · 2:3/ }).click();
  await expect(page).toHaveURL(/\/coran\/2#v3$/);
  // Al-Baqarah is the longest surah (286 verses): give its file time to load on a slow machine.
  await expect(page.locator("li#v3")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("li#v3")).toBeInViewport();
});

test("the home shows where to resume, this week's study and the verses heard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  await seedProgress(page, {
    profile: { firstName: null, onboardingSeen: true },
    study: { seconds: { [today]: 720 } },
    quran: { lastRead: { surah: 18, verse: 10 }, reading: { verses: ["18:1", "18:2", "18:3"], days: { [today]: 3 }, today: { day: today, verses: ["18:1", "18:2", "18:3"] } } },
  });
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Reprendre la lecture Al-Kahf · verset 10/ })).toHaveAttribute("href", "/coran/18#v10");
  const week = page.getByRole("region", { name: "Cette semaine" });
  await expect(week).toContainText("12 min");
  await expect(week).toContainText("3versets du Coran écoutés ou écrits cette semaine");
  expect(await seriousViolations(page)).toEqual([]);
});

test("Mémoriser: an exercise session on a surah, recorded on the Apprendre levels", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  await expect(nav.getByRole("link")).toHaveText(["Accueil", "Coran", "Apprendre", "Mémoriser", "Profil"]);
  await nav.getByRole("link", { name: "Mémoriser" }).click();
  await expect(page.getByRole("heading", { name: "Mémoriser", level: 1 })).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
  await page.getByLabel("Choisir une sourate").selectOption("1");
  await page.getByRole("button", { name: "Commencer" }).click();
  await expect(page).toHaveURL(/\/coran\/1\/exercices$/);
  await expect(nav.getByRole("link", { name: "Mémoriser" })).toHaveAttribute("aria-current", "page");

  // Answers taken from the imported surah: the next verse, and the words in their order.
  const verses = await page.evaluate(async () => ((await (await fetch("/data/quran/sourates/001.json")).json()) as { verses: { words: string[] }[] }).verses.map((verse) => verse.words));
  let checkedA11y = false;
  for (let step = 0; step < 8; step += 1) {
    const title = await page.getByRole("heading", { level: 2 }).first().textContent();
    if (title === "Quel verset vient ensuite ?") {
      const verse = Number((await page.getByText(/^Après le verset \d+/).textContent())!.match(/\d+/)![0]);
      await page.getByRole("button", { name: verses[verse].join(" "), exact: true }).click();
      await expect(page.getByRole("status")).toHaveText("Juste !");
    } else if (title === "Remettez les mots dans l’ordre") {
      const verse = Number((await page.getByText(/^Verset \d+ · sens/).textContent())!.match(/\d+/)![0]);
      for (const word of verses[verse - 1]) await page.getByLabel("Mots à placer").getByRole("button", { name: word, exact: true }).first().click();
      await page.getByRole("button", { name: "Vérifier" }).click();
      await expect(page.getByRole("status")).toHaveText("Juste !");
    } else {
      await expect(page.locator("mark[data-target]")).toBeVisible();
      await page.getByRole("button", { pressed: false }).filter({ hasText: /[a-z]/ }).first().click();
      await expect(page.getByRole("status")).toBeVisible();
      // Every rule's colour, revealed after the answer, must stay readable.
      expect(await seriousViolations(page)).toEqual([]);
    }
    if (!checkedA11y) { expect(await seriousViolations(page)).toEqual([]); checkedA11y = true; }
    await page.getByRole("button", { name: step === 7 ? "Voir le résultat" : "Continuer" }).click();
  }
  const result = page.getByRole("region", { name: "Résultat" });
  await expect(result).toContainText("bonnes réponses");

  await nav.getByRole("link", { name: "Apprendre" }).click();
  const level = page.getByRole("list", { name: "Sourates : Lire des versets" });
  await expect(level.getByRole("listitem").first()).toContainText("Al-Fatihah");
  await expect(level.getByRole("listitem").first()).toContainText(/Meilleur score \d+ %|validée/);
});

test("a downloaded surah is recited offline, verse after verse, from the device", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  const requested = await serveRecitation(page);
  await page.goto("/coran/114");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect(page.locator("li#v6")).toBeVisible();

  await page.getByRole("button", { name: /Télécharger la récitation/ }).click();
  await expect(page.getByText("Récitation disponible hors ligne")).toBeVisible();
  expect(await page.evaluate(async () => (await (await caches.open("nuqta-quran-audio")).keys()).length)).toBe(6);
  expect(await seriousViolations(page)).toEqual([]);

  await context.setOffline(true);
  const before = requested.length;
  await page.getByRole("button", { name: "Lire depuis 1" }).click();
  await expect(page.locator("li#v6")).toHaveAttribute("aria-current", "true");
  await expect(page.getByText("Récitation indisponible")).toHaveCount(0);
  expect(requested.length).toBe(before);

  await context.setOffline(false);
  await page.getByRole("button", { name: "Supprimer la récitation téléchargée" }).click();
  await expect(page.getByRole("button", { name: /Télécharger la récitation/ })).toBeVisible();
});

test("navigation by reference, juz and page, and reader settings: reciter, repetitions, speed, text", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  const requested = await serveRecitation(page);
  await page.goto("/coran");

  // « 2:255 » jumps straight to the verse.
  const search = page.getByRole("searchbox", { name: /Chercher une sourate ou un verset/ });
  await search.fill("2:255");
  await expect(page.getByRole("link", { name: /Aller au verset 2:255/ })).toBeVisible();
  await search.press("Enter");
  await expect(page).toHaveURL(/\/coran\/2#v255$/);
  await expect(page.locator("#v255")).toBeVisible({ timeout: 15_000 });

  await page.goto("/coran");
  await page.getByRole("tab", { name: "Juz" }).click();
  await page.getByRole("link", { name: /^Juz 30 / }).click();
  await expect(page).toHaveURL(/\/coran\/78#v1$/);

  await page.goto("/coran");
  await page.getByRole("tab", { name: "Page" }).click();
  await page.getByLabel(/Aller à la page/).fill("604");
  await page.getByRole("button", { name: "Ouvrir" }).click();
  await expect(page).toHaveURL(/\/coran\/112#v1$/);

  // Reader settings: Al-Husary, three times each verse, half speed, larger Amiri Quran text.
  await page.goto("/coran/1");
  await expect(page.locator("li#v7")).toBeVisible();
  await expect(page.getByText("Page 1 · Juz 1")).toBeVisible();
  await page.getByRole("button", { name: "Réglages" }).click();
  const sheet = page.getByRole("dialog", { name: "Réglages de lecture" });
  await sheet.getByRole("radio", { name: /Mahmoud Khalil Al-Husary/ }).check();
  await sheet.getByRole("button", { name: "3 fois" }).click();
  await sheet.getByRole("button", { name: "0,5×" }).click();
  await sheet.getByRole("button", { name: "Très grand" }).click();
  await sheet.getByRole("button", { name: /Amiri Quran/ }).click();
  expect(await seriousViolations(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(page.locator("li#v1 p[lang=ar]")).toHaveClass(/font-quran/);
  await expect(page.getByRole("button", { name: "Répétitions : 3" })).toBeVisible();

  await page.getByRole("button", { name: "Lire depuis 1" }).click();
  await expect.poll(() => requested).toContain("/data/Husary_128kbps/001002.mp3");
  const verses = requested.filter((path) => path.startsWith("/data/Husary_128kbps/"));
  expect(verses.slice(0, 4)).toEqual(["001001", "001001", "001001", "001002"].map((name) => `/data/Husary_128kbps/${name}.mp3`));
  await page.getByRole("button", { name: "Pause", exact: true }).click();

  await page.reload();
  await expect(page.getByRole("button", { name: "Répétitions : 3" })).toBeVisible();
});

test("the recited word lights up, and « Écouter → répéter » leaves the learner a turn", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  // Three seconds per verse: long enough for the word timings of 1:1 (Alafasy) to play out.
  const requested = await serveRecitation(page, 3000);
  await page.goto("/coran/1");
  await expect(page.locator("li#v1")).toBeVisible();

  await page.locator("li#v1").getByRole("button", { name: "Écouter le verset 1" }).click();
  const lit = page.locator("li#v1 p[lang=ar] button.bg-saffron\\/40");
  await expect(lit).toHaveCount(1);
  await expect(lit).toHaveCount(0, { timeout: 8000 });

  await page.getByRole("button", { name: "Réglages" }).click();
  const sheet = page.getByRole("dialog", { name: "Réglages de lecture" });
  await sheet.getByRole("switch", { name: /Me laisser répéter/ }).check();
  await sheet.getByRole("button", { name: "3 s" }).click();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Lire depuis 1" }).click();
  await expect(page.getByRole("status").filter({ hasText: "À vous : récitez le verset" })).toBeVisible({ timeout: 8000 });
  expect(requested.filter((path) => path.endsWith("001002.mp3"))).toHaveLength(0);
  await expect.poll(() => requested.some((path) => path.endsWith("001002.mp3")), { timeout: 8000 }).toBe(true);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
});

test("« Mes coups de cœur »: Omar Hisham's whole surah in a small window, and Spotify offline", async ({ page, context }) => {
  // The video comes from YouTube: kept out of the test, only its address is checked.
  await page.route(/youtube(-nocookie)?\.com/, (route) => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/coran");
  const favorites = page.getByRole("region", { name: "Mes coups de cœur" });
  await expect(favorites.getByRole("link")).toHaveCount(2);
  await favorites.getByRole("link", { name: /Maryam/ }).click();
  await expect(page).toHaveURL(/\/coran\/19#coup-de-coeur$/);

  const card = page.getByRole("region", { name: "Mon coup de cœur" });
  await expect(card).toContainText("Omar Hisham Al-Arabi");
  await expect(card.getByRole("link", { name: "Sourate Maryam sur Spotify" })).toHaveAttribute("href", "https://open.spotify.com/track/440z6qH8GTYI32xCApmh9h");
  await card.getByRole("button", { name: "Écouter la sourate entière" }).click();
  const player = page.getByRole("dialog", { name: /Omar Hisham Al-Arabi/ });
  await expect(player.locator("iframe")).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/K-X0YrHhgq0?rel=0&playsinline=1");
  expect(await seriousViolations(page)).toEqual([]);
  await player.getByRole("button", { name: "Fermer le lecteur" }).click();
  await expect(player).toBeHidden();

  // Without a connection, the card points to Spotify instead of a player that cannot load.
  await context.setOffline(true);
  await expect(card.getByText(/Hors connexion/)).toBeVisible();
  await expect(card.getByRole("button", { name: "Écouter la sourate entière" })).toHaveCount(0);
  await context.setOffline(false);

  // Only these two surahs have one.
  await page.goto("/coran/1");
  await expect(page.getByRole("heading", { name: "Al-Fatihah", level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Mon coup de cœur" })).toHaveCount(0);
});
