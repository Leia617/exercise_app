import { expect, test, type Locator, type Page } from "@playwright/test";

let pageErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  pageErrors = [];
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });
});

test.afterEach(async () => {
  expect(pageErrors, "uncaught browser errors").toEqual([]);
});

const TASK_ROW = "#today-tasks li[data-status]";

async function openHome(page: Page) {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: /慢慢来|早上好|中午好|下午好|晚上好|夜深了/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
}

function sheet(page: Page) {
  return page.locator('[data-slot="sheet-content"]');
}

function taskRow(page: Page, title: string): Locator {
  return page.locator(TASK_ROW).filter({ hasText: title });
}

async function addTask(
  page: Page,
  input: {
    title: string;
    category: "study" | "career" | "fitness";
    startTime: string;
    endTime: string;
    notes?: string;
  },
) {
  await page.getByTestId("add-task-button").click();
  const form = sheet(page);
  await expect(form).toBeVisible();

  await page.getByTestId("task-title-input").fill(input.title);
  await page.getByTestId(`task-category-${input.category}`).click();
  await page.getByTestId("task-start-input").fill(input.startTime);
  await page.getByTestId("task-end-input").fill(input.endTime);
  if (input.notes) {
    await page.getByTestId("task-notes-input").fill(input.notes);
  }

  await page.getByTestId("task-submit-button").click();
  await expect(form).toHaveCount(0);
  await expect(taskRow(page, input.title)).toBeVisible();
}

async function openTaskMenu(page: Page, title: string) {
  await page
    .getByRole("button", { name: `更多操作：${title}`, exact: true })
    .click();
  await expect(page.getByRole("menu")).toBeVisible();
}

async function readDayFromIndexedDb(page: Page, offsetDays: number) {
  return page.evaluate(async (offset) => {
    const target = new Date();
    target.setDate(target.getDate() + offset);
    const pad = (value: number) => String(value).padStart(2, "0");
    const dateKey = `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}`;

    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("my-progress");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    const day = await new Promise<{
      date: string;
      tasks: Array<{ title: string; source: string }>;
    } | null>((resolve, reject) => {
      const transaction = database.transaction("days", "readonly");
      const request = transaction.objectStore("days").get(dateKey);
      request.onsuccess = () =>
        resolve(
          (request.result as {
            date: string;
            tasks: Array<{ title: string; source: string }>;
          } | null) ?? null,
        );
      request.onerror = () => reject(request.error);
    });

    database.close();
    return { dateKey, day };
  }, offsetDays);
}

test("renders a calm, real dashboard with persisted first-run data", async ({
  page,
}, testInfo) => {
  await openHome(page);

  // Three core goal cards.
  for (const category of ["study", "career", "fitness"]) {
    await expect(page.getByTestId(`goal-card-${category}`)).toBeVisible();
  }

  // Auto-generated plan for today is present, not fabricated placeholder cards.
  const initialTaskCount = await page.locator(TASK_ROW).count();
  expect(initialTaskCount).toBeGreaterThanOrEqual(3);
  await expect(page.getByTestId("task-progress")).toContainText(
    `已完成 0 / ${initialTaskCount}`,
  );
  await expect(page.getByTestId("overall-progress")).toContainText(
    `已完成 0 / ${initialTaskCount}`,
  );

  // The whole-day timeline contains fixed protected/free blocks and real tasks.
  const timeline = page.getByRole("list", { name: "今日时间安排" });
  await expect(timeline).toBeVisible();
  expect(await timeline.locator(":scope > li").count()).toBeGreaterThanOrEqual(8);
  await expect(timeline).toContainText("午餐与休息");
  await expect(timeline).toContainText("不排任务");
  await expect(timeline).toContainText("晚餐与自由时间");
  await expect(timeline).toContainText("自由");

  // Baseline weight comes from the seeded profile, never a fake log.
  await expect(page.getByTestId("weight-display")).toHaveText("52.0");
  await expect(page.getByRole("heading", { name: "起始体重" })).toBeVisible();

  // Layout fits the viewport without horizontal scrolling.
  const metrics = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="主导航"] > div');
    const rect = nav?.getBoundingClientRect();
    return {
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      navBottom: rect?.bottom ?? 0,
      navWidth: rect?.width ?? 0,
      viewportHeight: window.innerHeight,
    };
  });
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
  expect(metrics.navBottom).toBeLessThanOrEqual(metrics.viewportHeight + 1);
  expect(metrics.navWidth).toBeLessThanOrEqual(metrics.innerWidth);

  // Reloading must not duplicate today's plan or lose the seeded profile.
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  expect(await page.locator(TASK_ROW).count()).toBe(initialTaskCount);

  await page.screenshot({
    path: `screenshots/${testInfo.project.name}-home.png`,
    fullPage: true,
  });
});

