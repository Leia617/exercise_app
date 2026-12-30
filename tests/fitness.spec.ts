import { expect, test, type Locator, type Page } from "@playwright/test";

import { addDaysToKey, alertDialog, sheet, toDateKey, toast } from "./utils";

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

async function openFitness(page: Page) {
  await page.goto("/fitness");
  await expect(
    page.getByRole("heading", { level: 1, name: "健身与增肌" }),
  ).toBeVisible();
  await expect(page.getByTestId("fitness-week-1")).toBeVisible();
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
}

function dayButtonByType(page: Page, type: "training" | "recovery" | "rest") {
  return page
    .locator(`[data-testid^="fitness-day-"][data-day-type="${type}"]`)
    .first();
}

async function selectDayByType(
  page: Page,
  type: "training" | "recovery" | "rest",
): Promise<string> {
  const button = dayButtonByType(page, type);
  const date = await button.getAttribute("data-date");
  expect(date).toBeTruthy();
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("selected-day-card")).toHaveAttribute(
    "data-day-type",
    type,
  );
  return date!;
}

async function selectDayByDate(page: Page, date: string) {
  const button = page.getByTestId(`fitness-day-${date}`);
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
}

function homeFitnessRow(page: Page, title: string): Locator {
  return page
    .locator('#today-tasks li[data-status][data-category="fitness"]')
    .filter({ hasText: title });
}

async function addMealEntry(
  page: Page,
  meal: string,
  foodName: string,
  quickServings?: "0_5" | "1" | "1_5" | "2",
) {
  await page.getByTestId(`add-meal-${meal}`).click();
  const form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByRole("radio", { name: new RegExp(foodName) }).click();
  if (quickServings) {
    await page.getByTestId(`servings-quick-${quickServings}`).click();
  }
  await page.getByTestId("meal-entry-submit-button").click();
  await expect(form).toHaveCount(0);
}

async function addWeightEntry(page: Page, date: string, weight: string) {
  await page.getByTestId("add-weight-button").click();
  const form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("fitness-weight-date-input").fill(date);
  await page.getByTestId("fitness-weight-input").fill(weight);
  await page.getByTestId("fitness-weight-save-button").click();
  await expect(form).toHaveCount(0);
}

