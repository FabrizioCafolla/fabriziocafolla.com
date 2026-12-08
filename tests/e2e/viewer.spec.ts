import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test as base } from "@playwright/test";

// The full screen viewer on the Art page, a project page and an article.
const test = base.extend<{ errors: string[] }>({
  context: async ({ context }, use) => {
    await context.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
    await use(context);
  },
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error" && !message.text().startsWith("Failed to load resource"))
          errors.push(message.text());
      });
      page.on("response", (response) => {
        if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
      });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

const PAGES = ["/art", "/art/wayfarer", "/column/life-and-tech/roadtrip-north-sardinia"];

const dialog = (page: Page) => page.locator("dialog.image-viewer");
const image = (page: Page) => dialog(page).locator(".image-viewer__img");
const position = (page: Page) => dialog(page).locator(".image-viewer__position");
const triggers = (page: Page) => page.locator('[data-viewer="photos"]').filter({ visible: true });
const scale = (page: Page) =>
  image(page).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
const offset = (page: Page) =>
  image(page).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).e);

async function open(page: Page, trigger: Locator) {
  await trigger.click();
  await expect(dialog(page)).toBeVisible();
  await expect
    .poll(() => image(page).evaluate((el: HTMLImageElement) => el.naturalWidth))
    .not.toBe(0);
}

const centre = async (page: Page) => {
  const box = (await dialog(page).locator(".image-viewer__stage").boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

for (const path of PAGES) {
  test(`${path}: every image opens, arrows go round, Escape returns the focus`, async ({
    page,
  }) => {
    await page.goto(path);
    const count = await triggers(page).count();
    expect(count).toBeGreaterThan(1);
    // The reading order of the page: the given order, else the document order.
    const sources = await triggers(page).evaluateAll((items) =>
      items
        .map((item) => [Number((item as HTMLElement).dataset.viewerOrder ?? 0), item] as const)
        .sort((a, b) => a[0] - b[0])
        .map(([, item]) => item.getAttribute("href")!)
    );
    expect(new Set(sources).size).toBe(count);
    for (const trigger of await triggers(page).all()) {
      const source = (await trigger.getAttribute("href"))!;
      await open(page, trigger);
      await expect(image(page)).toHaveAttribute("src", source);
      await expect(position(page)).toHaveText(`${sources.indexOf(source) + 1} of ${count}`);
      await page.keyboard.press("Escape");
      await expect(dialog(page)).toBeHidden();
      await expect(trigger).toBeFocused();
    }
    await open(page, triggers(page).and(page.locator(`[href="${sources[0]}"]`)));
    for (let step = 1; step <= count; step++) {
      await page.keyboard.press("ArrowRight");
      await expect(image(page)).toHaveAttribute("src", sources[step % count]);
    }
    await page.keyboard.press("ArrowLeft");
    await expect(image(page)).toHaveAttribute("src", sources[count - 1]);
    await dialog(page).getByRole("button", { name: "Next" }).click();
    await expect(image(page)).toHaveAttribute("src", sources[0]);
    await dialog(page).getByRole("button", { name: "Close" }).click();
    await expect(dialog(page)).toBeHidden();
  });

  test(`${path}: zoom by wheel, double click, keys and buttons, then drag`, async ({ page }) => {
    await page.goto(path);
    await open(page, triggers(page).first());
    const source = await image(page).getAttribute("src");
    const { x, y } = await centre(page);

    await page.mouse.move(x, y);
    // Far enough for a square image to be wider than a landscape screen.
    await page.mouse.wheel(0, -800);
    await expect.poll(() => scale(page)).toBeGreaterThan(1.5);
    const before = await offset(page);
    await page.mouse.down();
    await page.mouse.move(x + 120, y, { steps: 5 });
    await page.mouse.up();
    await expect.poll(() => offset(page)).toBeGreaterThan(before);
    // Zoomed in, the arrows move the image and not the group.
    await page.keyboard.press("ArrowRight");
    await expect(image(page)).toHaveAttribute("src", source!);
    await page.keyboard.press("0");
    await expect.poll(() => scale(page)).toBe(1);

    await page.mouse.dblclick(x, y);
    await expect.poll(() => scale(page)).toBe(2.5);
    await page.mouse.dblclick(x, y);
    await expect.poll(() => scale(page)).toBe(1);

    await page.keyboard.press("+");
    await expect.poll(() => scale(page)).toBe(1.5);
    await page.keyboard.press("-");
    await expect.poll(() => scale(page)).toBe(1);
    await dialog(page).getByRole("button", { name: "Zoom in" }).click();
    await expect.poll(() => scale(page)).toBe(1.5);
    await dialog(page).getByRole("button", { name: "Zoom out" }).click();
    await expect.poll(() => scale(page)).toBe(1);
  });

  test(`${path}: on a 390px touch screen, swipe, pinch, double tap, drag; axe`, async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(path);
    await triggers(page).first().tap();
    await expect(dialog(page)).toBeVisible();
    await expect
      .poll(() => image(page).evaluate((el: HTMLImageElement) => el.naturalWidth))
      .not.toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390
    );
    for (const button of await dialog(page).locator("button").all()) {
      const box = (await button.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
      expect(box.y + box.height).toBeLessThanOrEqual(844);
    }
    const { violations } = await new AxeBuilder({ page }).include("dialog.image-viewer").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);

    // Real touch events: Playwright has no gesture API of its own.
    const cdp = await context.newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...points: number[][]) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map(([x, y], id) => ({ x, y, id })),
      });
    const { x, y } = await centre(page);
    const drag = async (dx: number) => {
      await touch("touchStart", [x, y]);
      for (let i = 1; i <= 5; i++) await touch("touchMove", [x + (dx * i) / 5, y]);
      await touch("touchEnd");
    };
    const tap = async () => {
      await touch("touchStart", [x, y]);
      await touch("touchEnd");
    };
    const first = (await position(page).textContent())!;
    await drag(-150);
    await expect(position(page)).not.toHaveText(first);
    await drag(150);
    await expect(position(page)).toHaveText(first);

    await touch("touchStart", [x - 30, y], [x + 30, y]);
    for (let i = 1; i <= 5; i++)
      await touch("touchMove", [x - 30 - i * 15, y], [x + 30 + i * 15, y]);
    await touch("touchEnd");
    await expect.poll(() => scale(page)).toBeGreaterThan(2);
    const before = await offset(page);
    await drag(100);
    await expect.poll(() => offset(page)).toBeGreaterThan(before);
    await expect(position(page)).toHaveText(first);

    await page.waitForTimeout(400); // past the double tap window
    await tap();
    await tap();
    await expect.poll(() => scale(page)).toBe(1);
    await page.waitForTimeout(400);
    await tap();
    await tap();
    await expect.poll(() => scale(page)).toBe(2.5);

    await dialog(page).getByRole("button", { name: "Close" }).tap();
    await expect(dialog(page)).toBeHidden();
    expect(errors).toEqual([]);
    await context.close();
  });
}

