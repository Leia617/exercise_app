import { expect, test } from "@playwright/test";

function expectPngSize(buffer: Buffer, expectedWidth: number) {
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A, IHDR width at offset 16.
  expect(buffer.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  expect(width).toBe(expectedWidth);
  expect(height).toBe(expectedWidth);
}

test("PWA manifest, icons, service worker, installability, and offline shell work", async ({
  page,
  context,
  request,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "mobile-chrome",
    "PWA installability is verified once in Chromium mobile emulation.",
  );

  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();

  // Manifest link and content.
  const manifestHref = await page
    .locator('link[rel="manifest"]')
    .getAttribute("href");
  expect(manifestHref).toBe("/manifest.webmanifest");

  const manifestResponse = await request.get("/manifest.webmanifest");
  expect(manifestResponse.ok()).toBe(true);
  const manifest = (await manifestResponse.json()) as {
    name: string;
    short_name: string;
    display: string;
    start_url: string;
    scope: string;
    theme_color: string;
    background_color: string;
    icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
  };
  expect(manifest.name).toContain("My Progress");
  expect(manifest.short_name).toBe("My Progress");
  expect(manifest.display).toBe("standalone");
  expect(manifest.start_url).toBe("/");
  expect(manifest.scope).toBe("/");
  expect(manifest.theme_color.toLowerCase()).toBe("#f5f3ed");
  expect(manifest.background_color.toLowerCase()).toBe("#f5f3ed");

  const icons = manifest.icons;
  expect(icons.length).toBeGreaterThanOrEqual(3);
  const requiredIcons = [
    { sizes: "192x192", purpose: "any" as const },
    { sizes: "512x512", purpose: "any" as const },
    { sizes: "512x512", purpose: "maskable" as const },
  ];
  for (const required of requiredIcons) {
    const icon = icons.find(
      (candidate) =>
        candidate.sizes === required.sizes &&
        (candidate.purpose ?? "any").split(" ").includes(required.purpose) &&
        candidate.type === "image/png",
    );
    expect(
      icon,
      `missing ${required.purpose} icon at ${required.sizes}`,
    ).toBeTruthy();
    const iconResponse = await request.get(icon!.src);
    expect(iconResponse.ok()).toBe(true);
    const iconBuffer = await iconResponse.body();
    expectPngSize(iconBuffer, Number(required.sizes.split("x")[0]));
  }

  // Apple touch icon is present and valid.
  const appleIcon = manifest.icons.length > 0;
  expect(appleIcon).toBe(true);
  const appleResponse = await request.get("/icons/apple-touch-icon.png");
  expect(appleResponse.ok()).toBe(true);
  expectPngSize(await appleResponse.body(), 180);

  // Service worker registers and becomes active in production.
  const serviceWorkerState = await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) return null;
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) =>
        window.setTimeout(
          () => reject(new Error("service worker ready timeout")),
          15000,
        ),
      ),
    ]);
    return {
      active: Boolean(registration.active),
      scriptURL: registration.active?.scriptURL ?? "",
      scope: registration.scope,
    };
  });
  expect(serviceWorkerState).not.toBeNull();
  expect(serviceWorkerState?.active).toBe(true);
  expect(serviceWorkerState?.scriptURL).toContain("/sw.js");
  expect(serviceWorkerState?.scope).toContain("127.0.0.1:3100/");

  // Reload so the active service worker controls this page.
  await page.reload({ waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          Boolean(navigator.serviceWorker.controller),
        ),
      { timeout: 10000 },
    )
    .toBe(true);

  await page.waitForTimeout(700);

  // Chrome DevTools installability check: must report zero errors.
  const cdp = await context.newCDPSession(page);
  await cdp.send("Page.enable");
  const manifestInfo = await cdp.send("Page.getAppManifest");
  expect(manifestInfo.url).toContain("/manifest.webmanifest");
  const installability = (await cdp.send(
    "Page.getInstallabilityErrors",
  )) as { installabilityErrors: Array<{ errorId?: string }> };
  // Playwright contexts are incognito profiles, so Chrome reports "in-incognito"
  // here even for a fully valid PWA. Every other installability error must be absent.
  // (A persistent-profile check outside Playwright verifies a completely empty list.)
  const blockingErrors = installability.installabilityErrors.filter(
    (error) => error.errorId !== "in-incognito",
  );
  expect(blockingErrors).toEqual([]);
  await cdp.detach();

  // One more controlled load populates the runtime cache for offline use.
  await page.reload({ waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: "今日三大目标" }),
  ).toBeVisible();
  await page.waitForTimeout(600);

  // Offline reload is served by the service worker.
  await context.setOffline(true);
  try {
    await page
      .reload({ waitUntil: "domcontentloaded", timeout: 15000 })
      .catch(() => undefined);
    await expect(
      page.getByRole("heading", { name: "今日三大目标" }),
    ).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByTestId("day-mode-trigger"),
    ).toContainText("标准日");
  } finally {
    await context.setOffline(false);
  }

  expect(pageErrors).toEqual([]);
});