test("completing a task updates progress and survives reload", async ({
  page,
}) => {
  await openHome(page);
  const total = await page.locator(TASK_ROW).count();
  const firstStudyRow = page
    .locator(`${TASK_ROW}[data-category="study"]`)
    .first();
  const studyTitle = await firstStudyRow
    .locator("button[aria-label^='编辑任务：']")
    .getAttribute("aria-label");
  expect(studyTitle).toBeTruthy();
  const title = studyTitle!.replace("编辑任务：", "");

  await firstStudyRow.getByRole("checkbox").click();

  await expect(firstStudyRow).toHaveAttribute("data-status", "completed");
  await expect(firstStudyRow.getByRole("checkbox")).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(page.getByTestId("task-progress")).toContainText(
    `已完成 1 / ${total}`,
  );
  await expect(page.getByTestId("overall-progress")).toContainText(
    `已完成 1 / ${total}`,
  );
  await expect(
    page.getByTestId("goal-card-study").getByText("进行中"),
  ).toBeVisible();

  // The timeline reflects completion too.
  const timeline = page.getByRole("list", { name: "今日时间安排" });
  await expect(
    timeline.locator("li").filter({ hasText: title }).first(),
  ).toContainText("已完成");

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  const reloadedRow = taskRow(page, title);
  await expect(reloadedRow).toHaveAttribute("data-status", "completed");
  await expect(page.getByTestId("overall-progress")).toContainText(
    `已完成 1 / ${total}`,
  );

  // Un-completing returns the progress and also persists.
  await reloadedRow.getByRole("checkbox").click();
  await expect(reloadedRow).toHaveAttribute("data-status", "pending");
  await expect(page.getByTestId("overall-progress")).toContainText(
    `已完成 0 / ${total}`,
  );
  await page.reload();
  await expect(taskRow(page, title)).toHaveAttribute("data-status", "pending");
});

test("adds a task with validation, edits it, and persists changes", async ({
  page,
}) => {
  await openHome(page);
  const initialTotal = await page.locator(TASK_ROW).count();

  await page.getByTestId("add-task-button").click();
  const form = sheet(page);
  await expect(form).toBeVisible();

  // Empty title is rejected with inline guidance.
  await page.getByTestId("task-submit-button").click();
  await expect(form.getByRole("alert")).toContainText("给这件小事起个名字吧");

  // End before start is rejected.
  await page.getByTestId("task-title-input").fill("整理国企岗位清单");
  await page.getByTestId("task-category-career").click();
  await page.getByTestId("task-start-input").fill("16:00");
  await page.getByTestId("task-end-input").fill("15:30");
  await page.getByTestId("task-submit-button").click();
  await expect(form.getByRole("alert")).toContainText("结束时间需要晚于开始时间");

  // The protected lunch window cannot receive a task.
  await page.getByTestId("task-start-input").fill("12:10");
  await page.getByTestId("task-end-input").fill("12:30");
  await page.getByTestId("task-submit-button").click();
  await expect(form.getByRole("alert")).toContainText("午餐与休息时间");

  // Fix the time and save.
  await page.getByTestId("task-start-input").fill("16:00");
  await page.getByTestId("task-end-input").fill("16:20");
  await page.getByTestId("task-notes-input").fill("只看西南地区的机会");
  await page.getByTestId("task-submit-button").click();
  await expect(form).toHaveCount(0);

  const createdRow = taskRow(page, "整理国企岗位清单");
  await expect(createdRow).toBeVisible();
  await expect(createdRow).toContainText("求职");
  await expect(createdRow).toContainText("16:00–16:20");
  await expect(createdRow).toContainText("只看西南地区的机会");
  await expect(page.locator(TASK_ROW)).toHaveCount(initialTotal + 1);
  await expect(page.getByTestId("overall-progress")).toContainText(
    `已完成 0 / ${initialTotal + 1}`,
  );

  // Edit the task by tapping its content.
  await page
    .getByRole("button", { name: "编辑任务：整理国企岗位清单", exact: true })
    .click();
  const editForm = sheet(page);
  await expect(editForm).toBeVisible();
  await expect(page.getByTestId("task-title-input")).toHaveValue(
    "整理国企岗位清单",
  );
  await page.getByTestId("task-title-input").fill("整理西南地区国企岗位");
  await page.getByTestId("task-start-input").fill("16:30");
  await page.getByTestId("task-end-input").fill("16:50");
  await page.getByTestId("task-submit-button").click();
  await expect(editForm).toHaveCount(0);

  const editedRow = taskRow(page, "整理西南地区国企岗位");
  await expect(editedRow).toBeVisible();
  await expect(editedRow).toContainText("16:30–16:50");
  await expect(page.locator(TASK_ROW)).toHaveCount(initialTotal + 1);

  // Everything is still there after a full reload.
  await page.reload();
  await expect(taskRow(page, "整理西南地区国企岗位")).toContainText(
    "16:30–16:50",
  );
  await expect(
    taskRow(page, "整理西南地区国企岗位"),
  ).toContainText("只看西南地区的机会");
});

