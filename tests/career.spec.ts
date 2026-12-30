import { expect, test, type Locator, type Page } from "@playwright/test";

import { addDaysToKey, alertDialog, sheet, toDateKey } from "./utils";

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

interface JobInput {
  companyName: string;
  companyType?: string;
  jobTitle: string;
  location: string;
  salaryRange?: string;
  jobLink?: string;
  deadline?: string;
  requirements?: string;
  resumeName?: string;
  appliedDate?: string;
  status?: string;
  notes?: string;
}

async function openCareer(page: Page) {
  await page.goto("/career");
  await expect(
    page.getByRole("heading", { level: 1, name: "求职管理" }),
  ).toBeVisible();
  await expect(page.getByTestId("category-task-panel-career")).toBeVisible();
  await expect(page.locator("#jobs-heading")).toBeVisible();
}

function jobCard(page: Page, companyName: string): Locator {
  return page
    .locator('[data-testid="job-card"]')
    .filter({ hasText: companyName });
}

async function fillJobForm(page: Page, input: JobInput) {
  const form = sheet(page);
  await expect(form).toBeVisible();

  await page.getByTestId("job-company-name-input").fill(input.companyName);
  await page.getByTestId("job-title-input").fill(input.jobTitle);

  if (input.companyType) {
    await form
      .getByRole("radio", { name: input.companyType, exact: true })
      .click();
  }

  await page.getByTestId("job-location-input").fill(input.location);

  if (input.salaryRange) {
    await page.getByTestId("job-salary-input").fill(input.salaryRange);
  }
  if (input.jobLink) {
    await page.getByTestId("job-link-input").fill(input.jobLink);
  }
  if (input.deadline) {
    await page.getByTestId("job-deadline-input").fill(input.deadline);
  }
  if (input.status) {
    await page.getByTestId("job-status-select").selectOption(input.status);
  }
  if (input.resumeName) {
    await page
      .getByTestId("job-resume-select")
      .selectOption({ label: input.resumeName });
  }
  if (input.appliedDate) {
    await page.getByTestId("job-applied-date-input").fill(input.appliedDate);
  }
  if (input.requirements) {
    await page.getByTestId("job-requirements-input").fill(input.requirements);
  }
  if (input.notes) {
    await page.getByTestId("job-notes-input").fill(input.notes);
  }
}

async function addJob(page: Page, input: JobInput) {
  await page.getByTestId("add-job-button").click();
  await fillJobForm(page, input);
  await page.getByTestId("job-submit-button").click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(jobCard(page, input.companyName).first()).toBeVisible();
}

async function openJobForEdit(page: Page, companyName: string) {
  await page
    .getByRole("button", {
      name: new RegExp(`^编辑岗位：${companyName}`),
    })
    .click();
  await expect(sheet(page)).toBeVisible();
}