test("calendar distinguishes training, recovery, and rest days with different visuals", async ({
  page,
}) => {
  await openFitness(page);

  const dayButtons = page.locator('[data-testid^="fitness-day-"][data-date]');
  await expect(dayButtons).toHaveCount(7);
  await expect(
    page.locator('[data-testid^="fitness-day-"][data-day-type="training"]'),
  ).toHaveCount(3);
  await expect(
    page.locator('[data-testid^="fitness-day-"][data-day-type="recovery"]'),
  ).toHaveCount(3);
  await expect(
    page.locator('[data-testid^="fitness-day-"][data-day-type="rest"]'),
  ).toHaveCount(1);
  await expect(page.locator('[data-testid^="fitness-week-"]')).toHaveCount(12);

  const trainingButton = dayButtonByType(page, "training");
  const recoveryButton = dayButtonByType(page, "recovery");
  const restButton = dayButtonByType(page, "rest");

  await expect(trainingButton).toContainText("力量");
  await expect(recoveryButton).toContainText("恢复");
  await expect(restButton).toContainText("休息");
  await expect(trainingButton.locator("svg")).not.toHaveCount(0);
  await expect(recoveryButton.locator("svg")).not.toHaveCount(0);
  await expect(restButton.locator("svg")).not.toHaveCount(0);

  const backgrounds = await page.evaluate(() => {
    const read = (type: string) => {
      const element = document.querySelector(
        `[data-testid^="fitness-day-"][data-day-type="${type}"]`,
      );
      return element ? getComputedStyle(element).backgroundColor : "";
    };
    return {
      training: read("training"),
      recovery: read("recovery"),
      rest: read("rest"),
    };
  });
  expect(backgrounds.training).not.toBe(backgrounds.recovery);
  expect(backgrounds.recovery).not.toBe(backgrounds.rest);
  expect(backgrounds.training).not.toBe(backgrounds.rest);

  // Recovery day: gentle checklist, no strength sets, persists after reload.
  const recoveryDate = await selectDayByType(page, "recovery");
  await expect(page.getByTestId("selected-day-title")).toContainText(
    "恢复日 · 轻松步行与拉伸",
  );
  await expect(page.getByTestId("recovery-progress")).toContainText(
    "已完成 0 / 3 项",
  );
  await expect(
    page.locator('[data-testid^="exercise-session-"]'),
  ).toHaveCount(0);
  const firstCheck = page.getByTestId("recovery-check-0");
  await expect(firstCheck).toBeVisible();
  await firstCheck.click();
  await expect(firstCheck).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("recovery-progress")).toContainText(
    "已完成 1 / 3 项",
  );

  await page.reload();
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
  await page.getByTestId(`fitness-day-${recoveryDate}`).click();
  await expect(page.getByTestId("selected-day-card")).toHaveAttribute(
    "data-day-type",
    "recovery",
  );
  await expect(page.getByTestId("recovery-check-0")).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(page.getByTestId("recovery-progress")).toContainText(
    "已完成 1 / 3 项",
  );

  // Rest day: calm copy, no logging rows.
  await selectDayByType(page, "rest");
  await expect(page.getByTestId("selected-day-title")).toHaveText("休息日");
  await expect(page.getByTestId("selected-day-card")).toContainText(
    "不安排训练",
  );
  await expect(
    page.locator('[data-testid^="exercise-session-"]'),
  ).toHaveCount(0);
  await expect(page.getByTestId("edit-day-plan-button")).toBeVisible();

  // Training day: six sessions, 12 planned sets, clear target text.
  await selectDayByType(page, "training");
  await expect(page.getByTestId("selected-day-title")).toContainText(
    "全身基础力量",
  );
  await expect(
    page.locator('[data-testid^="exercise-session-"]'),
  ).toHaveCount(6);
  await expect(page.locator('[data-testid^="set-row-"]')).toHaveCount(12);
});

