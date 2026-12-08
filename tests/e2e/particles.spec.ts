import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test as base } from "@playwright/test";
import { existsSync } from "node:fs";
import type { Stats } from "../../src/components/particles/element";
import { checkBuild } from "../helpers/build";

const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
    // Without the intro of the home, which covers the page on a first visit.
    await context.addInitScript(() => sessionStorage.setItem("intro", "1"));
    await use(context);
  },
});

const stats = (effect: Locator) =>
  effect.evaluate((el) => (el as HTMLElement & { stats?: Stats }).stats);
const field = <K extends keyof Stats>(effect: Locator, key: K) =>
  expect.poll(async () => (await stats(effect))?.[key]);

async function portrait(page: Page) {
  await page.goto("/");
  const effect = page.locator("particle-effect").first();
  await expect(effect).toHaveAttribute("data-ready", "");
  await field(effect, "running").toBe(true);
  return effect;
}

async function over(page: Page, effect: Locator) {
  const box = (await effect.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 8 });
}

test("starts on the canvas over the image, and moves at rest", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const effect = await portrait(page);
  await field(effect, "count").toBeGreaterThan(1000);
  await field(effect, "displacement").toBeGreaterThan(0.05);
  const { frames } = (await stats(effect))!;
  await field(effect, "frames").toBeGreaterThan(frames);
  await expect(effect.locator("img")).toHaveCSS("opacity", "0");
  await expect(effect.locator("img")).toHaveAttribute("alt", "Fabrizio Cafolla");
  await expect(effect.locator("canvas")).toHaveAttribute("aria-hidden", "true");
  // The blocks of the page have finished fading in.
  for (const block of await page.locator("[data-reveal]").all())
    await expect(block).toHaveCSS("opacity", "1");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  expect(errors).toEqual([]);
});

test("the pointer moves the particles; they come back when it leaves", async ({ page }) => {
  const effect = await portrait(page);
  await over(page, effect);
  await field(effect, "displacement").toBeGreaterThan(5);
  await page.mouse.move(2, 2);
  await field(effect, "displacement").toBeLessThan(2);
});

test("two instances are independent; removed ones stop, and start again", async ({ page }) => {
  const first = await portrait(page);
  await first.evaluate((el) => document.querySelector(".home")!.prepend(el.cloneNode(true)));
  const copy = page.locator("particle-effect").first();
  const original = page.locator("particle-effect").last();
  await field(copy, "running").toBe(true);
  await copy.scrollIntoViewIfNeeded();
  await over(page, copy);
  await field(copy, "displacement").toBeGreaterThan(5);
  expect((await stats(original))!.displacement).toBeLessThan(2);

  const kept = (await copy.elementHandle())!;
  await kept.evaluate((el) => el.remove());
  expect(
    await kept.evaluate((el) => (el as HTMLElement & { stats?: Stats }).stats)
  ).toBeUndefined();
  await kept.evaluate((el) => document.querySelector(".home")!.prepend(el));
  await field(page.locator("particle-effect").first(), "running").toBe(true);
});

test("stops out of view and in a hidden tab", async ({ page }) => {
  const effect = await portrait(page);
  await page.evaluate(() => {
    document.body.style.paddingBottom = "3000px";
    scrollTo({ top: 2500, behavior: "instant" });
  });
  await field(effect, "running").toBe(false);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await field(effect, "running").toBe(true);

  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => value });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await hide(true);
  await field(effect, "running").toBe(false);
  await hide(false);
  await field(effect, "running").toBe(true);
});

// Notes the opacity of the image at every frame from the first one, until after the drawing.
async function watchImage(page: Page) {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const look = () => {
      const img = document.querySelector("particle-effect img");
      if (img) seen.push(getComputedStyle(img).opacity);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  return () => page.evaluate(() => (window as unknown as { seen: string[] }).seen);
}

test("the image is never shown on the way to the particles, back included", async ({ page }) => {
  const seen = await watchImage(page);
  // A late script and a late image: the area stays empty, the room is kept.
  await page.route(
    /\/(_astro\/ParticleEffect.*\.js|assets\/img\/profile.*\.(webp|avif))$/,
    async (route) => {
      await new Promise((done) =>
        setTimeout(done, route.request().url().endsWith(".js") ? 700 : 1200)
      );
      await route.continue();
    }
  );
  await page.goto("/", { waitUntil: "commit" });
  const effect = page.locator("particle-effect");
  await expect(effect.locator("img")).toHaveCSS("opacity", "0");
  // The room, without the fade and rise of the block around it.
  const room = () => effect.evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight]);
  const before = await room();
  await expect(effect).toHaveAttribute("data-ready", "", { timeout: 10_000 });
  await field(effect, "frames").toBeGreaterThan(20);
  expect(await room()).toEqual(before);
  expect((await seen()).length).toBeGreaterThan(20);
  expect(new Set(await seen())).toEqual(new Set(["0"]));

  await page.locator('.home-menu a[href="/art"]').click();
  await expect(page).toHaveURL(/\/art$/);
  await page.goBack();
  await expect(effect).toHaveAttribute("data-ready", "", { timeout: 10_000 });
  expect((await seen()).filter((opacity) => opacity !== "0")).toEqual([]);
});

