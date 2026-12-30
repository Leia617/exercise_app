import { expect, test } from "@playwright/test";

const PAGES = [
  {
    nav: "备考",
    path: "/study",
    heading: "教资备考",
    expectedText: "12 周备考日历",
    preview: false,
  },
  {
    nav: "求职",
    path: "/career",
    heading: "求职管理",
    expectedText: "简历版本",
    preview: false,
  },
  {
    nav: "健身",
    path: "/fitness",
    heading: "健身与增肌",
    expectedText: "12 周训练日历",
    preview: false,
  },
  {
    nav: "我的",
    path: "/me",
    heading: "我的",
    expectedText: "JSON 备份与恢复",
    preview: false,
  },
] as const;

test("bottom navigation reaches every section and returns home", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "主导航" });
  await expect(nav.getByRole("link")).toHaveCount(5);
  await expect(nav.getByRole("link", { name: "今日" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();

  for (const destination of PAGES) {
    await nav.getByRole("link", { name: destination.nav }).click();
    await expect(page).toHaveURL(new RegExp(`${destination.path}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: destination.heading }),
    ).toBeVisible();
    await expect(
      page.getByText(destination.expectedText).first(),
    ).toBeVisible();
    if (destination.preview) {
      await expect(page.getByText("下一阶段开放").first()).toBeVisible();
    }
    await expect(
      nav.getByRole("link", { name: destination.nav }),
    ).toHaveAttribute("aria-current", "page");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }

  // Preview page's secondary "回到今日" action works too.
  await page.getByRole("link", { name: "回到今日" }).last().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await expect(nav.getByRole("link", { name: "今日" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});
