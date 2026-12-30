import { expect, test } from "@playwright/test";

import { toDateKey } from "./utils";

test("upgrades a phase-1 IndexedDB to v3 without losing existing data", async ({
  page,
}) => {
  const todayKey = toDateKey();

  // Same-origin static asset: no app JS runs, so we can create a legacy v1 DB.
  await page.goto("/icon.svg");
  await page.evaluate(async (dateKey) => {
    const timestamp = new Date().toISOString();

    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("my-progress", 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        database.createObjectStore("meta");
        database.createObjectStore("days", { keyPath: "date" });
        database.createObjectStore("weights", { keyPath: "date" });

        const transaction = request.transaction;
        if (!transaction) return;

        transaction.objectStore("days").put({
          date: dateKey,
          mode: "standard",
          tasks: [
            {
              id: "task_legacy_1",
              title: "旧版本留下的学习任务",
              category: "study",
              date: dateKey,
              startTime: "16:00",
              endTime: "16:20",
              notes: "第一阶段写下的小事",
              status: "pending",
              source: "custom",
              completedAt: null,
              createdAt: timestamp,
              updatedAt: timestamp,
            },
          ],
          reflection: "旧版本的小结",
          reflectionUpdatedAt: timestamp,
          generatedAt: timestamp,
          updatedAt: timestamp,
        });
        transaction.objectStore("weights").put({
          date: dateKey,
          weightKg: 52.3,
          updatedAt: timestamp,
        });
      };
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
  }, todayKey);

  // Opening the phase-2 app upgrades the database in place.
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();

  const legacyTask = page
    .locator("#today-tasks li[data-status]")
    .filter({ hasText: "旧版本留下的学习任务" });
  await expect(legacyTask).toBeVisible();
  await expect(legacyTask).toContainText("第一阶段写下的小事");
  await expect(page.getByTestId("weight-display")).toHaveText("52.3");
  await expect(page.getByTestId("weight-delta")).toHaveText("较起始 +0.3 kg");
  await expect(page.getByTestId("reflection-input")).toHaveValue(
    "旧版本的小结",
  );

  // The study page sees the same legacy day record and seeds the new chapters.
  await page.goto("/study");
  await expect(page.getByTestId("category-task-panel-study")).toBeVisible();
  await expect(
    page
      .locator(
        '[data-testid="category-task-panel-study"] li[data-status]',
      )
      .filter({ hasText: "旧版本留下的学习任务" }),
  ).toBeVisible();
  await page.getByTestId("tab-chapters").click();
  await expect(page.getByTestId("tab-chapters")).toContainText("0/13");

  // The career page seeds the four resume versions on the upgraded DB.
  await page.goto("/career");
  await expect(page.getByTestId("category-task-panel-career")).toBeVisible();
  await page.getByTestId("tab-resumes").click();
  await expect(page.locator('[data-testid="resume-card"]')).toHaveCount(4);

  // The fitness page seeds the exercise library and food database.
  await page.goto("/fitness");
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
  await page.getByTestId("tab-exercises").click();
  await expect(page.locator('[data-testid="library-exercise-card"]')).toHaveCount(
    13,
  );
  await page.getByTestId("tab-nutrition").click();
  await expect(page.locator("#nutrition-summary-heading")).toBeVisible();
  await page.getByTestId("nutrition-view-foods").click();
  await expect(page.locator('[data-testid="food-card"]')).toHaveCount(16);

  const databaseVersion = await page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const request = indexedDB.open("my-progress");
        request.onsuccess = () => {
          const version = request.result.version;
          request.result.close();
          resolve(version);
        };
        request.onerror = () => reject(request.error);
      }),
  );
  expect(databaseVersion).toBe(3);
});
