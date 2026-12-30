import fs from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import type { AppData } from "../src/lib/domain/types";

import { alertDialog, sheet, toDateKey, toast } from "./utils";

async function exportBackup(page: Page): Promise<{
  filename: string;
  data: AppData;
}> {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByTestId("export-data-button").click(),
  ]);
  const filename = download.suggestedFilename();
  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const parsed = JSON.parse(fs.readFileSync(filePath!, "utf8")) as AppData;
  return { filename, data: parsed };
}

async function openMe(page: Page) {
  await page.goto("/me");
  await expect(
    page.getByRole("heading", { level: 1, name: "我的" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "JSON 备份与恢复" }),
  ).toBeVisible();
  await expect(page.getByTestId("export-data-button")).toBeVisible();
}

test("JSON export and import restore verified data across the whole app and persist", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  // Create real data before exporting.
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await page.getByTestId("reflection-input").fill("导出前的小结");
  await expect(page.getByTestId("reflection-status")).toContainText("已保存", {
    timeout: 5000,
  });
  await page.getByTestId("weight-trigger").click();
  const form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("weight-input").fill("52.2");
  await page.getByTestId("weight-save-button").click();
  await expect(form).toHaveCount(0);
  await expect(page.getByTestId("weight-display")).toHaveText("52.2");

  await openMe(page);
  await expect(page.getByRole("heading", { name: "安装到手机桌面" })).toBeVisible();
  await expect(page.getByTestId("pwa-status")).toBeVisible();

  // Export and validate the backup structure.
  const baseline = await exportBackup(page);
  expect(baseline.filename).toMatch(
    /^my-progress-backup-\d{4}-\d{2}-\d{2}\.json$/,
  );
  const exported = baseline.data;
  expect(exported.schemaVersion).toBe(3);
  expect(exported.profile.heightCm).toBe(172);
  expect(exported.foods).toHaveLength(16);
  expect(exported.chapters).toHaveLength(13);
  expect(exported.resumeVersions).toHaveLength(4);
  expect(exported.nutritionTargets.calories).toBe(2100);

  const today = toDateKey();
  const exportedDay = exported.days.find((day) => day.date === today);
  expect(exportedDay?.reflection).toBe("导出前的小结");
  expect(
    exported.weights.find((weight) => weight.date === today)?.weightKg,
  ).toBe(52.2);
  expect(exported.jobs).toHaveLength(0);

  // Prepare an edited backup: profile, reflection, weight, nutrition target and a job.
  const now = new Date().toISOString();
  const modified: AppData = JSON.parse(JSON.stringify(exported)) as AppData;
  modified.profile.heightCm = 175;
  modified.nutritionTargets = { ...modified.nutritionTargets, calories: 2300 };
  const modifiedDay = modified.days.find((day) => day.date === today);
  expect(modifiedDay).toBeTruthy();
  modifiedDay!.reflection = "从备份导入的小结";
  const modifiedWeight = modified.weights.find(
    (weight) => weight.date === today,
  );
  expect(modifiedWeight).toBeTruthy();
  modifiedWeight!.weightKg = 53.4;
  modified.jobs.push({
    id: "job_backup_demo",
    companyName: "备份恢复测试公司",
    companyType: "国有企业",
    jobTitle: "综合管理岗",
    location: "成都",
    salaryRange: "6000 元/月",
    jobLink: "",
    deadline: null,
    requirements: "",
    resumeVersionId: null,
    appliedDate: null,
    status: "screening",
    notes: "来自导入的备份",
    createdAt: now,
    updatedAt: now,
  });
  const modifiedBuffer = Buffer.from(JSON.stringify(modified, null, 2), "utf8");
  const input = page.getByTestId("import-file-input");

  // Invalid JSON is rejected without touching data.
  await input.setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{ this is not json", "utf8"),
  });
  await expect(toast(page, "这个文件不是有效的 JSON")).toBeVisible();
  await expect(alertDialog(page)).toHaveCount(0);

  // Valid JSON with the wrong structure is rejected.
  await input.setInputFiles({
    name: "wrong-shape.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ schemaVersion: 3, hello: "world" }),
      "utf8",
    ),
  });
  await expect(toast(page, "导入文件的内容格式不正确")).toBeVisible();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(page.getByText(/172 cm/)).toBeVisible();

  // Valid backup asks for confirmation; cancelling keeps existing data.
  await input.setInputFiles({
    name: "my-progress-backup-edited.json",
    mimeType: "application/json",
    buffer: modifiedBuffer,
  });
  let dialog = alertDialog(page);
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("导入并覆盖当前数据？");
  await expect(dialog).toContainText("无法撤销");
  await expect(dialog).toContainText(
    `${modified.days.length} 天记录`,
  );
  await expect(dialog).toContainText(
    `${modified.weights.length} 条体重`,
  );
  await dialog.getByRole("button", { name: "取消" }).click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(page.getByText(/172 cm/)).toBeVisible();

  // Import for real.
  await input.setInputFiles({
    name: "my-progress-backup-edited.json",
    mimeType: "application/json",
    buffer: modifiedBuffer,
  });
  dialog = alertDialog(page);
  await expect(dialog).toBeVisible();
  await dialog.getByTestId("confirm-import-button").click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(page.getByTestId("import-success-note")).toContainText(
    "最近一次恢复",
    { timeout: 5000 },
  );
  await expect(toast(page, "备份已恢复")).toBeVisible();
  await expect(page.getByText(/175 cm/)).toBeVisible();

  // Imported data is reflected on every page.
  await page.getByRole("link", { name: "回到今日" }).click();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await expect(page.getByTestId("weight-display")).toHaveText("53.4");
  await expect(page.getByTestId("reflection-input")).toHaveValue(
    "从备份导入的小结",
  );

  // Reload keeps imported data.
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await expect(page.getByTestId("weight-display")).toHaveText("53.4");
  await expect(page.getByTestId("reflection-input")).toHaveValue(
    "从备份导入的小结",
  );

  await page.goto("/career");
  await expect(
    page.getByRole("heading", { level: 1, name: "求职管理" }),
  ).toBeVisible();
  await expect(
    page.locator('[data-testid="job-card"]').filter({
      hasText: "备份恢复测试公司",
    }),
  ).toBeVisible();

  await page.goto("/fitness");
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
  await page.getByTestId("tab-nutrition").click();
  await expect(
    page.locator('section[aria-labelledby="nutrition-summary-heading"]'),
  ).toContainText("/ 2300 kcal");

  // Exporting again reflects the imported state.
  await openMe(page);
  await expect(page.getByText(/175 cm/)).toBeVisible();
  const afterImport = await exportBackup(page);
  expect(afterImport.data.profile.heightCm).toBe(175);
  expect(afterImport.data.nutritionTargets.calories).toBe(2300);
  expect(
    afterImport.data.jobs.some(
      (job) => job.companyName === "备份恢复测试公司",
    ),
  ).toBe(true);
  expect(
    afterImport.data.days.find((day) => day.date === today)?.reflection,
  ).toBe("从备份导入的小结");
  expect(
    afterImport.data.weights.find((weight) => weight.date === today)?.weightKg,
  ).toBe(53.4);

  // Page reload still shows the imported profile and summary.
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "JSON 备份与恢复" }),
  ).toBeVisible();
  await expect(page.getByText(/175 cm/)).toBeVisible();

  expect(pageErrors).toEqual([]);
});