test("adds, validates, edits, advances, and deletes a job with persisted stats", async ({
  page,
}) => {
  await openCareer(page);
  await expect(page.getByText("还没有岗位记录")).toBeVisible();
  await expect(page.getByTestId("weekly-applications")).toContainText("0");

  // Required fields are validated.
  await page.getByTestId("add-job-button").click();
  const form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("job-submit-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "请输入企业名称" }),
  ).toBeVisible();
  await expect(
    form.getByRole("alert").filter({ hasText: "请输入岗位名称" }),
  ).toBeVisible();
  await expect(
    form.getByRole("alert").filter({ hasText: "请输入工作地点" }),
  ).toBeVisible();

  await page.getByTestId("job-company-name-input").fill("中国移动四川公司");
  await page.getByTestId("job-title-input").fill("综合管理岗");
  await form.getByRole("radio", { name: "中央企业", exact: true }).click();
  await page.getByTestId("job-location-input").fill("成都");
  await page.getByTestId("job-salary-input").fill("6000–7000 元/月");
  await page.getByTestId("job-link-input").fill("not-a-url");
  await page
    .getByTestId("job-resume-select")
    .selectOption({ label: "国企综合管理" });
  await page.getByTestId("job-notes-input").fill("通过校招官网投递");
  await page.getByTestId("job-submit-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "http:// 或 https://" }),
  ).toBeVisible();

  await page
    .getByTestId("job-link-input")
    .fill("https://example.com/jobs/1");
  await page.getByTestId("job-submit-button").click();
  await expect(form).toHaveCount(0);

  // Board shows all eight stages and the job starts in 待筛选.
  await expect(page.locator('[data-testid^="kanban-column-"]')).toHaveCount(8);
  await expect(page.getByTestId("kanban-column-screening")).toContainText(
    "中国移动四川公司",
  );
  await expect(page.getByTestId("kanban-count-screening")).toHaveText("1");
  await expect(page.getByTestId("kanban-count-applied")).toHaveText("0");
  await expect(page.getByTestId("weekly-applications")).toContainText("0");

  const card = jobCard(page, "中国移动四川公司");
  await expect(card).toContainText("综合管理岗");
  await expect(card).toContainText("中央企业");
  await expect(card).toContainText("成都");
  await expect(card).toContainText("6000–7000 元/月");
  await expect(card).toContainText("国企综合管理");

  // Refresh keeps the job.
  await page.reload();
  await expect(page.locator("#jobs-heading")).toBeVisible();
  await expect(page.getByTestId("kanban-column-screening")).toContainText(
    "中国移动四川公司",
  );

  // Edit: move to 已投递 with no applied date — the app fills today automatically.
  await openJobForEdit(page, "中国移动四川公司");
  await expect(page.getByTestId("job-company-name-input")).toHaveValue(
    "中国移动四川公司",
  );
  await expect(page.getByTestId("job-link-input")).toHaveValue(
    "https://example.com/jobs/1",
  );
  await page.getByTestId("job-status-select").selectOption("applied");
  await expect(
    sheet(page).getByText("保存时会自动把今天记为投递日期", { exact: false }),
  ).toBeVisible();
  await page.getByTestId("job-submit-button").click();
  await expect(sheet(page)).toHaveCount(0);

  await expect(page.getByTestId("kanban-column-applied")).toContainText(
    "中国移动四川公司",
  );
  await expect(page.getByTestId("kanban-count-screening")).toHaveText("0");
  await expect(page.getByTestId("kanban-count-applied")).toHaveText("1");
  await expect(page.getByTestId("weekly-applications")).toContainText("1");
  await expect(jobCard(page, "中国移动四川公司")).toContainText("投递");

  // List view shows full details, including notes and deadline.
  await page.getByTestId("job-view-list").click();
  await expect(page.getByTestId("job-view-list")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const listCard = jobCard(page, "中国移动四川公司");
  await expect(listCard).toContainText("已投递");
  await expect(listCard).toContainText("通过校招官网投递");
  await expect(listCard).toContainText("国企综合管理");

  // Quick advance to 笔试 on the card.
  await listCard.getByTestId("advance-job-button").click();
  await expect(jobCard(page, "中国移动四川公司")).toHaveAttribute(
    "data-status",
    "written",
  );
  await expect(jobCard(page, "中国移动四川公司")).toContainText("笔试");
  await expect(page.getByTestId("weekly-applications")).toContainText("1");

  // Edit again: add a deadline and change the salary.
  await openJobForEdit(page, "中国移动四川公司");
  const deadline = addDaysToKey(toDateKey(), 3);
  await page.getByTestId("job-deadline-input").fill(deadline);
  await page.getByTestId("job-salary-input").fill("6500–7500 元/月");
  await page.getByTestId("job-submit-button").click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(jobCard(page, "中国移动四川公司")).toContainText(
    "3 天后截止",
  );
  await expect(jobCard(page, "中国移动四川公司")).toContainText(
    "6500–7500 元/月",
  );

  // Everything persists after reload.
  await page.reload();
  await expect(page.locator("#jobs-heading")).toBeVisible();
  // View resets to board on reload.
  await expect(page.getByTestId("kanban-column-written")).toContainText(
    "中国移动四川公司",
  );
  await expect(page.getByTestId("weekly-applications")).toContainText("1");

  // Delete requires confirmation; cancel keeps both sheet and job.
  await openJobForEdit(page, "中国移动四川公司");
  await page.getByTestId("job-delete-request-button").click();
  await expect(alertDialog(page)).toBeVisible();
  await expect(alertDialog(page)).toContainText("删除这个岗位？");
  await alertDialog(page).getByRole("button", { name: "保留岗位" }).click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(sheet(page)).toBeVisible();

  await page.getByTestId("job-delete-request-button").click();
  await page.getByTestId("confirm-delete-job-button").click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(sheet(page)).toHaveCount(0);
  await expect(jobCard(page, "中国移动四川公司")).toHaveCount(0);
  await expect(page.getByText("还没有岗位记录")).toBeVisible();
  await expect(page.getByTestId("weekly-applications")).toContainText("0");

  await page.reload();
  await expect(page.locator("#jobs-heading")).toBeVisible();
  await expect(page.getByText("还没有岗位记录")).toBeVisible();
});

test("filters jobs by type, location, status and search across list and board", async ({
  page,
}) => {
  await openCareer(page);

  await addJob(page, {
    companyName: "国家电网四川电力",
    companyType: "中央企业",
    jobTitle: "人力资源岗",
    location: "成都",
    status: "applied",
    resumeName: "国企综合管理",
  });
  await addJob(page, {
    companyName: "成都外贸集团",
    companyType: "外贸与国际商务",
    jobTitle: "外贸业务员",
    location: "成都",
    status: "screening",
  });
  await addJob(page, {
    companyName: "重庆高校后勤集团",
    companyType: "高校及事业单位",
    jobTitle: "行政干事",
    location: "重庆",
    status: "interview",
    resumeName: "高校事业单位",
  });

  // Stats and board counts reflect the three jobs.
  await expect(page.getByTestId("weekly-applications")).toContainText("2");
  await expect(page.getByTestId("kanban-count-applied")).toHaveText("1");
  await expect(page.getByTestId("kanban-count-screening")).toHaveText("1");
  await expect(page.getByTestId("kanban-count-interview")).toHaveText("1");
  await expect(page.getByTestId("kanban-column-applied")).toContainText(
    "国家电网四川电力",
  );
  await expect(page.getByTestId("kanban-column-screening")).toContainText(
    "成都外贸集团",
  );
  await expect(page.getByTestId("kanban-column-interview")).toContainText(
    "重庆高校后勤集团",
  );

  await page.getByTestId("job-view-list").click();
  await expect(page.locator('[data-testid="job-card"]')).toHaveCount(3);

  // Filter by company type.
  await page.getByTestId("filter-company-type").click();
  await page.getByRole("menuitem", { name: "中央企业", exact: true }).click();
  await expect(page.locator('[data-testid="job-card"]')).toHaveCount(1);
  await expect(jobCard(page, "国家电网四川电力")).toBeVisible();
  await expect(page.locator("#jobs-heading").locator("..")).toContainText(
    "1 / 3 个岗位",
  );

  // Combine with a location that has no match.
  await page.getByTestId("filter-location").click();
  await page.getByRole("menuitem", { name: "重庆", exact: true }).click();
  await expect(page.locator('[data-testid="job-card"]')).toHaveCount(0);
  await expect(
    page.getByText("没有符合筛选条件的岗位"),
  ).toBeVisible();

  await page.getByTestId("empty-reset-job-filters").click();
  await expect(page.locator('[data-testid="job-card"]')).toHaveCount(3);

  // Filter by status.
  await page.getByTestId("filter-status").click();
  await page.getByRole("menuitem", { name: "面试", exact: true }).click();
  await expect(page.locator('[data-testid="job-card"]')).toHaveCount(1);
  await expect(jobCard(page, "重庆高校后勤集团")).toBeVisible();
  await page.getByTestId("reset-job-filters").click();
  await expect(page.locator('[data-testid="job-card"]')).toHaveCount(3);

  // Search by company / location keyword.
  await page.getByTestId("job-search-input").fill("外贸");
  await expect(page.locator('[data-testid="job-card"]')).toHaveCount(1);
  await expect(jobCard(page, "成都外贸集团")).toBeVisible();

  await page.getByTestId("job-search-input").fill("重庆");
  await expect(page.locator('[data-testid="job-card"]')).toHaveCount(1);
  await expect(jobCard(page, "重庆高校后勤集团")).toBeVisible();

  // Filters also apply to the Kanban board (only 重庆 matches).
  await page.getByTestId("job-view-board").click();
  await expect(page.locator('[data-testid^="kanban-column-"]')).toHaveCount(8);
  await expect(page.getByTestId("kanban-column-interview")).toContainText(
    "重庆高校后勤集团",
  );
  await expect(page.getByTestId("kanban-count-applied")).toHaveText("0");
  await expect(page.getByTestId("kanban-count-interview")).toHaveText("1");

  await page.getByTestId("job-search-input").fill("");
  await expect(page.getByTestId("kanban-count-applied")).toHaveText("1");
  await expect(page.getByTestId("kanban-count-screening")).toHaveText("1");
  await expect(page.getByTestId("kanban-count-interview")).toHaveText("1");

  // Persisted after reload.
  await page.reload();
  await expect(page.locator("#jobs-heading")).toBeVisible();
  await expect(page.getByTestId("weekly-applications")).toContainText("2");
  await expect(page.locator('[data-testid="job-card"]')).toHaveCount(3);
});

test("resume versions can be edited, added, assigned, unlinked on delete, and persisted", async ({
  page,
}) => {
  await openCareer(page);
  await page.getByTestId("tab-resumes").click();
  await expect(page.getByTestId("tab-resumes")).toHaveAttribute(
    "aria-selected",
    "true",
  );

  for (const name of [
    "国企综合管理",
    "外贸国际商务",
    "高校事业单位",
    "互联网 AI 产品",
  ]) {
    await expect(
      page.locator('[data-testid="resume-card"]').filter({ hasText: name }),
    ).toBeVisible();
  }
  await expect(page.locator('[data-testid="resume-card"]')).toHaveCount(4);

  // Edit the seeded 国企综合管理 version.
  await page
    .getByRole("button", { name: "编辑简历版本：国企综合管理", exact: true })
    .click();
  let form = sheet(page);
  await expect(form).toBeVisible();
  await expect(page.getByTestId("resume-name-input")).toHaveValue(
    "国企综合管理",
  );
  await page.getByTestId("resume-url-input").fill("not-a-url");
  await page.getByTestId("resume-submit-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "http:// 或 https://" }),
  ).toBeVisible();

  await page
    .getByTestId("resume-url-input")
    .fill("https://example.com/resume/soe");
  await page
    .getByTestId("resume-suitable-input")
    .fill("国企与央企综合管理岗位");
  await page
    .getByTestId("resume-notes-input")
    .fill("突出公文写作与组织协调");
  await page.getByTestId("resume-submit-button").click();
  await expect(form).toHaveCount(0);

  const soeCard = page
    .locator('[data-testid="resume-card"]')
    .filter({ hasText: "国企综合管理" });
  await expect(soeCard).toContainText("国企与央企综合管理岗位");
  await expect(soeCard).toContainText("突出公文写作与组织协调");
  await expect(
    soeCard.getByRole("link", { name: "打开简历文件" }),
  ).toHaveAttribute("href", "https://example.com/resume/soe");

  // Add a job that uses this resume version.
  await page.getByTestId("tab-jobs").click();
  await addJob(page, {
    companyName: "四川能源投资集团",
    companyType: "国有企业",
    jobTitle: "综合行政岗",
    location: "成都",
    resumeName: "国企综合管理",
  });

  // Version usage count updates; deleting warns and unlinks the job.
  await page.getByTestId("tab-resumes").click();
  await expect(
    page.locator('[data-testid="resume-card"]').filter({ hasText: "国企综合管理" }),
  ).toContainText("用于 1 个岗位");

  await page
    .getByRole("button", { name: "更多操作：国企综合管理", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "删除版本", exact: true }).click();
  await expect(alertDialog(page)).toContainText("正在被 1 个岗位使用");
  await expect(alertDialog(page)).toContainText("暂不选择");
  await alertDialog(page).getByRole("button", { name: "保留版本" }).click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(
    page.locator('[data-testid="resume-card"]').filter({ hasText: "国企综合管理" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "更多操作：国企综合管理", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "删除版本", exact: true }).click();
  await page.getByTestId("confirm-delete-resume-button").click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(
    page.locator('[data-testid="resume-card"]').filter({ hasText: "国企综合管理" }),
  ).toHaveCount(0);
  await expect(page.locator('[data-testid="resume-card"]')).toHaveCount(3);
  await expect(page.getByTestId("tab-resumes")).toContainText("3");

  await page.getByTestId("tab-jobs").click();
  const jobAfterUnlink = jobCard(page, "四川能源投资集团");
  await expect(jobAfterUnlink).toBeVisible();
  await expect(jobAfterUnlink).not.toContainText("国企综合管理");

  // Add a new version.
  await page.getByTestId("tab-resumes").click();
  await page.getByTestId("add-resume-version-button").click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("resume-submit-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "请输入简历版本名称" }),
  ).toBeVisible();
  await page.getByTestId("resume-name-input").fill("产品运营专用版");
  await page
    .getByTestId("resume-suitable-input")
    .fill("AI 产品运营与项目助理");
  await page.getByTestId("resume-submit-button").click();
  await expect(form).toHaveCount(0);

  const newCard = page
    .locator('[data-testid="resume-card"]')
    .filter({ hasText: "产品运营专用版" });
  await expect(newCard).toBeVisible();
  await expect(newCard).toContainText("还没有文件链接");
  await expect(page.locator('[data-testid="resume-card"]')).toHaveCount(4);

  // Persisted after reload.
  await page.reload();
  await expect(page.getByTestId("tab-resumes")).toBeVisible();
  await page.getByTestId("tab-resumes").click();
  await expect(
    page
      .locator('[data-testid="resume-card"]')
      .filter({ hasText: "产品运营专用版" }),
  ).toBeVisible();
  await expect(
    page.locator('[data-testid="resume-card"]').filter({ hasText: "国企综合管理" }),
  ).toHaveCount(0);
  await expect(page.locator('[data-testid="resume-card"]')).toHaveCount(4);
});

test("today's career tasks are shared with the dashboard in both directions", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();

  const homeCareerRow = page
    .locator('#today-tasks li[data-category="career"]')
    .first();
  const ariaLabel = await homeCareerRow
    .locator("button[aria-label^='编辑任务：']")
    .getAttribute("aria-label");
  const sharedTitle = (ariaLabel ?? "").replace("编辑任务：", "");
  expect(sharedTitle.length).toBeGreaterThan(0);

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "求职" })
    .click();
  await expect(page).toHaveURL(/\/career$/);
  await expect(page.getByTestId("category-task-panel-career")).toBeVisible();

  const careerPanel = page.getByTestId("category-task-panel-career");
  const row = careerPanel.locator("li[data-status]").filter({ hasText: sharedTitle });
  await expect(row).toHaveAttribute("data-status", "pending");
  await row.getByRole("checkbox").click();
  await expect(row).toHaveAttribute("data-status", "completed");
  await expect(page.getByTestId("category-task-progress-career")).toContainText(
    "已完成 1 /",
  );

  await page.getByRole("link", { name: "回到今日" }).click();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  const homeCompleted = page
    .locator("#today-tasks li[data-status]")
    .filter({ hasText: sharedTitle })
    .first();
  await expect(homeCompleted).toHaveAttribute("data-status", "completed");
  await expect(page.getByTestId("overall-progress")).toContainText(
    "已完成 1 /",
  );

  // Toggle it back from the dashboard; the career module must reflect it.
  await homeCompleted.getByRole("checkbox").click();
  await expect(homeCompleted).toHaveAttribute("data-status", "pending");
  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "求职" })
    .click();
  await expect(page.getByTestId("category-task-panel-career")).toBeVisible();
  await expect(
    page
      .getByTestId("category-task-panel-career")
      .locator("li[data-status]")
      .filter({ hasText: sharedTitle }),
  ).toHaveAttribute("data-status", "pending");

  // Add a career task from the career page; it appears on the dashboard.
  await page.getByTestId("add-career-task-button").click();
  const form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("task-title-input").fill("给目标企业写一段自荐");
  await page.getByTestId("task-start-input").fill("16:00");
  await page.getByTestId("task-end-input").fill("16:20");
  await page.getByTestId("task-notes-input").fill("先写三句话就够");
  await page.getByTestId("task-submit-button").click();
  await expect(form).toHaveCount(0);
  await expect(
    page
      .getByTestId("category-task-panel-career")
      .locator("li[data-status]")
      .filter({ hasText: "给目标企业写一段自荐" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "回到今日" }).click();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  const homeCustom = page
    .locator("#today-tasks li[data-status]")
    .filter({ hasText: "给目标企业写一段自荐" });
  await expect(homeCustom).toBeVisible();
  await expect(homeCustom).toContainText("16:00–16:20");
  await expect(homeCustom).toContainText("先写三句话就够");

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await expect(
    page
      .locator("#today-tasks li[data-status]")
      .filter({ hasText: "给目标企业写一段自荐" }),
  ).toBeVisible();
});