test("training day shows teaching illustrations and saves per-set reps and weight", async ({
  page,
}) => {
  await openFitness(page);
  const trainingDate = await selectDayByType(page, "training");

  const squatCard = page.getByTestId("exercise-session-bodyweight_squat");
  await expect(squatCard).toBeVisible();
  await expect(
    page.locator('[data-testid^="exercise-session-"]'),
  ).toHaveCount(6);

  // Every session card contains an instructional illustration (not just a name).
  for (const card of await page
    .locator('[data-testid^="exercise-session-"]')
    .all()) {
    const svg = card.locator("svg[role='img']");
    await expect(svg).toHaveCount(1);
    const label = await svg.getAttribute("aria-label");
    expect(label?.length ?? 0).toBeGreaterThan(6);
  }

  // Teaching details expand on demand.
  await page.getByTestId("session-teaching-toggle-bodyweight_squat").click();
  const teaching = page.getByTestId("session-teaching-content-bodyweight_squat");
  await expect(teaching).toBeVisible();
  await expect(teaching).toContainText("动作步骤");
  await expect(teaching).toContainText("常见错误");
  await expect(teaching).toContainText("双脚约与肩同宽");
  await expect(teaching).toContainText("膝盖向内扣");

  // Completing a set without reps is rejected with gentle guidance.
  await page.getByTestId("set-complete-bodyweight_squat-0").click();
  await expect(toast(page, "先填写第 1 组的实际次数")).toBeVisible();
  await expect(
    page.getByTestId("set-complete-bodyweight_squat-0"),
  ).toHaveAttribute("aria-checked", "false");

  // Bodyweight exercise starts with 0 kg; log 12 reps then 10 reps.
  await expect(page.getByTestId("set-weight-bodyweight_squat-0")).toHaveValue(
    "0",
  );
  await page.getByTestId("set-reps-bodyweight_squat-0").fill("12");
  await page.getByTestId("set-complete-bodyweight_squat-0").click();
  await expect(page.getByTestId("set-row-bodyweight_squat-0")).toHaveAttribute(
    "data-completed",
    "true",
  );
  await expect(squatCard).toHaveAttribute("data-status", "in-progress");
  await expect(page.getByTestId("workout-set-progress")).toContainText(
    "已完成 1 / 12 组",
  );

  await page.getByTestId("set-reps-bodyweight_squat-1").fill("10");
  await page.getByTestId("set-complete-bodyweight_squat-1").click();
  await expect(squatCard).toHaveAttribute("data-status", "done");
  await expect(page.getByTestId("workout-set-progress")).toContainText(
    "已完成 2 / 12 组",
  );

  // Add an extra set and record it as well.
  await page.getByTestId("add-set-bodyweight_squat").click();
  await expect(
    page.getByTestId("set-row-bodyweight_squat-2"),
  ).toBeVisible();
  await page.getByTestId("set-reps-bodyweight_squat-2").fill("8");
  await page.getByTestId("set-complete-bodyweight_squat-2").click();
  await expect(squatCard).toHaveAttribute("data-status", "done");
  await expect(page.getByTestId("workout-set-progress")).toContainText(
    "已完成 3 / 13 组",
  );

  // Dumbbell exercise requires an explicit weight.
  await page.getByTestId("set-reps-floor_press-0").fill("10");
  await page.getByTestId("set-complete-floor_press-0").click();
  await expect(toast(page, "请填写这一组的重量")).toBeVisible();
  await expect(
    page.getByTestId("set-complete-floor_press-0"),
  ).toHaveAttribute("aria-checked", "false");

  await page.getByTestId("set-weight-floor_press-0").fill("5");
  await page.getByTestId("set-complete-floor_press-0").click();
  await expect(
    page.getByTestId("exercise-session-floor_press"),
  ).toHaveAttribute("data-status", "in-progress");
  await expect(page.getByTestId("workout-set-progress")).toContainText(
    "已完成 4 / 13 组",
  );

  // A rest-day cell is still available for comparison.
  await selectDayByType(page, "rest");
  await expect(page.getByTestId("selected-day-title")).toHaveText("休息日");

  // Everything persists after reload.
  await page.reload();
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
  await selectDayByDate(page, trainingDate);
  await expect(page.getByTestId("selected-day-card")).toHaveAttribute(
    "data-day-type",
    "training",
  );
  const reloadedSquat = page.getByTestId("exercise-session-bodyweight_squat");
  await expect(reloadedSquat).toHaveAttribute("data-status", "done");
  await expect(page.getByTestId("set-row-bodyweight_squat-0")).toHaveAttribute(
    "data-completed",
    "true",
  );
  await expect(page.getByTestId("set-reps-bodyweight_squat-0")).toHaveValue(
    "12",
  );
  await expect(page.getByTestId("set-row-bodyweight_squat-2")).toHaveAttribute(
    "data-completed",
    "true",
  );
  await expect(
    page.getByTestId("exercise-session-floor_press"),
  ).toHaveAttribute("data-status", "in-progress");
  await expect(page.getByTestId("set-weight-floor_press-0")).toHaveValue("5");
  await expect(page.getByTestId("workout-set-progress")).toContainText(
    "已完成 4 / 13 组",
  );
});

