import { expect, type Page, test as base } from "@playwright/test";

// The fade in of the blocks, on every kind of page.
const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
    await use(context);
  },
});

const PAGES = [
  "/",
  "/art",
  "/art/wayfarer",
  "/life-and-tech",
  "/contact",
  "/column/life-and-tech",
  "/column/life-and-tech/terraform-a-deep-dive",
  "/privacy-policy",
  "/terms-and-conditions",
  "/cookie-policy",
  "/it",
  "/it/art",
  "/it/art/wayfarer",
  "/it/life-and-tech",
  "/it/contact",
  "/it/column/life-and-tech",
  "/it/privacy-policy",
  "/inesistente",
];

/** Visible text and pictures that no fading block contains. */
const outside = (page: Page) =>
  page.evaluate(() =>
    [...document.body.querySelectorAll<HTMLElement>("*")]
      .filter(
        (el) =>
          (el.matches("img, iframe, video") ||
            [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim())) &&
          el.checkVisibility({ visibilityProperty: true }) &&
          // Not page content: the intro, the skip link, text for screen readers only.
          !el.closest(
            "script, style, noscript, dialog, .intro, .skip-link, .visually-hidden, [role='status']"
          ) &&
          !el.closest("[data-reveal], [data-reveal-each] > *")
      )
      .map(
        (el) =>
          `${el.tagName.toLowerCase()}.${el.className}: ${el.textContent!.trim().slice(0, 30)}`
      )
  );

const hidden = (page: Page) =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        "[data-reveal], [data-reveal-each] > *, main picture:not(particle-effect picture) img"
      ),
    ]
      // A lazy image that was never near the screen is not waited for.
      .filter((el) => !(el instanceof HTMLImageElement && !el.complete))
      .filter((el) => el.checkVisibility() && getComputedStyle(el).opacity !== "1")
      .map((el) => `${el.tagName.toLowerCase()}.${el.className}`)
  );

async function scrollThrough(page: Page) {
  const height = page.viewportSize()!.height;
  for (let y = 0; ; y += height / 2) {
    const end = await page.evaluate((top) => {
      scrollTo({ top, behavior: "instant" });
      return top >= document.documentElement.scrollHeight - innerHeight;
    }, y);
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 30)))
    );
    if (end) return;
  }
}

for (const path of PAGES) {
  test(`${path}: every block fades in, and none stays hidden`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("html")).toHaveClass(/reveal/);
    expect(await outside(page)).toEqual([]);
    await scrollThrough(page);
    await expect.poll(() => hidden(page)).toEqual([]);
  });
}

test("with reduced motion nothing animates", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of PAGES) {
    await page.goto(path);
    expect(await hidden(page), path).toEqual([]);
    const moving = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("body *")]
        .filter((el) => {
          const style = getComputedStyle(el);
          const lasts = (value: string) => value.split(",").some((time) => parseFloat(time) > 0.01);
          return (
            lasts(style.transitionDuration) ||
            (style.animationName !== "none" && lasts(style.animationDuration))
          );
        })
        .map((el) => `${el.tagName.toLowerCase()}.${el.className}`)
    );
    expect([...new Set(moving)], path).toEqual([]);
  }
});

test("without JavaScript everything is visible", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  for (const path of PAGES) {
    await page.goto(path);
    const faded = await page
      .locator("[data-reveal], [data-reveal-each] > *, main picture img")
      .evaluateAll((blocks) => blocks.filter((el) => getComputedStyle(el).opacity !== "1").length);
    expect(faded, path).toBe(0);
  }
  await context.close();
});

test("the blocks of an article appear one by one, a later image once decoded", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(/\/assets\/img\/.*\.avif$/, async (route) => {
    await held;
    await route.continue();
  });
  // Tall enough for the cover and the first paragraphs.
  await page.setViewportSize({ width: 1280, height: 2400 });
  await page.goto("/column/life-and-tech/roadtrip-southern-morocco", {
    waitUntil: "domcontentloaded",
  });
  const images = page.locator("main picture img");
  // The first screen has no fade of its own.
  await expect(images.first()).toHaveCSS("opacity", "1");
  const later = images.last();
  const size = () => later.evaluate((img: HTMLImageElement) => [img.offsetWidth, img.offsetHeight]);
  const box = await size();
  await expect(page.locator(".prose > .in").first()).toHaveCSS("opacity", "1");
  await expect(later).toHaveCSS("opacity", "0");
  expect(await page.locator(".prose > :not(.in)").count()).toBeGreaterThan(5);
  release();
  await later.scrollIntoViewIfNeeded();
  await expect(later).toHaveCSS("opacity", "1");
  expect(await size()).toEqual(box);
});

test("after a page change and back, nothing is stuck hidden", async ({ page }) => {
  await page.goto("/life-and-tech");
  await scrollThrough(page);
  await expect.poll(() => hidden(page)).toEqual([]);
  await page.locator('main a[href="/column/life-and-tech"]').click();
  await expect(page).toHaveURL(/\/column\/life-and-tech$/);
  await scrollThrough(page);
  await expect.poll(() => hidden(page)).toEqual([]);
  await page.goBack();
  await expect(page).toHaveURL(/\/life-and-tech$/);
  await scrollThrough(page);
  await expect.poll(() => hidden(page)).toEqual([]);
  // Seen once: no fade the second time.
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/reveal/);
});

test("a page opened at its end shows what is on screen, and the rest on the way up", async ({
  page,
}) => {
  await page.goto("/column/life-and-tech/terraform-a-deep-dive#hands-on");
  await expect(page.locator(".prose")).toHaveCSS("opacity", "1");
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await scrollThrough(page);
  await expect.poll(() => hidden(page)).toEqual([]);
});

test("a hidden view and a filtered list show without waiting", async ({ page }) => {
  await page.goto("/art");
  await page.getByRole("button", { name: "Sections" }).click();
  await scrollThrough(page);
  await expect.poll(() => hidden(page)).toEqual([]);
});
