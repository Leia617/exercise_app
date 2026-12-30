import { expect, test, type Page } from "@playwright/test";

async function assertNoOverflowAndNav(
  page: Page,
  expectedActiveLabel: string,
) {
  const layout = await page.evaluate(() => {
    const doc = document.documentElement;
    const nav = document.querySelector('nav[aria-label="主导航"]');
    const inner = nav?.firstElementChild;
    const rect = inner?.getBoundingClientRect();
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: Math.max(doc.scrollWidth, document.body.scrollWidth),
      navPosition: nav ? getComputedStyle(nav).position : null,
      rect: rect
        ? {
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
            height: rect.height,
          }
        : null,
      activeLabels: Array.from(
        document.querySelectorAll(
          'nav[aria-label="主导航"] a[aria-current="page"]',
        ),
      ).map((link) => link.textContent?.trim() ?? ""),
    };
  });

  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.innerWidth + 1);
  expect(layout.navPosition).toBe("fixed");
  expect(layout.rect).not.toBeNull();
  expect(layout.rect!.left).toBeGreaterThanOrEqual(-0.5);
  expect(layout.rect!.right).toBeLessThanOrEqual(layout.innerWidth + 0.5);
  expect(layout.rect!.bottom).toBeLessThanOrEqual(layout.innerHeight + 0.5);
  expect(layout.rect!.bottom).toBeGreaterThan(layout.innerHeight - 40);
  expect(layout.rect!.height).toBeGreaterThanOrEqual(60);
  expect(layout.activeLabels).toEqual([expectedActiveLabel]);
}

async function clickTabAndCheck(
  page: Page,
  tab: string,
  activeNavLabel: string,
) {
  await page.getByTestId(`tab-${tab}`).click();
  await expect(page.getByTestId(`tab-${tab}`)).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.waitForTimeout(120);
  await assertNoOverflowAndNav(page, activeNavLabel);
}

async function auditAllPages(page: Page) {
  // Home
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await assertNoOverflowAndNav(page, "今日");
  await page.waitForTimeout(400);

  // Study
  await page.goto("/study");
  await expect(
    page.getByRole("heading", { level: 1, name: "教资备考" }),
  ).toBeVisible();
  await expect(page.getByTestId("study-week-1")).toBeVisible();
  await assertNoOverflowAndNav(page, "备考");
  for (const tab of ["chapters", "exams", "mistakes", "plan"]) {
    await clickTabAndCheck(page, tab, "备考");
  }

  // Career
  await page.goto("/career");
  await expect(
    page.getByRole("heading", { level: 1, name: "求职管理" }),
  ).toBeVisible();
  await expect(page.locator("#jobs-heading")).toBeVisible();
  await assertNoOverflowAndNav(page, "求职");
  await clickTabAndCheck(page, "resumes", "求职");
  await clickTabAndCheck(page, "jobs", "求职");

  // Fitness
  await page.goto("/fitness");
  await expect(
    page.getByRole("heading", { level: 1, name: "健身与增肌" }),
  ).toBeVisible();
  await expect(page.getByTestId("selected-day-card")).toBeVisible();
  await assertNoOverflowAndNav(page, "健身");
  for (const tab of ["exercises", "nutrition", "weight", "plan"]) {
    await clickTabAndCheck(page, tab, "健身");
  }

  // Me / settings / backup / PWA
  await page.goto("/me");
  await expect(
    page.getByRole("heading", { level: 1, name: "我的" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "JSON 备份与恢复" }),
  ).toBeVisible();
  await assertNoOverflowAndNav(page, "我的");
  await expect(page.getByTestId("export-data-button")).toBeVisible();
  await expect(page.getByTestId("import-data-button")).toBeVisible();
  await expect(page.getByTestId("pwa-status")).toBeVisible();
}

test("all pages, tabs, and the bottom navigation fit mobile and desktop viewports", async ({
  page,
}, testInfo) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await auditAllPages(page);

  if (testInfo.project.name === "mobile-chrome") {
    // Smallest supported phone width.
    await page.setViewportSize({ width: 320, height: 700 });
    await auditAllPages(page);
    await page.goto("/fitness");
    await expect(page.getByTestId("selected-day-card")).toBeVisible();
    await page.getByTestId("tab-plan").click();
    await page.waitForTimeout(200);
    await assertNoOverflowAndNav(page, "健身");
  }

  expect(pageErrors).toEqual([]);
});