test("skip, undo, reschedule to tomorrow, and delete with confirmation", async ({
  page,
}) => {
  await openHome(page);
  const initialTotal = await page.locator(TASK_ROW).count();

  await addTask(page, {
    title: "给目标企业写一段自荐",
    category: "career",
    startTime: "16:00",
    endTime: "16:20",
    notes: "先写三句话就够",
  });

  const title = "给目标企业写一段自荐";
  const row = taskRow(page, title);

  // Skip: skipped items leave the denominator and never count as failure.
  await openTaskMenu(page, title);
  await page.getByRole("menuitem", { name: "跳过这项", exact: true }).click();
  await expect(row).toHaveAttribute("data-status", "skipped");
  await expect(row.getByRole("checkbox")).toHaveAttribute(
    "aria-checked",
    "mixed",
  );
  await expect(page.getByTestId("task-progress")).toContainText(
    `已完成 0 / ${initialTotal} · 已跳过 1`,
  );
  await expect(page.getByTestId("overall-progress")).toContainText(
    `已完成 0 / ${initialTotal}`,
  );

  // Reload keeps the skipped state.
  await page.reload();
  await expect(taskRow(page, title)).toHaveAttribute("data-status", "skipped");

  // The checkbox restores a skipped task.
  await taskRow(page, title).getByRole("checkbox").click();
  await expect(taskRow(page, title)).toHaveAttribute("data-status", "pending");
  await expect(page.getByTestId("task-progress")).toContainText(
    `已完成 0 / ${initialTotal + 1}`,
  );

  // Skip again, then use the toast's Undo action.
  await openTaskMenu(page, title);
  await page.getByRole("menuitem", { name: "跳过这项", exact: true }).click();
  const skipToast = page
    .locator("[data-sonner-toast]")
    .filter({ hasText: "已跳过" });
  await expect(skipToast).toBeVisible();
  await skipToast.getByRole("button", { name: "撤销" }).click();
  await expect(taskRow(page, title)).toHaveAttribute("data-status", "pending");

  // Move to tomorrow, then undo from the toast.
  await openTaskMenu(page, title);
  await page.getByRole("menuitem", { name: "移到明天", exact: true }).click();
  await expect(taskRow(page, title)).toHaveCount(0);
  const moveToast = page
    .locator("[data-sonner-toast]")
    .filter({ hasText: "已移到明天同一时间" });
  await expect(moveToast).toBeVisible();
  await moveToast.getByRole("button", { name: "撤销" }).click();
  await expect(taskRow(page, title)).toBeVisible();
  await expect(taskRow(page, title)).toHaveAttribute("data-status", "pending");

  // Move again without undo: tomorrow's record receives exactly the moved task.
  await openTaskMenu(page, title);
  await page.getByRole("menuitem", { name: "移到明天", exact: true }).click();
  await expect(taskRow(page, title)).toHaveCount(0);
  await expect(page.locator(TASK_ROW)).toHaveCount(initialTotal);

  await expect
    .poll(async () => {
      const { day } = await readDayFromIndexedDb(page, 1);
      return day?.tasks.filter((task) => task.title === title).length ?? 0;
    })
    .toBe(1);

  const { day: tomorrow } = await readDayFromIndexedDb(page, 1);
  const moved = tomorrow?.tasks.find((task) => task.title === title);
  expect(moved?.source).toBe("rescheduled");
  expect(
    tomorrow?.tasks.some(
      (task) => task.source === "template" && task.title !== title,
    ),
  ).toBe(true);

  await page.reload();
  await expect(taskRow(page, title)).toHaveCount(0);

  // Delete requires confirmation; cancel keeps the task.
  await addTask(page, {
    title: "临时删除测试任务",
    category: "study",
    startTime: "16:00",
    endTime: "16:20",
  });
  await openTaskMenu(page, "临时删除测试任务");
  await page.getByRole("menuitem", { name: "删除任务", exact: true }).click();

  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("删除这项任务？");
  await dialog.getByRole("button", { name: "保留任务" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(taskRow(page, "临时删除测试任务")).toBeVisible();

  await openTaskMenu(page, "临时删除测试任务");
  await page.getByRole("menuitem", { name: "删除任务", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByTestId("confirm-delete-button").click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(taskRow(page, "临时删除测试任务")).toHaveCount(0);

  await page.reload();
  await expect(taskRow(page, "临时删除测试任务")).toHaveCount(0);
});

test("rhythm switch regenerates template tasks, keeps custom tasks, and persists", async ({
  page,
}) => {
  await openHome(page);
  const customTitle = "今天只做这一件";
  await addTask(page, {
    title: customTitle,
    category: "study",
    startTime: "16:00",
    endTime: "16:20",
  });

  // Standard -> Light: confirm can be cancelled first.
  await page.getByTestId("day-mode-trigger").click();
  await expect(sheet(page)).toBeVisible();
  await page.getByTestId("mode-option-light").click();
  await page.getByTestId("mode-apply-button").click();

  const confirmDialog = page.getByRole("alertdialog");
  await expect(confirmDialog).toBeVisible();
  await expect(confirmDialog).toContainText("切换到轻量日？");
  await expect(confirmDialog).toContainText("手动添加或改期的任务会保留");
  await confirmDialog.getByRole("button", { name: "再想想" }).click();
  await expect(confirmDialog).toHaveCount(0);
  await expect(sheet(page)).toBeVisible();

  // Confirm the same switch.
  await page.getByTestId("mode-apply-button").click();
  await expect(confirmDialog).toBeVisible();
  await confirmDialog.getByRole("button", { name: "切换节奏" }).click();
  await expect(confirmDialog).toHaveCount(0);
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.getByTestId("day-mode-trigger")).toContainText("轻量日");

  await expect(page.locator(TASK_ROW)).toHaveCount(4);
  await expect(taskRow(page, "回看一个知识卡片")).toBeVisible();
  await expect(taskRow(page, "收藏一个真正想去的岗位")).toBeVisible();
  await expect(taskRow(page, "轻松散步或拉伸")).toBeVisible();
  await expect(taskRow(page, customTitle)).toBeVisible();
  await expect(page.getByTestId("overall-progress")).toContainText(
    "已完成 0 / 4",
  );

  // Complete one template task, then switch to Rest: completed template state is cleared.
  await taskRow(page, "回看一个知识卡片").getByRole("checkbox").click();
  await expect(taskRow(page, "回看一个知识卡片")).toHaveAttribute(
    "data-status",
    "completed",
  );
  await page.getByTestId("day-mode-trigger").click();
  await page.getByTestId("mode-option-rest").click();
  await page.getByTestId("mode-apply-button").click();
  await expect(page.getByRole("alertdialog")).toContainText("切换到休息日？");
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "切换节奏" })
    .click();

  await expect(page.getByTestId("day-mode-trigger")).toContainText("休息日");
  await expect(page.locator(TASK_ROW)).toHaveCount(1);
  await expect(taskRow(page, customTitle)).toBeVisible();
  await expect(taskRow(page, "回看一个知识卡片")).toHaveCount(0);
  await expect(page.getByTestId("overall-progress")).toContainText(
    "已完成 0 / 1",
  );
  await expect(page.getByTestId("goal-card-career")).toContainText("休息日");
  await expect(page.getByTestId("goal-card-fitness")).toContainText("休息日");
  await expect(page.getByTestId("encouragement")).toContainText("今天是休息日");

  // Rest persists after reload.
  await page.reload();
  await expect(page.getByTestId("day-mode-trigger")).toContainText("休息日");
  await expect(page.locator(TASK_ROW)).toHaveCount(1);
  await expect(taskRow(page, customTitle)).toBeVisible();

  // Rest -> Standard with only a custom task applies immediately (no template to reset).
  await page.getByTestId("day-mode-trigger").click();
  await page.getByTestId("mode-option-standard").click();
  await page.getByTestId("mode-apply-button").click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByTestId("day-mode-trigger")).toContainText("标准日");

  const standardTemplateCount = await page
    .locator(`${TASK_ROW}:not(:has-text("${customTitle}"))`)
    .count();
  expect(standardTemplateCount).toBeGreaterThanOrEqual(3);
  await expect(page.locator(TASK_ROW)).toHaveCount(standardTemplateCount + 1);
  await expect(taskRow(page, customTitle)).toBeVisible();
  await expect(taskRow(page, "科目一 · 综合素质")).toBeVisible();
});

