import type { Page } from "@playwright/test";

export const completed = { completed: true, score: 1, attempts: 1 };

// Writes a saved progress snapshot before the app loads it. Fields left out take their
// defaults, so the first-run name dialog still appears unless `profile` is given.
export async function seedProgress(page: Page, state: Record<string, unknown>) {
  await page.goto("/");
  await page.evaluate(async (partial) => {
    const request = indexedDB.open("keyval-store", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onupgradeneeded = () => request.result.createObjectStore("keyval");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction("keyval", "readwrite");
    transaction.objectStore("keyval").put({ version: 3, startedAt: new Date().toISOString(), ...partial }, "nuqta:learning-state:v1");
    await new Promise<void>((resolve, reject) => { transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); });
  }, state);
}