test("reduced motion: still particles, not the image", async ({ page }) => {
  const seen = await watchImage(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const effect = page.locator("particle-effect");
  await expect(effect).toHaveAttribute("data-ready", "");
  await expect(effect.locator("canvas")).toHaveCSS("opacity", "1");
  await field(effect, "count").toBeGreaterThan(1000);
  expect(await stats(effect)).toMatchObject({ frames: 0, running: false, displacement: 0 });
  const picture = () =>
    effect.locator("canvas").evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  const first = await picture();
  await over(page, effect);
  await page.waitForTimeout(300);
  expect(await picture()).toBe(first);
  expect(new Set(await seen())).toEqual(new Set(["0"]));
});

test("reduced motion chosen while open stills it", async ({ page }) => {
  const effect = await portrait(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await field(effect, "running").toBe(false);
  await field(effect, "displacement").toBe(0);
  await expect(effect).toHaveAttribute("data-ready", "");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await field(effect, "running").toBe(true);
});

test("no JavaScript, no canvas, a broken image: the image at once", async ({
  browser,
  baseURL,
}) => {
  for (const broken of ["javascript", "canvas", "image"]) {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: broken !== "javascript",
    });
    if (broken === "canvas")
      await context.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
      });
    if (broken === "image")
      await context.route(/profile.*\.(webp|avif)$/, (route) => route.abort());
    const page = await context.newPage();
    await page.goto("/");
    const effect = page.locator("particle-effect");
    await expect(effect.locator("img"), broken).toHaveCSS("opacity", "1", { timeout: 2000 });
    await expect(effect, broken).not.toHaveAttribute("data-ready", "");
    await context.close();
  }
});

test("a script that never arrives, or a canvas that cannot be read: the image after a while", async ({
  browser,
  baseURL,
}) => {
  for (const broken of ["script", "pixels"]) {
    const context = await browser.newContext({ baseURL });
    if (broken === "script") await context.route(/ParticleEffect.*\.js$/, (route) => route.abort());
    else
      await context.addInitScript(() => {
        CanvasRenderingContext2D.prototype.getImageData = () => {
          throw new Error("no pixels");
        };
      });
    const page = await context.newPage();
    await page.goto("/");
    const img = page.locator("particle-effect img");
    if (broken === "script") await expect(img).toHaveCSS("opacity", "0");
    await expect(img, broken).toHaveCSS("opacity", "1", { timeout: 8000 });
    await context.close();
  }
});

test("follows a resize without sideways scroll", async ({ page }) => {
  const effect = await portrait(page);
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await expect
      .poll(() =>
        effect.evaluate((el) => {
          const canvas = el.querySelector("canvas")!.getBoundingClientRect();
          const image = el.querySelector("img")!.getBoundingClientRect();
          return Math.abs(canvas.x + canvas.width / 2 - (image.x + image.width / 2));
        })
      )
      .toBeLessThan(1);
    const canvas = (await effect.locator("canvas").boundingBox())!;
    expect(canvas.x).toBeGreaterThanOrEqual(0);
    expect(canvas.x + canvas.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    );
  }
});

test("a touch drag on the image scrolls the page", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 600 },
  });
  const page = await context.newPage();
  const effect = await portrait(page);
  await page.evaluate(() => (document.body.style.paddingBottom = "2000px"));
  const box = (await effect.boundingBox())!;
  const cdp = await context.newCDPSession(page);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", at?: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: at === undefined ? [] : [{ x, y: at }],
    });
  await touch("touchStart", y);
  for (let i = 1; i <= 10; i++) await touch("touchMove", y - i * 20);
  await touch("touchEnd");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
  await context.close();
});

test("only the pages that use the effect load it; no playground in the build", async ({
  request,
}) => {
  test.skip(!process.env.E2E_PREVIEW, "reads the build: run `just test-e2e`");
  const { pages } = checkBuild("dist");
  // A page that imports an image component may carry the styles of the effect, never its script.
  const home = ["/", "/it"];
  for (const [path, html] of pages) {
    expect(html.includes("<particle-effect"), path).toBe(home.includes(path));
    expect(/<script[^>]*ParticleEffect/.test(html), path).toBe(home.includes(path));
  }
  expect(existsSync("dist/playground")).toBe(false);
  expect((await request.get("/playground/portrait")).status()).toBe(404);
});