test("training plans are editable, sync with the dashboard, and can be reset", async ({
  page,
}) => {
  await openFitness(page);

  const selectedDay = page.locator(
    '[data-testid^="fitness-day-"][aria-pressed="true"]',
  );
  const todayDate = await selectedDay.getAttribute("data-date");
  expect(todayDate).toBe(toDateKey());

  // Edit today's plan into one short, doable exercise.
  await page.getByTestId("edit-day-plan-button").click();
  const form = sheet(page);
  await expect(form).toBeVisible();
  await expect(page.getByRole("heading", { name: "编辑训练计划" })).toBeVisible();

  await page.getByTestId("plan-day-type-training").click();
  await expect(page.getByTestId("plan-focus-fullBody")).toHaveAttribute(
    "aria-checked",
    "true",
  );

  // Picker can add an exercise and show all 13 options.
  await page.getByTestId("plan-toggle-picker").click();
  await expect(
    page.locator('[data-testid^="plan-add-exercise-"]'),
  ).toHaveCount(13);
  await page.getByTestId("plan-add-exercise-bicep_curl").click();
  await expect(
    page.getByTestId("plan-exercise-row-bicep_curl"),
  ).toBeVisible();
  await page.getByTestId("plan-remove-exercise-bicep_curl").click();
  await expect(page.getByTestId("plan-exercise-row-bicep_curl")).toHaveCount(0);

  // Keep only the bodyweight squat.
  for (const exerciseId of [
    "floor_press",
    "one_arm_row",
    "glute_bridge",
    "bird_dog",
    "plank",
  ]) {
    await page.getByTestId(`plan-remove-exercise-${exerciseId}`).click();
  }
  await expect(page.locator('[data-testid^="plan-exercise-row-"]')).toHaveCount(
    1,
  );

  // Adjust target sets and reps.
  await page
    .getByRole("button", { name: "减少徒手深蹲的目标组数", exact: true })
    .click();
  await expect(page.getByTestId("plan-sets-bodyweight_squat")).toHaveText("1");
  await page.getByTestId("plan-reps-bodyweight_squat").fill("5–8 次");

  // Required title validation.
  await page.getByTestId("plan-title-input").fill("");
  await page.getByTestId("plan-save-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "给这一天的安排起个名字吧" }),
  ).toBeVisible();

  await page.getByTestId("plan-title-input").fill("轻量全身练习");
  await page.getByTestId("plan-save-button").click();
  await expect(form).toHaveCount(0);
  await expect(page.getByTestId("selected-day-title")).toHaveText(
    "轻量全身练习",
  );
  await expect(page.getByTestId("selected-day-card")).toHaveAttribute(
    "data-day-type",
    "training",
  );

  const singleSession = page.getByTestId(
    "exercise-session-bodyweight_squat",
  );
  await expect(singleSession).toBeVisible();
  await expect(
    page.locator('[data-testid^="exercise-session-"]'),
  ).toHaveCount(1);
  await expect(singleSession).toContainText("目标：1 组 × 5–8 次");

  // The dashboard receives the customized fitness task.
  await page.getByRole("link", { name: "回到今日" }).click();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  const homeRow = homeFitnessRow(page, "轻量全身练习");
  await expect(homeRow).toBeVisible();
  await expect(homeRow).toHaveAttribute("data-status", "pending");

  // Back to fitness: finish the single set, which also completes the home task.
  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "健身" })
    .click();
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
  await expect(singleSession).toBeVisible();
  await expect(page.locator('[data-testid^="set-row-"]')).toHaveCount(1);
  await page.getByTestId("set-reps-bodyweight_squat-0").fill("8");
  await page.getByTestId("set-complete-bodyweight_squat-0").click();
  await expect(page.getByTestId("workout-complete-banner")).toBeVisible();
  await expect(singleSession).toHaveAttribute("data-status", "done");

  await page.getByRole("link", { name: "回到今日" }).click();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await expect(homeFitnessRow(page, "轻量全身练习")).toHaveAttribute(
    "data-status",
    "completed",
  );

  // Reset to the default plan.
  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "健身" })
    .click();
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
  await page.getByTestId("edit-day-plan-button").click();
  const resetForm = sheet(page);
  await expect(resetForm).toBeVisible();
  await page.getByTestId("reset-plan-button").click();
  await expect(resetForm).toHaveCount(0);
  await expect(page.getByTestId("selected-day-title")).not.toHaveText(
    "轻量全身练习",
  );

  await page.getByTestId("edit-day-plan-button").click();
  await expect(sheet(page)).toBeVisible();
  await expect(page.getByTestId("reset-plan-button")).toHaveCount(0);
});

