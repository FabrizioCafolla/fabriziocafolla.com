import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test as base } from "@playwright/test";

// The analytics script and every other third party are left out: the tests check the site.
const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
    await use(context);
  },
});

const PAGES = [
  "/",
  "/art",
  "/art/life",
  "/tech",
  "/contact",
  "/column/tech",
  "/column/tech/terraform-a-deep-dive",
  "/it",
  "/it/art",
  "/it/art/life",
  "/it/tech",
  "/it/contact",
  "/it/column/tech",
  "/inesistente",
];

// Animations are skipped, so axe and the layout checks see the final state.
const still = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

for (const path of PAGES) {
  test(`${path}: accessible, no console error, no sideways scroll at 360px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      // Blocked third parties and the 404 page log a failed resource; own ones are checked below.
      if (message.type() === "error" && !message.text().startsWith("Failed to load resource"))
        errors.push(message.text());
    });
    page.on("response", (response) => {
      const url = new URL(response.url());
      if (response.status() >= 400 && url.pathname !== path)
        errors.push(`${response.status()} ${url}`);
    });
    await still(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360
    );
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("html language and reciprocal hreflang", async ({ page }) => {
  for (const [path, lang] of [
    ["/art", "en"],
    ["/it/art", "it"],
  ]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", new RegExp(`^${lang}`));
    const links = page.locator('link[rel="alternate"][hreflang]:not([hreflang="x-default"])');
    await expect(links).toHaveCount(2);
  }
});

test("no language selector on an English-only entry, one on a translated page", async ({
  page,
}) => {
  await page.goto("/column/tech/terraform-a-deep-dive");
  await expect(page.locator(".language-switcher")).toHaveCount(0);
  await page.goto("/art");
  await page.locator('.language-switcher a[lang^="it"]').click();
  await expect(page).toHaveURL(/\/it\/art\/?$/);
});

test("the menu shows the current section and opens by hover, keyboard and tap", async ({
  page,
  browser,
}) => {
  await page.goto("/art");
  const other = page.locator(".index-menu li").first();
  await expect(other).toHaveCSS("opacity", "0");
  await page.locator(".index-menu").hover();
  await expect(other).toHaveCSS("opacity", "1");

  await page.reload();
  await page.mouse.move(0, 600);
  await page.locator(".index-menu a").first().focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(other).toHaveCSS("opacity", "1");

  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 360, height: 740 },
  });
  const touch = await context.newPage();
  await touch.goto(new URL("/art", page.url()).href);
  await touch.locator(".index-menu button").tap();
  await expect(touch.locator(".index-menu li").first()).toHaveCSS("opacity", "1");
  await context.close();
});

test("blocks fade in on the first visit only", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.locator("html")).toHaveClass(/reveal/);
  await expect(page.locator("[data-reveal]:not(.in)")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/reveal/);
});

test("no animation with reduced motion", async ({ page }) => {
  await still(page);
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/reveal/);
  await expect(page.locator(".intro")).toBeHidden();
});

test("everything is visible without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  for (const path of ["/", "/contact"]) {
    await page.goto(path);
    await expect(page.locator(".intro")).toBeHidden();
    for (const block of await page.locator("[data-reveal]").all()) {
      await expect(block).toHaveCSS("opacity", "1");
    }
  }
  await context.close();
});

test("home: intro once per session, no biography, only Michelangelus", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fonts.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator(".intro")).toHaveClass(/play/);
  await expect(page.locator(".intro")).toBeHidden({ timeout: 5000 });
  await expect(page.getByText("My name is")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".intro")).not.toHaveClass(/play/);
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.filter((url) => !url.includes("/Michelangelus-"))).toEqual([]);
});

test("art: the view changes in place; no column without writings", async ({ page }) => {
  await page.goto("/art");
  await page.getByRole("button", { name: "Sections" }).click();
  await expect(page.locator('[data-panel="sections"]')).toBeVisible();
  await expect(page.locator('[data-panel="mosaic"]')).toBeHidden();
  await expect(page.locator('a[href="/column/art"]')).toHaveCount(0);
  expect((await page.goto("/column/art"))?.status()).toBe(404);
});

test("column: topic filter and English mark in the Italian list", async ({ page }) => {
  await page.goto("/column/tech");
  const items = page.locator("[data-kind]");
  const all = await items.count();
  await page.getByRole("button", { name: "On the road" }).click();
  const shown = await items.filter({ visible: true }).count();
  expect(shown).toBeGreaterThan(0);
  expect(shown).toBeLessThan(all);
  await page.goto("/it/column/tech");
  await expect(page.locator("[data-kind] .tag", { hasText: "EN" }).first()).toBeVisible();
});

test("tech: project order, talks and slides", async ({ page, request }) => {
  await page.goto("/tech");
  await expect(page.locator(".items h3").first()).toContainText("Eventi a Latina");
  await expect(page.getByText("at Cloud Native Days Italy")).toBeVisible();
  const slides = await page.getByRole("link", { name: "Slides" }).first().getAttribute("href");
  const response = await request.get(slides!);
  expect(response.headers()["content-type"]).toContain("pdf");
});

test("contact: copy with confirmation", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/contact");
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("status")).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "contact@fabriziocafolla.com"
  );
});

test("one bilingual 404", async ({ page }) => {
  for (const path of ["/inesistente", "/it/inesistente"]) {
    expect((await page.goto(path))?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText("404");
    await expect(page.locator('p[lang="it"]')).toBeVisible();
  }
});

test("no cookie after browsing", async ({ page, context }) => {
  for (const path of ["/", "/art", "/column/tech/terraform-a-deep-dive"]) await page.goto(path);
  expect(await context.cookies()).toEqual([]);
});
