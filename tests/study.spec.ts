import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  addDaysToKey,
  alertDialog,
  formatExamDateLong,
  sheet,
  toDateKey,
} from "./utils";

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

async function openStudy(page: Page) {
  await page.goto("/study");
  await expect(
    page.getByRole("heading", { level: 1, name: "教资备考" }),
  ).toBeVisible();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await expect(page.getByTestId("category-task-panel-study")).toBeVisible();
}

async function switchStudyTab(
  page: Page,
  tab: "plan" | "chapters" | "exams" | "mistakes",
) {
  await page.getByTestId(`tab-${tab}`).click();
  await expect(page.getByTestId(`tab-${tab}`)).toHaveAttribute(
    "aria-selected",
    "true",
  );
}

function studyTaskRow(page: Page, title: string): Locator {
  return page
    .locator('[data-testid="category-task-panel-study"] li[data-status]')
    .filter({ hasText: title });
}

function chapterRow(page: Page, text: string): Locator {
  return page.locator('[data-testid="chapter-row"]').filter({ hasText: text });
}

async function getPressedWeek(page: Page): Promise<number> {
  const testId = await page
    .locator('[data-testid^="study-week-"][aria-pressed="true"]')
    .getAttribute("data-testid");
  return Number((testId ?? "study-week-1").replace("study-week-", ""));
}

test("12-week plan reads and writes the same study tasks as the dashboard", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();

  const homeStudyRow = page
    .locator('#today-tasks li[data-category="study"]')
    .first();
  const ariaLabel = await homeStudyRow
    .locator("button[aria-label^='编辑任务：']")
    .getAttribute("aria-label");
  const sharedTitle = (ariaLabel ?? "").replace("编辑任务：", "");
  expect(sharedTitle.length).toBeGreaterThan(0);

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "备考" })
    .click();
  await expect(page).toHaveURL(/\/study$/);
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await expect(page.getByTestId("category-task-panel-study")).toBeVisible();

  // 12 weeks, 7 days in the selected week.
  await expect(page.locator('[data-testid^="study-week-"]')).toHaveCount(12);
  await expect(page.locator('[data-testid^="study-day-"]')).toHaveCount(7);

  const currentWeek = await getPressedWeek(page);
  expect(currentWeek).toBeGreaterThanOrEqual(1);
  expect(currentWeek).toBeLessThanOrEqual(12);

  const today = toDateKey();
  await expect(page.getByTestId(`study-day-${today}`)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByTestId(`study-week-${currentWeek}`)).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  const goalsCard = page.locator(
    'section[aria-labelledby="weekly-goals-heading"]',
  );
  await expect(goalsCard).toContainText(`第 ${currentWeek} 周学习目标`);
  await expect(goalsCard).toContainText("周日复盘");

  // The same study task exists on the study page and is pending.
  const row = studyTaskRow(page, sharedTitle);
  await expect(row).toBeVisible();
  await expect(row).toHaveAttribute("data-status", "pending");

  await row.getByRole("checkbox").click();
  await expect(row).toHaveAttribute("data-status", "completed");
  await expect(page.getByTestId("category-task-progress-study")).toContainText(
    "已完成 1 /",
  );

  // Dashboard sees the completion.
  await page.getByRole("link", { name: "回到今日" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  const homeCompletedRow = page
    .locator("#today-tasks li[data-status]")
    .filter({ hasText: sharedTitle })
    .first();
  await expect(homeCompletedRow).toHaveAttribute("data-status", "completed");
  await expect(page.getByTestId("overall-progress")).toContainText(
    "已完成 1 /",
  );

  // Toggle it back on the dashboard; the study page must see that too.
  await homeCompletedRow.getByRole("checkbox").click();
  await expect(homeCompletedRow).toHaveAttribute("data-status", "pending");

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "备考" })
    .click();
  await expect(page.getByTestId("category-task-panel-study")).toBeVisible();
  await expect(studyTaskRow(page, sharedTitle)).toHaveAttribute(
    "data-status",
    "pending",
  );

  // Add a study task from the study module; it must appear on the dashboard.
  await page.getByTestId("add-study-task-button").click();
  const form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("task-title-input").fill("整理科目二易混知识点");
  await page.getByTestId("task-start-input").fill("16:00");
  await page.getByTestId("task-end-input").fill("16:20");
  await page
    .getByTestId("task-notes-input")
    .fill("只列容易混淆的 5 组概念");
  await page.getByTestId("task-submit-button").click();
  await expect(form).toHaveCount(0);
  await expect(studyTaskRow(page, "整理科目二易混知识点")).toBeVisible();

  await page.getByRole("link", { name: "回到今日" }).click();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  const homeCustomRow = page
    .locator("#today-tasks li[data-status]")
    .filter({ hasText: "整理科目二易混知识点" });
  await expect(homeCustomRow).toBeVisible();
  await expect(homeCustomRow).toContainText("16:00–16:20");
  await expect(homeCustomRow).toContainText("只列容易混淆的 5 组概念");

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await expect(
    page
      .locator("#today-tasks li[data-status]")
      .filter({ hasText: "整理科目二易混知识点" }),
  ).toBeVisible();
});