test("daily nutrition logs, totals, edit/delete, and adjustable targets persist", async ({
  page,
}) => {
  await openFitness(page);
  await page.getByTestId("tab-nutrition").click();
  await expect(page.locator("#nutrition-summary-heading")).toBeVisible();

  await expect(page.getByTestId("nutrition-calories-total")).toHaveText("0");
  await expect(page.getByTestId("nutrition-protein-total")).toHaveText("0");

  // Food selection is required.
  await page.getByTestId("add-meal-breakfast").click();
  let form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("meal-entry-submit-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "先选一种食物" }),
  ).toBeVisible();

  // Oats x1.5 → 225 kcal / 7.5 g protein.
  await page.getByRole("radio", { name: /即食燕麦/ }).click();
  await expect(page.getByTestId("meal-entry-preview-calories")).toContainText(
    "150",
  );
  await page.getByTestId("servings-quick-1_5").click();
  await expect(page.getByTestId("meal-entry-preview-calories")).toContainText(
    "225",
  );
  await expect(page.getByTestId("meal-entry-preview-macros")).toContainText(
    "蛋白质 7.5 g",
  );
  await page.getByTestId("meal-entry-submit-button").click();
  await expect(form).toHaveCount(0);

  // Lunch: chicken breast + rice; snack: milk.
  await addMealEntry(page, "lunch", "鸡胸肉");
  await addMealEntry(page, "lunch", "米饭");
  await addMealEntry(page, "snack", "全脂牛奶");

  await expect(page.getByTestId("nutrition-calories-total")).toHaveText("714");
  await expect(page.getByTestId("nutrition-protein-total")).toHaveText("49.9");
  await expect(page.getByTestId("meal-section-breakfast")).toContainText(
    "即食燕麦",
  );
  await expect(page.getByTestId("meal-section-breakfast")).toContainText(
    "× 1.5 份",
  );
  await expect(page.getByTestId("meal-section-lunch")).toContainText(
    "鸡胸肉",
  );
  await expect(page.getByTestId("meal-section-lunch")).toContainText("米饭");
  await expect(page.getByTestId("meal-section-snack")).toContainText(
    "全脂牛奶",
  );
  await expect(page.getByTestId("meal-section-lunch")).toContainText(
    "339 kcal",
  );

  // Edit breakfast servings from 1.5 → 1.
  await page
    .getByRole("button", { name: "编辑饮食记录：即食燕麦", exact: true })
    .click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await expect(page.getByTestId("meal-servings-input")).toHaveValue("1.5");
  await page.getByTestId("meal-servings-input").fill("1");
  await expect(page.getByTestId("meal-entry-preview-calories")).toContainText(
    "150",
  );
  await page.getByTestId("meal-entry-submit-button").click();
  await expect(form).toHaveCount(0);

  await expect(page.getByTestId("nutrition-calories-total")).toHaveText("639");
  await expect(page.getByTestId("nutrition-protein-total")).toHaveText("47.4");
  await expect(page.getByTestId("meal-section-breakfast")).toContainText(
    "× 1 份",
  );

  // Delete milk from the snack; cancel first, then confirm.
  const milkMenu = page.getByRole("button", {
    name: "更多操作：全脂牛奶",
    exact: true,
  });
  await milkMenu.click();
  await page.getByRole("menuitem", { name: "删除记录", exact: true }).click();
  await expect(alertDialog(page)).toBeVisible();
  await alertDialog(page).getByRole("button", { name: "保留记录" }).click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(page.getByTestId("meal-section-snack")).toContainText(
    "全脂牛奶",
  );

  await milkMenu.click();
  await page.getByRole("menuitem", { name: "删除记录", exact: true }).click();
  await page.getByTestId("confirm-delete-meal-entry-button").click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(page.getByTestId("meal-section-snack")).not.toContainText(
    "全脂牛奶",
  );
  await expect(page.getByTestId("nutrition-calories-total")).toHaveText("489");
  await expect(page.getByTestId("nutrition-protein-total")).toHaveText("39.9");

  // Adjust targets with validation.
  await page.getByTestId("edit-nutrition-targets-button").click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("target-calories-input").fill("2300");
  await page.getByTestId("target-protein-min-input").fill("100");
  await page.getByTestId("target-protein-max-input").fill("110");
  await page.getByTestId("target-fat-min-input").fill("70");
  await page.getByTestId("target-fat-max-input").fill("60");
  await page.getByTestId("target-submit-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "脂肪上限不能小于下限" }),
  ).toBeVisible();

  await page.getByTestId("target-fat-max-input").fill("80");
  await page.getByTestId("target-submit-button").click();
  await expect(form).toHaveCount(0);
  const summary = page.locator(
    'section[aria-labelledby="nutrition-summary-heading"]',
  );
  await expect(summary).toContainText("/ 2300 kcal");
  await expect(summary).toContainText("100–110 g");
  await expect(summary).toContainText("70–80 g");

  // Persisted after reload.
  await page.reload();
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
  await page.getByTestId("tab-nutrition").click();
  await expect(page.getByTestId("nutrition-calories-total")).toHaveText("489");
  await expect(page.getByTestId("nutrition-protein-total")).toHaveText("39.9");
  await expect(page.getByTestId("meal-section-lunch")).toContainText(
    "鸡胸肉",
  );
  const persistedSummary = page.locator(
    'section[aria-labelledby="nutrition-summary-heading"]',
  );
  await expect(persistedSummary).toContainText("/ 2300 kcal");
  await expect(persistedSummary).toContainText("100–110 g");
});

