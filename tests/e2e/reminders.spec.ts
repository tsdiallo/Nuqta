import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { seedProgress } from "./seed";

// The headless shell has no notification support in service workers; the full Chromium
// build (new headless mode) does, so these scenarios run on it.
test.use({ channel: "chromium" });

test("sets a daily reminder, keeps it after reload and exports it to a calendar", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await seedProgress(page, { profile: { firstName: null, onboardingSeen: true } });
  await page.goto("/profil");

  const reminder = page.getByRole("group", { name: "Rappel quotidien" });
  await reminder.getByLabel("Heure du rappel").fill("07:45");
  await reminder.getByRole("switch", { name: "Me rappeler de pratiquer" }).check();
  // Headless Chromium grants notifications but has no installed app: either outcome is reported.
  await expect(reminder.getByText(/Le navigateur choisit le moment exact|Ajoutez le rappel à votre calendrier/)).toBeVisible();

  await page.reload();
  await expect(reminder.getByRole("switch", { name: "Me rappeler de pratiquer" })).toBeChecked();
  await expect(reminder.getByLabel("Heure du rappel")).toHaveValue("07:45");

  const download = page.waitForEvent("download");
  await reminder.getByRole("button", { name: "Ajouter au calendrier" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("nuqta-rappel-quotidien.ics");
  const ics = await readFile((await file.path())!, "utf8");
  expect(ics).toContain("RRULE:FREQ=DAILY");
  expect(ics).toMatch(/DTSTART:\d{8}T074500/);
});

test("the service worker notifies once when the reminder is due and nothing was practiced", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  const localKey = () => new Date().toLocaleDateString("en-CA");
  const seedReminder = (days: Record<string, number>) => seedProgress(page, {
    profile: { firstName: null, onboardingSeen: true },
    preferences: { dailyGoal: 20, motion: "system", reminder: { enabled: true, time: "00:00" } },
    activity: { days, frozenDays: [], freezes: 0 },
  });

  await seedReminder({});
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  const cdp = await context.newCDPSession(page);
  const registrationId = new Promise<string>((resolve) => {
    cdp.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => {
      const active = registrations.find((registration: { scopeURL: string; isDeleted: boolean }) => !registration.isDeleted);
      if (active) resolve(active.registrationId);
    });
  });
  await cdp.send("ServiceWorker.enable");
  const origin = new URL(page.url()).origin;
  const sync = async () => {
    await cdp.send("ServiceWorker.dispatchPeriodicSyncEvent", { origin, registrationId: await registrationId, tag: "nuqta-daily-reminder" });
    await page.waitForTimeout(500);
  };
  const shown = () => page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications({ tag: "nuqta-daily-reminder" })).length);

  await sync();
  await expect.poll(shown).toBe(1);

  // Already reminded today: a second sync does not stack another notification.
  await page.evaluate(async () => { for (const notification of await (await navigator.serviceWorker.ready).getNotifications()) notification.close(); });
  await sync();
  expect(await shown()).toBe(0);

  // Practiced today: never reminded.
  await page.evaluate(async () => { await caches.delete("nuqta-reminder"); });
  await seedReminder({ [localKey()]: 10 });
  await sync();
  expect(await shown()).toBe(0);
});
