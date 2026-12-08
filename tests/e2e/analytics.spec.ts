import { expect, test } from "@playwright/test";

// Contacts the analytics service, so it runs only on request: `just test-analytics`.
test.skip(!process.env.E2E_ANALYTICS, "needs the network: run `just test-analytics`");

const ANALYTICS = /(^|\.)visitor-analytics\.io$/;

// On a local address the service refuses to record the visit: what this covers is its script
// loading, running and reading the site settings. A recorded visit exists only on the live site.
test("no cookie with the analytics script running", async ({ page, context }) => {
  await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) =>
    ANALYTICS.test(new URL(route.request().url()).hostname) ? route.continue() : route.abort()
  );
  for (const path of ["/", "/art", "/column/life-and-tech/terraform-a-deep-dive"]) {
    const script = page.waitForResponse(/visitor-analytics\.io\/main\.js/);
    const settings = page.waitForResponse(/\/settings$/);
    await page.goto(path);
    expect((await script).status()).toBe(200);
    expect((await (await settings).json()).payload.maxPrivacyMode).toBe(true);
    await page.waitForLoadState("networkidle");
    expect(await context.cookies()).toEqual([]);
    expect(await page.evaluate(() => [document.cookie, localStorage.length])).toEqual(["", 0]);
  }
});