test("food library supports favorites, adding, editing, deleting, and snapshots", async ({
  page,
}) => {
  await openFitness(page);
  await page.getByTestId("tab-nutrition").click();
  await page.getByTestId("nutrition-view-foods").click();
  await expect(page.locator('[data-testid="food-card"]')).toHaveCount(16);

  const beefCard = page
    .locator('[data-testid="food-card"]')
    .filter({ hasText: "瘦牛肉" });
  await expect(beefCard).toBeVisible();
  await expect(
    beefCard.getByTestId("food-favorite-food_lean_beef"),
  ).toHaveAttribute("aria-pressed", "false");
  await beefCard.getByTestId("food-favorite-food_lean_beef").click();
  await expect(
    beefCard.getByTestId("food-favorite-food_lean_beef"),
  ).toHaveAttribute("aria-pressed", "true");

  // Add a custom food with validation.
  await page.getByTestId("add-food-button").click();
  let form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("food-submit-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "请输入食物名称" }),
  ).toBeVisible();
  await expect(
    form.getByRole("alert").filter({ hasText: "请填写食用分量" }),
  ).toBeVisible();

  await page.getByTestId("food-name-input").fill("自制牛肉饭");
  await page.getByTestId("food-serving-input").fill("1 碗（约 300 g）");
  await page.getByTestId("food-calories-input").fill("520");
  await page.getByTestId("food-protein-input").fill("28");
  await page.getByTestId("food-fat-input").fill("14");
  await page.getByTestId("food-carbs-input").fill("68");
  await page.getByTestId("food-favorite-toggle").click();
  await expect(page.getByTestId("food-favorite-toggle")).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await page.getByTestId("food-submit-button").click();
  await expect(form).toHaveCount(0);

  const riceCard = page
    .locator('[data-testid="food-card"]')
    .filter({ hasText: "自制牛肉饭" });
  await expect(riceCard).toBeVisible();
  await expect(riceCard).toContainText("520");
  await expect(riceCard).toContainText("蛋白 28 g");
  await expect(page.locator('[data-testid="food-card"]')).toHaveCount(17);

  // Edit custom food.
  await page
    .getByRole("button", { name: "更多操作：自制牛肉饭", exact: true })
    .click();
  await page.getByRole("menuitem", { name: "编辑食物", exact: true }).click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await expect(page.getByTestId("food-name-input")).toHaveValue("自制牛肉饭");
  await page.getByTestId("food-calories-input").fill("540");
  await page.getByTestId("food-protein-input").fill("30");
  await page.getByTestId("food-submit-button").click();
  await expect(form).toHaveCount(0);
  await expect(
    page.locator('[data-testid="food-card"]').filter({ hasText: "自制牛肉饭" }),
  ).toContainText("540");

  // Log an entry using the custom food.
  await page.getByTestId("nutrition-view-log").click();
  await page.getByTestId("add-meal-dinner").click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByRole("radio", { name: /自制牛肉饭/ }).click();
  await expect(page.getByTestId("meal-entry-preview-calories")).toContainText(
    "540",
  );
  await page.getByTestId("meal-entry-submit-button").click();
  await expect(form).toHaveCount(0);
  await expect(page.getByTestId("meal-section-dinner")).toContainText(
    "自制牛肉饭",
  );
  await expect(page.getByTestId("nutrition-calories-total")).toHaveText("540");

  // Delete the food; history keeps its snapshot.
  await page.getByTestId("nutrition-view-foods").click();
  const customMenu = page.getByRole("button", {
    name: "更多操作：自制牛肉饭",
    exact: true,
  });
  await customMenu.click();
  await page.getByRole("menuitem", { name: "删除食物", exact: true }).click();
  await expect(alertDialog(page)).toContainText("已经记录过的饮食会保留");
  await alertDialog(page).getByRole("button", { name: "保留食物" }).click();
  await expect(
    page.locator('[data-testid="food-card"]').filter({ hasText: "自制牛肉饭" }),
  ).toBeVisible();

  await customMenu.click();
  await page.getByRole("menuitem", { name: "删除食物", exact: true }).click();
  await page.getByTestId("confirm-delete-food-button").click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(page.locator('[data-testid="food-card"]')).toHaveCount(16);
  await expect(
    page.locator('[data-testid="food-card"]').filter({ hasText: "自制牛肉饭" }),
  ).toHaveCount(0);

  await page.getByTestId("nutrition-view-log").click();
  await expect(page.getByTestId("meal-section-dinner")).toContainText(
    "自制牛肉饭",
  );
  await expect(page.getByTestId("meal-section-dinner")).toContainText(
    "× 1 份",
  );
  await expect(page.getByTestId("nutrition-calories-total")).toHaveText("540");

  // Persisted after reload: deleted food stays gone, favorite remains.
  await page.reload();
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
  await page.getByTestId("tab-nutrition").click();
  await expect(page.getByTestId("nutrition-calories-total")).toHaveText("540");
  await expect(page.getByTestId("meal-section-dinner")).toContainText(
    "自制牛肉饭",
  );
  await page.getByTestId("nutrition-view-foods").click();
  await expect(page.locator('[data-testid="food-card"]')).toHaveCount(16);
  await expect(
    page.locator('[data-testid="food-card"]').filter({ hasText: "自制牛肉饭" }),
  ).toHaveCount(0);
  const persistedBeef = page
    .locator('[data-testid="food-card"]')
    .filter({ hasText: "瘦牛肉" });
  await expect(
    persistedBeef.getByTestId("food-favorite-food_lean_beef"),
  ).toHaveAttribute("aria-pressed", "true");
});