test("kanban cards can be dragged between stages on desktop", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop-chrome",
    "Drag and drop is a desktop enhancement; mobile uses the advance button and edit form.",
  );

  await openCareer(page);
  await addJob(page, {
    companyName: "拖拽测试企业",
    companyType: "国有企业",
    jobTitle: "综合管理岗",
    location: "成都",
  });

  const card = jobCard(page, "拖拽测试企业");
  await expect(card).toHaveAttribute("data-status", "screening");

  await card.dragTo(page.getByTestId("kanban-column-preparing"));
  await expect(jobCard(page, "拖拽测试企业")).toHaveAttribute(
    "data-status",
    "preparing",
  );
  await expect(page.getByTestId("kanban-count-preparing")).toHaveText("1");
  await expect(page.getByTestId("kanban-count-screening")).toHaveText("0");

  // Move it again into an applied stage; the applied date is recorded today.
  await jobCard(page, "拖拽测试企业").dragTo(
    page.getByTestId("kanban-column-applied"),
  );
  await expect(jobCard(page, "拖拽测试企业")).toHaveAttribute(
    "data-status",
    "applied",
  );
  await expect(page.getByTestId("weekly-applications")).toContainText("1");

  await page.reload();
  await expect(page.locator("#jobs-heading")).toBeVisible();
  await expect(
    page.getByTestId("kanban-column-applied"),
  ).toContainText("拖拽测试企业");
});