test("weight entry validates, updates, and persists without fabricating history", async ({
  page,
}) => {
  await openHome(page);

  await page.getByTestId("weight-trigger").click();
  const form = sheet(page);
  await expect(form).toBeVisible();

  await page.getByTestId("weight-input").fill("12");
  await page.getByTestId("weight-save-button").click();
  await expect(form.getByRole("alert")).toContainText("30–200 kg");

  await page.getByTestId("weight-input").fill("abc");
  await page.getByTestId("weight-save-button").click();
  await expect(form.getByRole("alert")).toContainText("30–200 kg");

  await page.getByTestId("weight-input").fill("52.4");
  await page.getByTestId("weight-save-button").click();
  await expect(form).toHaveCount(0);

  await expect(page.getByRole("heading", { name: "今日体重" })).toBeVisible();
  await expect(page.getByTestId("weight-display")).toHaveText("52.4");
  await expect(page.getByTestId("weight-delta")).toHaveText("较起始 +0.4 kg");
  await expect(page.getByTestId("weight-trigger")).toContainText("修改");

  await page.reload();
  await expect(page.getByTestId("weight-display")).toHaveText("52.4");
  await expect(page.getByRole("heading", { name: "今日体重" })).toBeVisible();

  // Updating the same day overwrites rather than creating a second entry.
  await page.getByTestId("weight-trigger").click();
  await expect(page.getByTestId("weight-input")).toHaveValue("52.4");
  await page.getByTestId("weight-input").fill("51.8");
  await page.getByTestId("weight-save-button").click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.getByTestId("weight-display")).toHaveText("51.8");
  await expect(page.getByTestId("weight-delta")).toHaveText("较起始 -0.2 kg");

  await page.reload();
  await expect(page.getByTestId("weight-display")).toHaveText("51.8");
});