test("12-week calendar supports phases and editing tasks on another date", async ({
  page,
}) => {
  await openStudy(page);
  const today = toDateKey();
  const currentWeek = await getPressedWeek(page);
  const testWeek = currentWeek === 5 ? 6 : 5;
  const goalsCard = page.locator(
    'section[aria-labelledby="weekly-goals-heading"]',
  );

  // Week 5–8 phase.
  await page.getByTestId(`study-week-${testWeek}`).click();
  await expect(page.getByTestId(`study-week-${testWeek}`)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(goalsCard).toContainText(`第 ${testWeek} 周学习目标`);
  await expect(goalsCard).toContainText("专项训练和真题强化");
  await expect(goalsCard).toContainText("专项练习");

  // Week 9–12 phase.
  await page.getByTestId("study-week-9").click();
  await expect(page.getByTestId("study-week-9")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(goalsCard).toContainText("第 9 周学习目标");
  await expect(goalsCard).toContainText("限时模拟和查漏补缺");
  await expect(goalsCard).toContainText("限时");

  // Jump back to the current week and today.
  await page.getByTestId(`study-week-${testWeek}`).click();
  await page.getByTestId("go-current-week").click();
  await expect(page.getByTestId(`study-week-${currentWeek}`)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByTestId(`study-day-${today}`)).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Choose another week and a non-today date.
  await page.getByTestId(`study-week-${testWeek}`).click();
  const targetDay = page.locator('[data-testid^="study-day-"][data-date]').nth(2);
  const targetDate = await targetDay.getAttribute("data-date");
  expect(targetDate).toBeTruthy();
  expect(targetDate).not.toBe(today);
  await targetDay.click();
  await expect(targetDay).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("category-task-panel-study")).toBeVisible();

  // Add a task for that date.
  await page.getByTestId("add-study-task-button").click();
  const form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("task-title-input").fill("提前整理专项错题");
  await page.getByTestId("task-start-input").fill("16:00");
  await page.getByTestId("task-end-input").fill("16:20");
  await expect(page.getByTestId("task-submit-button")).toContainText(
    "添加到这一天",
  );
  await page.getByTestId("task-submit-button").click();
  await expect(form).toHaveCount(0);
  await expect(studyTaskRow(page, "提前整理专项错题")).toBeVisible();

  // Reload and return to the same week and date.
  await page.reload();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await page.getByTestId(`study-week-${testWeek}`).click();
  await page.getByTestId(`study-day-${targetDate}`).click();
  await expect(page.getByTestId("category-task-panel-study")).toBeVisible();
  const row = studyTaskRow(page, "提前整理专项错题");
  await expect(row).toBeVisible();

  // Edit it on the study page.
  await page
    .getByRole("button", { name: "编辑任务：提前整理专项错题", exact: true })
    .click();
  const editForm = sheet(page);
  await expect(editForm).toBeVisible();
  await page.getByTestId("task-title-input").fill("提前整理专项错题（修订）");
  await page.getByTestId("task-submit-button").click();
  await expect(editForm).toHaveCount(0);
  const editedRow = studyTaskRow(page, "提前整理专项错题（修订）");
  await expect(editedRow).toBeVisible();

  // Delete with second confirmation.
  await editedRow
    .getByRole("button", {
      name: "更多操作：提前整理专项错题（修订）",
      exact: true,
    })
    .click();
  await page.getByRole("menuitem", { name: "删除任务", exact: true }).click();
  await expect(alertDialog(page)).toBeVisible();
  await page.getByTestId("confirm-delete-panel-task-button").click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(studyTaskRow(page, "提前整理专项错题（修订）")).toHaveCount(0);

  await page.reload();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await page.getByTestId(`study-week-${testWeek}`).click();
  await page.getByTestId(`study-day-${targetDate}`).click();
  await expect(page.getByTestId("category-task-panel-study")).toBeVisible();
  await expect(studyTaskRow(page, "提前整理专项错题（修订）")).toHaveCount(0);
});

test("exam date setting validates, saves, updates, and clears", async ({
  page,
}) => {
  await openStudy(page);
  await expect(page.getByTestId("exam-date-display")).toHaveText(
    "还没设置具体日期",
  );

  await page.getByTestId("exam-date-trigger").click();
  const form = sheet(page);
  await expect(form).toBeVisible();

  const yesterday = await page.evaluate(() => {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  });
  await page.getByTestId("exam-date-input").fill(yesterday);
  await page.getByTestId("exam-date-save").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "考试日期不能早于今天" }),
  ).toBeVisible();

  const today = toDateKey();
  const quickDate = addDaysToKey(today, 90);
  await page.getByTestId("exam-date-quick-90").click();
  await expect(page.getByTestId("exam-date-input")).toHaveValue(quickDate);
  await page.getByTestId("exam-date-save").click();
  await expect(form).toHaveCount(0);

  await expect(page.getByTestId("exam-date-display")).toHaveText(
    formatExamDateLong(quickDate),
  );
  await expect(page.getByTestId("exam-date-hint")).toContainText(
    "距离考试还有 90 天",
  );
  await expect(page.getByTestId("exam-date-trigger")).toContainText("修改日期");

  await page.reload();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await expect(page.getByTestId("exam-date-display")).toHaveText(
    formatExamDateLong(quickDate),
  );

  await page.getByTestId("exam-date-trigger").click();
  await expect(page.getByTestId("exam-date-input")).toHaveValue(quickDate);
  await page.getByTestId("exam-date-clear").click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.getByTestId("exam-date-display")).toHaveText(
    "还没设置具体日期",
  );

  await page.reload();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await expect(page.getByTestId("exam-date-display")).toHaveText(
    "还没设置具体日期",
  );
  await expect(page.getByTestId("exam-date-trigger")).toContainText("设置日期");
});