test("art: title, place and year; the order runs across the projects", async ({ page }) => {
  await page.goto("/art");
  const first = page.locator('[data-viewer-order="0"]').filter({ visible: true });
  await open(page, first);
  const caption = dialog(page).locator("figcaption");
  await expect(caption.locator(".image-viewer__title")).toHaveText(
    (await first.getAttribute("data-viewer-title"))!
  );
  await expect(caption.locator(".image-viewer__text")).toHaveText(/^.+ · \d{4}$/);
  await expect(dialog(page)).toHaveCSS("background-color", "rgb(255, 255, 255)");
  // Visible over a dark photograph.
  await expect(dialog(page).getByRole("button", { name: "Next" })).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)"
  );
});

test("article: no caption where the image has no title", async ({ page }) => {
  await page.goto("/column/life-and-tech/roadtrip-north-sardinia");
  await open(page, triggers(page).first());
  await expect(dialog(page).locator(".image-viewer__title")).toHaveText("");
  await expect(dialog(page).locator(".image-viewer__text")).toHaveText("");
});

test("the Italian pages have Italian controls", async ({ page }) => {
  await page.goto("/it/art/wayfarer");
  await open(page, triggers(page).first());
  await expect(position(page)).toHaveText(/^1 di \d+$/);
  for (const name of ["Chiudi", "Precedente", "Successiva", "Ingrandisci", "Riduci"])
    await expect(page.getByRole("button", { name })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Visore immagini" })).toBeVisible();
});

// The whole image on screen, from a file with enough pixels for it.
for (const [width, height, dpr] of [
  [1440, 900, 1],
  [1440, 900, 2],
  [390, 844, 3],
]) {
  test(`every image is whole and sharp at ${width}px, density ${dpr}`, async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      viewport: { width, height },
      deviceScaleFactor: dpr,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    for (const path of PAGES) {
      await page.goto(path);
      await triggers(page).first().click();
      const count = await triggers(page).count();
      for (let step = 1; step <= count; step++) {
        await expect(position(page)).toHaveText(`${step} of ${count}`);
        await expect
          .poll(() =>
            image(page).evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)
          )
          .toBe(true);
        const shown = await image(page).evaluate(async (el: HTMLImageElement) => {
          const widthOf = async (url: string) => {
            const probe = new Image();
            probe.src = url;
            await probe.decode();
            return [probe.naturalWidth, probe.naturalHeight];
          };
          // `naturalWidth` of an element with `srcset` is corrected for density: read the files.
          const [loaded, loadedHeight] = await widthOf(el.currentSrc);
          const trigger = [...document.querySelectorAll<HTMLElement>("[data-viewer-src]")].find(
            (item) => item.dataset.viewerSrcset!.includes(new URL(el.currentSrc).pathname)
          )!;
          const [widest] = await widthOf(trigger.dataset.viewerSrc!);
          const box = el.getBoundingClientRect();
          const stage = el.parentElement!.getBoundingClientRect();
          const drawn = Math.min(box.width, (box.height * loaded) / loadedHeight);
          return {
            inside: box.height <= stage.height + 1 && box.width <= stage.width + 1,
            bottom: box.bottom,
            right: box.right,
            enough: loaded >= Math.min(drawn * window.devicePixelRatio, widest) - 1,
          };
        });
        expect(shown.inside, `${path} image ${step}`).toBe(true);
        expect(shown.bottom).toBeLessThanOrEqual(height);
        expect(shown.right).toBeLessThanOrEqual(width);
        expect(shown.enough, `${path} image ${step}`).toBe(true);
        await page.keyboard.press("ArrowRight");
      }
      await page.keyboard.press("Escape");
    }
    await context.close();
  });
}