test("daily reflection auto-saves and survives reload", async ({ page }) => {
  await openHome(page);
  const reflection = page.getByTestId("reflection-input");
  const status = page.getByTestId("reflection-status");

  const firstNote = "今天按时吃了午饭，也算一点进展。";
  await reflection.fill(firstNote);
  await expect(status).toContainText("已保存", { timeout: 5000 });

  await page.reload();
  await expect(page.getByTestId("reflection-input")).toHaveValue(firstNote);

  const secondNote = `${firstNote} 明天继续按自己的节奏来。`;
  await page.getByTestId("reflection-input").fill(secondNote);
  await expect(page.getByTestId("reflection-status")).toContainText("已保存", {
    timeout: 5000,
  });

  await page.reload();
  await expect(page.getByTestId("reflection-input")).toHaveValue(secondNote);
  await expect(page.getByTestId("reflection-status")).toContainText(
    "自动保存到本机",
  );
});

test("goal cards filter today's tasks and can be cleared", async ({ page }) => {
  await openHome(page);
  const total = await page.locator(TASK_ROW).count();
  const studyCount = await page
    .locator(`${TASK_ROW}[data-category="study"]`)
    .count();
  const careerCount = await page
    .locator(`${TASK_ROW}[data-category="career"]`)
    .count();

  expect(studyCount).toBeGreaterThan(0);
  expect(careerCount).toBeGreaterThan(0);

  await page.getByTestId("goal-card-study").click();
  await expect(page.getByTestId("goal-card-study")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator(TASK_ROW)).toHaveCount(studyCount);
  await expect(page.getByTestId("clear-category-filter")).toBeVisible();
  await expect(page.locator(TASK_ROW).first()).toHaveAttribute(
    "data-category",
    "study",
  );

  await page.getByTestId("goal-card-career").click();
  await expect(page.locator(TASK_ROW)).toHaveCount(careerCount);
  await expect(page.locator(TASK_ROW).first()).toHaveAttribute(
    "data-category",
    "career",
  );

  await page.getByTestId("clear-category-filter").click();
  await expect(page.locator(TASK_ROW)).toHaveCount(total);
  await expect(page.getByTestId("goal-card-career")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});