test("chapter progress can be completed, added, renamed, and deleted", async ({
  page,
}) => {
  await openStudy(page);
  await switchStudyTab(page, "chapters");

  const subjectOne = page.getByTestId("subject-summary-subjectOne");
  const subjectTwo = page.getByTestId("subject-summary-subjectTwo");
  await expect(subjectOne).toContainText("0/5");
  await expect(subjectTwo).toContainText("0/8");
  await expect(page.getByTestId("tab-chapters")).toContainText("0/13");

  // Complete a seeded chapter.
  const conceptRow = chapterRow(page, "职业理念");
  await conceptRow.getByRole("checkbox").click();
  await expect(conceptRow).toHaveAttribute("data-completed", "true");
  await expect(subjectOne).toContainText("1/5");
  await expect(subjectOne).toContainText("20%");
  await expect(page.getByTestId("tab-chapters")).toContainText("1/13");

  await page.reload();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await switchStudyTab(page, "chapters");
  await expect(page.getByTestId("subject-summary-subjectOne")).toContainText(
    "1/5",
  );
  await expect(chapterRow(page, "职业理念")).toHaveAttribute(
    "data-completed",
    "true",
  );

  // Add a chapter to subject two.
  await page.getByTestId("add-chapter-subjectTwo").click();
  let form = sheet(page);
  await expect(form).toBeVisible();
  await expect(page.getByTestId("chapter-subject-subjectTwo")).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await page.getByTestId("chapter-submit-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "请输入章节名称" }),
  ).toBeVisible();
  await page.getByTestId("chapter-title-input").fill("地方教育法规选读");
  await page.getByTestId("chapter-submit-button").click();
  await expect(form).toHaveCount(0);

  const addedRow = chapterRow(page, "地方教育法规选读");
  await expect(addedRow).toBeVisible();
  await expect(page.getByTestId("subject-summary-subjectTwo")).toContainText(
    "0/9",
  );
  await expect(page.getByTestId("tab-chapters")).toContainText("1/14");

  // Rename it.
  await addedRow
    .getByRole("button", { name: "编辑章节：地方教育法规选读", exact: true })
    .click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await expect(page.getByTestId("chapter-title-input")).toHaveValue(
    "地方教育法规选读",
  );
  await page.getByTestId("chapter-title-input").fill("地方教育法规选读（补充）");
  await page.getByTestId("chapter-submit-button").click();
  await expect(form).toHaveCount(0);

  const editedRow = chapterRow(page, "地方教育法规选读（补充）");
  await expect(editedRow).toBeVisible();

  // Delete requires confirmation; cancel keeps it, confirm removes it.
  await editedRow
    .getByRole("button", {
      name: "更多操作：地方教育法规选读（补充）",
      exact: true,
    })
    .click();
  await page.getByRole("menuitem", { name: "删除章节", exact: true }).click();
  await expect(alertDialog(page)).toBeVisible();
  await alertDialog(page).getByRole("button", { name: "保留章节" }).click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(editedRow).toBeVisible();

  await editedRow
    .getByRole("button", {
      name: "更多操作：地方教育法规选读（补充）",
      exact: true,
    })
    .click();
  await page.getByRole("menuitem", { name: "删除章节", exact: true }).click();
  await page.getByTestId("confirm-delete-chapter-button").click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(editedRow).toHaveCount(0);
  await expect(page.getByTestId("tab-chapters")).toContainText("1/13");

  await page.reload();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await switchStudyTab(page, "chapters");
  await expect(page.getByTestId("tab-chapters")).toContainText("1/13");
  await expect(chapterRow(page, "地方教育法规选读（补充）")).toHaveCount(0);
  await expect(chapterRow(page, "职业理念")).toHaveAttribute(
    "data-completed",
    "true",
  );
});