test("weekly weight trend uses real averages, supports backfill/edit/delete, and shares with home", async ({
  page,
}) => {
  await openFitness(page);
  await page.getByTestId("tab-weight").click();
  await expect(page.locator("#weight-trend-heading")).toBeVisible();
  await expect(page.getByText("还没有体重记录").first()).toBeVisible();

  const todayKey = toDateKey();
  const [year, month, day] = todayKey.split("-").map(Number);
  const todayDate = new Date(year, month - 1, day, 12, 0, 0, 0);
  const weekday = todayDate.getDay();
  const daysSinceMonday = weekday === 0 ? 6 : weekday - 1;
  const currentWeekStart = addDaysToKey(todayKey, -daysSinceMonday);
  const previousWeekStart = addDaysToKey(currentWeekStart, -7);
  const previousDateA = addDaysToKey(previousWeekStart, 1);
  const previousDateB = addDaysToKey(previousWeekStart, 3);

  // Invalid weight is rejected.
  await page.getByTestId("add-weight-button").click();
  let form = sheet(page);
  await expect(form).toBeVisible();
  await page.getByTestId("fitness-weight-input").fill("12");
  await page.getByTestId("fitness-weight-save-button").click();
  await expect(
    form.getByRole("alert").filter({ hasText: "30–200 kg" }),
  ).toBeVisible();
  await page.getByTestId("fitness-weight-input").fill("52.4");
  await page.getByTestId("fitness-weight-save-button").click();
  await expect(form).toHaveCount(0);

  // Two backfilled entries in the previous week.
  await addWeightEntry(page, previousDateA, "52.0");
  await addWeightEntry(page, previousDateB, "51.8");

  await expect(page.getByTestId("weight-latest-value")).toHaveText("52.4");
  await expect(page.locator('[data-testid="weight-record-row"]')).toHaveCount(3);
  await expect(
    page.locator('[role="img"][aria-label*="每周平均体重折线图"]'),
  ).toBeVisible();
  await expect(
    page.locator('[role="img"][aria-label*="每周平均体重折线图"]'),
  ).toHaveAttribute("aria-label", /共 2 周数据/);
  const chartBox = await page
    .locator('[role="img"][aria-label*="每周平均体重折线图"]')
    .boundingBox();
  expect(chartBox?.height ?? 0).toBeGreaterThan(150);
  expect(chartBox?.width ?? 0).toBeGreaterThan(200);

  // Latest weight is today's.
  const todayRow = page.locator(
    `[data-testid="weight-record-row"][data-date="${todayKey}"]`,
  );
  await expect(todayRow).toContainText("52.4");

  // Adding a real entry in an earlier week adds a third point to the chart.
  const olderDate = addDaysToKey(previousWeekStart, -4);
  await addWeightEntry(page, olderDate, "51.5");
  await expect(page.locator('[data-testid="weight-record-row"]')).toHaveCount(4);
  await expect(
    page.locator('[role="img"][aria-label*="每周平均体重折线图"]'),
  ).toHaveAttribute("aria-label", /共 3 周数据/);
  await expect(page.getByTestId("weight-latest-value")).toHaveText("52.4");

  // Edit today's weight through the date-aware sheet.
  await page
    .getByRole("button", { name: `修改体重记录：${todayKey}`, exact: true })
    .click();
  form = sheet(page);
  await expect(form).toBeVisible();
  await expect(page.getByTestId("fitness-weight-date-input")).toHaveValue(
    todayKey,
  );
  await expect(page.getByTestId("fitness-weight-input")).toHaveValue("52.4");
  await expect(page.getByTestId("fitness-weight-existing-note")).toBeVisible();
  await page.getByTestId("fitness-weight-input").fill("52.6");
  await page.getByTestId("fitness-weight-save-button").click();
  await expect(form).toHaveCount(0);
  await expect(page.getByTestId("weight-latest-value")).toHaveText("52.6");
  await expect(
    page.locator(`[data-testid="weight-record-row"][data-date="${todayKey}"]`),
  ).toContainText("52.6");

  // Delete one record with confirmation.
  const deleteButton = page.getByRole("button", {
    name: `删除体重记录：${previousDateA}`,
    exact: true,
  });
  await deleteButton.click();
  await expect(alertDialog(page)).toBeVisible();
  await alertDialog(page).getByRole("button", { name: "保留记录" }).click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(page.locator('[data-testid="weight-record-row"]')).toHaveCount(4);

  await deleteButton.click();
  await page.getByTestId("confirm-delete-weight-button").click();
  await expect(alertDialog(page)).toHaveCount(0);
  await expect(page.locator('[data-testid="weight-record-row"]')).toHaveCount(3);
  await expect(
    page.locator(
      `[data-testid="weight-record-row"][data-date="${previousDateA}"]`,
    ),
  ).toHaveCount(0);

  // Persisted after reload (the older week still keeps 3 weekly points).
  await page.reload();
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
  await page.getByTestId("tab-weight").click();
  await expect(page.getByTestId("weight-latest-value")).toHaveText("52.6");
  await expect(page.locator('[data-testid="weight-record-row"]')).toHaveCount(3);
  await expect(
    page.locator('[role="img"][aria-label*="每周平均体重折线图"]'),
  ).toHaveAttribute("aria-label", /共 3 周数据/);

  // The dashboard reads the same weight data.
  await page.getByRole("link", { name: "回到今日" }).click();
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await expect(page.getByTestId("weight-display")).toHaveText("52.6");
  await expect(page.getByRole("heading", { name: "今日体重" })).toBeVisible();
});