test("exam records validate inputs, calculate stats, edit, delete, and persist", async ({
  page,
}) => {
  await openStudy(page);
  await switchStudyTab(page, "exams");
  await expect(page.getByText("还没有练习记录")).toBeVisible();

  // Add a real-exam record with validation.
  await page.getByTestId("add-exam-record-button").click();
  let form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("exam-submit-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "给这次练习起个名字吧" }),
  ).toBeVisible();

  await page.getByTestId("exam-kind-real").click();
  await page.getByTestId("exam-subject-subjectTwo").click();
  await page.getByTestId("exam-title-input").fill("2025 下半年真题（回忆版）");
  await page.getByTestId("exam-question-count-input").fill("20");
  await page.getByTestId("exam-correct-count-input").fill("24");
  await page.getByTestId("exam-submit-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "正确题数不能超过总题数" }),
  ).toBeVisible();

  await page.getByTestId("exam-correct-count-input").fill("16");
  await page.getByTestId("exam-score-input").fill("96");
  await page.getByTestId("exam-duration-input").fill("60");
  await page.getByTestId("exam-notes-input").fill("阅读题失分较多");
  await page.getByTestId("exam-submit-button").click();
  await expect(form).toHaveCount(0);

  const realCard = page
    .locator('[data-testid="exam-record-card"]')
    .filter({ hasText: "2025 下半年真题（回忆版）" });
  await expect(realCard).toBeVisible();
  await expect(realCard).toContainText("真题练习");
  await expect(realCard).toContainText("科目二");
  await expect(realCard).toContainText(/正确率\s*80%/);
  await expect(realCard).toContainText("正确 16 / 20 题");
  await expect(realCard).toContainText(/得分\s*96/);
  await expect(realCard).toContainText("用时 60 分钟");
  await expect(realCard).toContainText("阅读题失分较多");
  await expect(page.getByTestId("exam-record-count")).toContainText("1");
  await expect(page.getByTestId("exam-question-total")).toContainText("20");
  await expect(page.getByTestId("exam-average-accuracy")).toHaveText("80%");

  // Add a mock exam without a score.
  await page.getByTestId("add-exam-record-button").click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("exam-kind-mock").click();
  await page.getByTestId("exam-title-input").fill("第一次模拟考试");
  await page.getByTestId("exam-question-count-input").fill("30");
  await page.getByTestId("exam-correct-count-input").fill("21");
  await page.getByTestId("exam-submit-button").click();
  await expect(form).toHaveCount(0);

  const mockCard = page
    .locator('[data-testid="exam-record-card"]')
    .filter({ hasText: "第一次模拟考试" });
  await expect(mockCard).toBeVisible();
  await expect(mockCard).toContainText("模拟考试");
  await expect(page.getByTestId("exam-record-count")).toContainText("2");
  await expect(page.getByTestId("exam-question-total")).toContainText("50");
  await expect(page.getByTestId("exam-average-accuracy")).toHaveText("74%");

  // Add a subjective practice record (no "correct count" field).
  await page.getByTestId("add-exam-record-button").click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("exam-kind-subjective").click();
  await expect(page.getByTestId("exam-correct-count-input")).toHaveCount(0);
  await page.getByTestId("exam-title-input").fill("德育原则主观题");
  await page.getByTestId("exam-question-count-input").fill("2");
  await page.getByTestId("exam-score-input").fill("18.5");
  await page.getByTestId("exam-duration-input").fill("35");
  await page.getByTestId("exam-submit-button").click();
  await expect(form).toHaveCount(0);

  const subjectiveCard = page
    .locator('[data-testid="exam-record-card"]')
    .filter({ hasText: "德育原则主观题" });
  await expect(subjectiveCard).toBeVisible();
  await expect(subjectiveCard).toContainText("主观题练习");
  await expect(subjectiveCard).toContainText("完成 2 题");
  await expect(subjectiveCard).toContainText(/得分\s*18\.5/);
  await expect(page.getByTestId("exam-question-total")).toContainText("52");
  await expect(page.getByTestId("exam-average-accuracy")).toHaveText("74%");

  // Edit the real-exam record.
  await realCard
    .getByRole("button", {
      name: "编辑练习记录：2025 下半年真题（回忆版）",
      exact: true,
    })
    .click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await expect(page.getByTestId("exam-correct-count-input")).toHaveValue("16");
  await page.getByTestId("exam-correct-count-input").fill("18");
  await page.getByTestId("exam-submit-button").click();
  await expect(form).toHaveCount(0);
  await expect(realCard).toContainText(/正确率\s*90%/);
  await expect(page.getByTestId("exam-average-accuracy")).toHaveText("78%");

  // Delete the mock record with confirmation.
  await mockCard
    .getByRole("button", {
      name: "更多操作：第一次模拟考试",
      exact: true,
    })
    .click();
  await page.getByRole("menuitem", { name: "删除记录", exact: true }).click();
  await expect(alertDialog(page)).toBeVisible();
  await page.getByTestId("confirm-delete-exam-button").click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(mockCard).toHaveCount(0);
  await expect(page.getByTestId("exam-record-count")).toContainText("2");
  await expect(page.getByTestId("exam-question-total")).toContainText("22");
  await expect(page.getByTestId("exam-average-accuracy")).toHaveText("90%");

  // Everything persists after reload.
  await page.reload();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await switchStudyTab(page, "exams");
  await expect(
    page
      .locator('[data-testid="exam-record-card"]')
      .filter({ hasText: "2025 下半年真题（回忆版）" }),
  ).toContainText(/正确率\s*90%/);
  await expect(
    page
      .locator('[data-testid="exam-record-card"]')
      .filter({ hasText: "德育原则主观题" }),
  ).toBeVisible();
  await expect(
    page
      .locator('[data-testid="exam-record-card"]')
      .filter({ hasText: "第一次模拟考试" }),
  ).toHaveCount(0);
  await expect(page.getByTestId("exam-record-count")).toContainText("2");
  await expect(page.getByTestId("exam-average-accuracy")).toHaveText("90%");
});

test("mistake book supports adding, mastering, filtering, editing, deleting, and persistence", async ({
  page,
}) => {
  await openStudy(page);
  await switchStudyTab(page, "mistakes");
  await expect(page.getByText("错题本还是空的")).toBeVisible();

  await page.getByTestId("add-mistake-button").click();
  let form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("mistake-submit-button").click();
  await expect(
    form.getByRole("alert").filter({
      hasText: "请写下题目或它考查的知识点",
    }),
  ).toBeVisible();

  await page.getByTestId("mistake-subject-subjectTwo").click();
  await page
    .getByTestId("mistake-chapter-select")
    .selectOption({ label: "中学德育" });
  await page.getByTestId("mistake-source-input").fill("2025 下半年真题");
  await page
    .getByTestId("mistake-question-input")
    .fill("德育过程的基本规律有哪些？");
  await page
    .getByTestId("mistake-wrong-reason-input")
    .fill("漏掉了知情意行统一");
  await page
    .getByTestId("mistake-correct-idea-input")
    .fill("从活动与交往、知情意行统一等角度作答");
  await page.getByTestId("mistake-submit-button").click();
  await expect(form).toHaveCount(0);

  const card = page
    .locator('[data-testid="mistake-card"]')
    .filter({ hasText: "德育过程的基本规律有哪些？" });
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-mastered", "false");
  await expect(card).toContainText("科目二");
  await expect(card).toContainText("中学德育");
  await expect(card).toContainText("2025 下半年真题");
  await expect(card).toContainText("错因");
  await expect(card).toContainText("漏掉了知情意行统一");
  await expect(card).toContainText("正确思路");
  await expect(card).toContainText("从活动与交往、知情意行统一等角度作答");
  await expect(page.getByTestId("tab-mistakes")).toContainText("1");

  // Mark as mastered.
  await card.getByRole("checkbox").click();
  await expect(card).toHaveAttribute("data-mastered", "true");
  await expect(
    page.locator('section[aria-labelledby="mistake-book-heading"]'),
  ).toContainText("待复习 0 · 已掌握 1");

  // Filters.
  await page.getByTestId("mistake-filter-status-pending").click();
  await expect(page.locator('[data-testid="mistake-card"]')).toHaveCount(0);
  await expect(page.getByText("这个筛选下没有错题")).toBeVisible();

  await page.getByTestId("mistake-filter-status-mastered").click();
  await expect(
    page.locator('[data-testid="mistake-card"]').filter({ hasText: "德育过程" }),
  ).toBeVisible();

  await page.getByTestId("mistake-filter-subject-subjectOne").click();
  await expect(page.locator('[data-testid="mistake-card"]')).toHaveCount(0);
  await page.getByTestId("mistake-filter-subject-subjectTwo").click();
  await expect(
    page.locator('[data-testid="mistake-card"]').filter({ hasText: "德育过程" }),
  ).toBeVisible();

  await page.getByTestId("mistake-filter-subject-all").click();
  await page.getByTestId("mistake-filter-status-all").click();
  await expect(
    page.locator('[data-testid="mistake-card"]').filter({ hasText: "德育过程" }),
  ).toBeVisible();

  // Persist.
  await page.reload();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await switchStudyTab(page, "mistakes");
  const persistedCard = page
    .locator('[data-testid="mistake-card"]')
    .filter({ hasText: "德育过程的基本规律有哪些？" });
  await expect(persistedCard).toBeVisible();
  await expect(persistedCard).toHaveAttribute("data-mastered", "true");

  // Edit.
  await persistedCard
    .getByRole("button", { name: /^编辑错题：/ })
    .click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await expect(page.getByTestId("mistake-question-input")).toHaveValue(
    "德育过程的基本规律有哪些？",
  );
  await page
    .getByTestId("mistake-question-input")
    .fill("德育过程的基本规律有哪些？（已补充）");
  await page.getByTestId("mistake-wrong-reason-input").fill("审题太快，漏看关键词");
  await page.getByTestId("mistake-submit-button").click();
  await expect(form).toHaveCount(0);

  const editedCard = page
    .locator('[data-testid="mistake-card"]')
    .filter({ hasText: "德育过程的基本规律有哪些？（已补充）" });
  await expect(editedCard).toBeVisible();
  await expect(editedCard).toContainText("审题太快，漏看关键词");

  // Delete with second confirmation.
  await editedCard.getByRole("button", { name: /^更多操作：/ }).click();
  await page.getByRole("menuitem", { name: "删除错题", exact: true }).click();
  await expect(alertDialog(page)).toBeVisible();
  await alertDialog(page).getByRole("button", { name: "保留错题" }).click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(editedCard).toBeVisible();

  await editedCard.getByRole("button", { name: /^更多操作：/ }).click();
  await page.getByRole("menuitem", { name: "删除错题", exact: true }).click();
  await page.getByTestId("confirm-delete-mistake-button").click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(page.locator('[data-testid="mistake-card"]')).toHaveCount(0);
  await expect(page.getByText("错题本还是空的")).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await switchStudyTab(page, "mistakes");
  await expect(page.locator('[data-testid="mistake-card"]')).toHaveCount(0);
});
