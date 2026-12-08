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
  "/it/terms-and-conditions",
  "/it/cookie-policy",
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

test("no language selector on an English-only entry, one on a translated page", async ({
  page,
}) => {
  await page.goto("/column/life-and-tech/terraform-a-deep-dive");
  await expect(page.locator(".language-switcher")).toHaveCount(0);
  await page.goto("/art");
  await page.locator('.language-switcher a[lang^="it"]').click();
  await expect(page).toHaveURL(/\/it\/art\/?$/);
});

test("MENU opens by hover, keyboard and tap", async ({ page, browser }) => {
  await page.goto("/art");
  const first = page.locator(".index-menu li").first();
  const button = page.locator(".index-menu button");
  await expect(button).toHaveText("Menu");
  await expect(button).toHaveCSS("text-transform", "uppercase");
  await expect(first).toHaveCSS("opacity", "0");
  await button.hover();
  await expect(first).toHaveCSS("opacity", "1");
  await expect(page.locator(".index-menu a")).toHaveText(["Art", "Life & Tech", "Contact"]);
  await expect(page.locator('.index-menu a[aria-current="true"]')).toHaveText("Art");

  await page.reload();
  await page.mouse.move(0, 600);
  await button.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(first).toHaveCSS("opacity", "1");

  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 360, height: 740 },
  });
  const touch = await context.newPage();
  await touch.goto(new URL("/art", page.url()).href);
  await touch.locator(".index-menu button").tap();
  await expect(touch.locator(".index-menu li").first()).toHaveCSS("opacity", "1");
  await touch.locator(".index-menu button").tap();
  await expect(touch.locator(".index-menu li").first()).toHaveCSS("opacity", "0");
  await context.close();
});

// The list opens leftwards on the line of the button; what it would run over gives way.
for (const width of [1440, 800, 390, 320]) {
  test(`the open menu at ${width}px, beside a long title`, async ({ page }) => {
    await still(page);
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/column/life-and-tech/terraform-from-zero-to-best-practices");
    await page.locator(".index-menu button").click();
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const list = await box(".index-menu ul");
    const button = await box(".index-menu button");
    expect(list.x + list.width).toBeLessThanOrEqual(button.x + 1);
    expect(Math.abs(list.y + list.height - button.y - button.height)).toBeLessThan(2);
    expect(list.x).toBeGreaterThanOrEqual(0);
    // The words of the title, not its box, which spans the whole column.
    const title = await page.locator("h1").evaluate((h1) => {
      const range = document.createRange();
      range.selectNodeContents(h1);
      return range.getBoundingClientRect().toJSON();
    });
    const apart = list.x >= title.x + title.width || list.y >= title.y + title.height;
    if (!apart) await expect(page.locator("h1")).toHaveCSS("opacity", "0");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    );
  });
}

for (const path of ["/art", "/life-and-tech", "/it/art", "/it/life-and-tech"]) {
  test(`${path}: the sentence under the title is a centred quotation`, async ({ page }) => {
    await still(page);
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      const sentence = page.locator(".page-lead");
      const lead = (await sentence.boundingBox())!;
      const main = await page.evaluate(() => document.documentElement.clientWidth);
      expect(Math.abs(lead.x + lead.width / 2 - main / 2)).toBeLessThan(1);
      await expect(sentence).toHaveCSS("text-align", "center");
      await expect(sentence).toHaveCSS("font-style", "italic");
      const [open, close, line] = await sentence.evaluate((el) => [
        getComputedStyle(el, "::before").content,
        getComputedStyle(el, "::after").content,
        parseFloat(getComputedStyle(el).lineHeight),
      ]);
      expect([open, close]).toEqual(['"“"', '"”"']);
      if (width === 1440 && path.endsWith("/art"))
        expect(Math.round(lead.height / (line as number))).toBeLessThanOrEqual(2);
      // What follows starts on the first screen.
      const next = (await page
        .locator(".page-lead ~ *")
        .filter({ visible: true })
        .first()
        .boundingBox())!;
      expect(next.y).toBeLessThan(height);
    }
  });
}

test("Home is the first link of the footer, not an entry of the menu", async ({ page }) => {
  for (const [path, home] of [
    ["/art", "/"],
    ["/it/art", "/it"],
  ]) {
    await page.goto(path);
    const first = page.locator(".legal-links a").first();
    await expect(first).toHaveText("Home");
    await expect(first).toHaveAttribute("href", home);
    await expect(page.locator(`.index-menu a[href="${home}"]`)).toHaveCount(0);
  }
});

for (const [path, notice] of [
  ["/", "All rights reserved."],
  ["/it", "Tutti i diritti riservati."],
]) {
  test(`${path}: the rights notice is on the first screen`, async ({ page }) => {
    await still(page);
    for (const [width, height] of [
      [1440, 900],
      [1440, 760],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      const line = page.getByText(`© ${new Date().getFullYear()} Fabrizio Cafolla. ${notice}`);
      await expect(line).toBeInViewport({ ratio: 1 });
    }
  });
}

test("legal documents say when they were last updated", async ({ page }) => {
  for (const [path, line] of [
    ["/privacy-policy", "Last updated: December 7, 2026"],
    ["/it/privacy-policy", "Ultimo aggiornamento: 7 dicembre 2026"],
  ]) {
    await page.goto(path);
    await expect(page.locator(".prose > .role")).toHaveText(line);
  }
});

test("blocks fade in on the first visit only", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.locator("html")).toHaveClass(/reveal/);
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await expect(page.locator("[data-reveal]:not(.in)")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/reveal/);
});

test("the art page, with its hidden layouts, also fades in once", async ({ page }) => {
  await page.goto("/art");
  const blocks = page.locator("[data-reveal]").filter({ visible: true });
  for (const block of await blocks.all()) await block.scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("seen:/art"))).toBe("1");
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

test("home: language at the top left, portrait and menu on the axis of the page", async ({
  page,
}) => {
  await still(page);
  for (const path of ["/", "/it"])
    for (const [width, height] of [
      [1440, 900],
      [1440, 760],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      const language = (await page.locator(".language-switcher").boundingBox())!;
      const portrait = (await page.locator(".home .me").boundingBox())!;
      expect(language.x).toBeLessThan(100);
      expect(language.y).toBeLessThan(portrait.y);
      // The words of the menu, from the first letter to the last.
      const menu = await page.evaluate(() => {
        const words = [...document.querySelectorAll(".home-menu a")].map((link) => {
          const range = document.createRange();
          range.selectNodeContents(link);
          return range.getBoundingClientRect();
        });
        return (words[0].left + words[words.length - 1].right) / 2;
      });
      const middle = await page.evaluate(() => document.documentElement.clientWidth / 2);
      expect(Math.abs(portrait.x + portrait.width / 2 - middle)).toBeLessThan(1);
      expect(Math.abs(menu - middle)).toBeLessThan(1.5);
    }
});

test("inner pages: the title in the bar, headings on one third of the width", async ({ page }) => {
  await still(page);
  await page.goto("/life-and-tech");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator(".site-header h1")).toHaveText("Life & Tech");
  await expect(page.locator(".site-header h1")).toHaveCSS("font-style", "italic");
  const row = page.locator(".row").nth(1);
  const heading = (await row.locator("> h2").boundingBox())!;
  const content = (await row.locator("> div").boundingBox())!;
  expect(content.width / heading.width).toBeCloseTo(2, 1);
});

test("code is set in IBM Plex Mono, everything else in Michelangelus", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fonts.push(new URL(request.url()).pathname);
  });
  await page.goto("/column/life-and-tech/terraform-a-deep-dive");
  await expect(page.locator(".prose code").first()).toHaveCSS("font-family", /IBM Plex Mono/);
  await page.evaluate(() => document.fonts.ready);
  const families = await page.evaluate(() =>
    [...document.fonts]
      .filter((font) => font.status === "loaded")
      .map((font) => font.family.replace(/["']|-[0-9a-f]{16}.*/g, ""))
  );
  expect(new Set(families)).toEqual(new Set(["Michelangelus", "IBM Plex Mono"]));
  expect(fonts.filter((url) => !/\/Michelangelus-|^\/_astro\/fonts\//.test(url))).toEqual([]);
});

test("art: the view changes in place; no column without writings", async ({ page }) => {
  await page.goto("/art");
  await page.getByRole("button", { name: "Sections" }).click();
  await expect(page.locator('[data-panel="sections"]')).toBeVisible();
  await expect(page.locator('[data-panel="mosaic"]')).toBeHidden();
  await expect(page.locator('a[href="/column/art"]')).toHaveCount(0);
  expect((await page.goto("/column/art"))?.status()).toBe(404);
});

// Views and filters are the same boxed choice.
for (const width of [1440, 390]) {
  for (const [path, first, second] of [
    ["/art", "Mosaic", "Sections"],
    ["/column/life-and-tech", "All", "On the road"],
  ]) {
    test(`${path} at ${width}px: boxed choices, the chosen one filled`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const choices = page.locator("main .choice");
      await expect(choices).toHaveCount(2);
      for (const button of await choices.all()) {
        const box = (await button.boundingBox())!;
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        // The label stays on one line.
        expect(box.height).toBe(44);
        await expect(button).toHaveCSS("border-top-width", "1px");
        await expect(button).toHaveCSS("text-transform", "uppercase");
      }
      const chosen = page.getByRole("button", { name: first, exact: true });
      const other = page.getByRole("button", { name: second });
      await expect(chosen).toHaveAttribute("aria-pressed", "true");
      await expect(chosen).toHaveCSS("background-color", "rgb(40, 112, 98)");
      await expect(chosen).toHaveCSS("color", "rgb(255, 255, 255)");
      await expect(other).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await other.click();
      await expect(other).toHaveAttribute("aria-pressed", "true");
      await expect(other).toHaveCSS("background-color", "rgb(40, 112, 98)");
      await expect(chosen).toHaveAttribute("aria-pressed", "false");
    });
  }
}

test("no line above the first title, one between rows", async ({ page }) => {
  for (const path of [
    "/art",
    "/life-and-tech",
    "/column/life-and-tech",
    "/privacy-policy",
    "/it/art",
  ]) {
    await page.goto(path);
    await expect(page.locator("main .row").first()).toHaveCSS("border-top-width", "0px");
    // The line stays between rows.
    if ((await page.locator("main .row").count()) > 1)
      await expect(page.locator("main .row").nth(1)).toHaveCSS("border-top-width", "1px");
  }
});

test("art: two to four columns, no photograph cropped", async ({ page }) => {
  await still(page);
  for (const [width, columns] of [
    [360, 2],
    [900, 3],
    [1400, 4],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/art");
    await expect(
      page.locator(".mosaic .wall").filter({ visible: true }).locator("> div")
    ).toHaveCount(columns);
  }
  for (const image of await page.locator(".mosaic img").filter({ visible: true }).all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).not.toBe(0);
    const difference = await image.evaluate(
      (el: HTMLImageElement) =>
        el.clientWidth / el.clientHeight - el.naturalWidth / el.naturalHeight
    );
    expect(Math.abs(difference)).toBeLessThan(0.02);
  }
});

test("article: contents beside the text, cover and reading time", async ({ page }) => {
  await page.goto("/column/life-and-tech/terraform-a-deep-dive");
  await expect(page.locator(".contents a").first()).toBeVisible();
  await expect(page.locator('main img[src*="cover"]')).toHaveCount(1);
  await expect(page.locator(".entry-meta")).toContainText(/\d+ min/);
});

test("column: topic filter and English mark in the Italian list", async ({ page }) => {
  await page.goto("/column/life-and-tech");
  const items = page.locator("[data-kind]");
  const all = await items.count();
  const topic = page.getByRole("button", { name: "On the road" });
  await topic.click();
  await expect(topic).toHaveAttribute("aria-pressed", "true");
  const shown = await items.filter({ visible: true }).count();
  expect(shown).toBeGreaterThan(0);
  expect(shown).toBeLessThan(all);
  await page.goto("/it/column/life-and-tech");
  await expect(page.locator("[data-kind] .tag", { hasText: "EN" }).first()).toBeVisible();
});

test("tech: project order, talks and slides", async ({ page, request }) => {
  await page.goto("/life-and-tech");
  // The articles come first, right after the sentence.
  await expect(page.locator(".page-lead + .row > h2")).toHaveText("Tech articles");
  const community = page.locator(".row", { hasText: "Community projects" });
  await expect(community.locator(".items h3").first()).toContainText("Eventi a Latina");
  await expect(page.getByText("at Cloud Native Days Italy")).toBeVisible();
  const talk = page.locator("li.dated", { hasText: "at Cloud Native Days Italy" });
  await expect(talk.locator(".tag")).toHaveText(/talk/i);
  const podcast = page.locator("li.dated", { hasText: "on Spotify" });
  await expect(podcast.locator(".tag")).toHaveText(/podcast/i);
  const slides = await page.getByRole("link", { name: "Slides" }).first().getAttribute("href");
  const response = await request.get(slides!);
  expect(response.headers()["content-type"]).toContain("pdf");
});

test("contact and project facts are on the axis of the page", async ({ page }) => {
  await still(page);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, selector] of [
      ["/contact", ".contact .label, .contact .mail a, .contact .lk > *, .contact .profile a"],
      ["/it/contact", ".contact .label, .contact .mail a, .contact .lk > *, .contact .profile a"],
      ["/art/wayfarer", ".facts span"],
      ["/it/art/wayfarer", ".facts span"],
    ]) {
      await page.goto(path);
      const offsets = await page.locator(selector).evaluateAll((elements) =>
        elements.map((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const box = range.getBoundingClientRect();
          return Math.abs((box.left + box.right - document.documentElement.clientWidth) / 2);
        })
      );
      for (const offset of offsets) expect(offset, `${path} at ${width}`).toBeLessThan(2);
    }
  }
});

test("contact: copy with confirmation", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/contact");
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("status")).toHaveText("Copied");
  await expect(page.locator(".profile a")).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/fabrizio-cafolla/"
  );
  await expect(page.locator("form")).toHaveCount(0);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "contact@fabriziocafolla.com"
  );
});

test("one bilingual 404", async ({ page }) => {
  for (const path of ["/inesistente", "/it/inesistente"]) {
    expect((await page.goto(path))?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText("404");
    await expect(page.locator('p[lang="it"]')).toBeVisible();
    await expect(page.locator(".site-header .index-menu a")).toHaveCount(3);
    await expect(page.locator('main a[href="/"]')).toBeVisible();
  }
});

test("no cookie after browsing", async ({ page, context }) => {
  for (const path of ["/", "/art", "/column/life-and-tech/terraform-a-deep-dive"])
    await page.goto(path);
  expect(await context.cookies()).toEqual([]);
});

test("an old address lands on its new page", async ({ page }) => {
  await page.goto("/blog/terraform-a-deep-dive");
  await expect(page).toHaveURL(/\/column\/life-and-tech\/terraform-a-deep-dive$/);
});

test("the old addresses of Life & Tech lead to the new one", async ({ page }) => {
  for (const prefix of ["", "/it"]) {
    await page.goto(`${prefix}/tech`);
    await expect(page).toHaveURL(new RegExp(`${prefix}/life-and-tech$`));
    await page.goto(prefix || "/");
    await expect(page.locator(`.home-menu a[href="${prefix}/life-and-tech"]`)).toHaveCount(1);
  }
});

test("the renamed photo project keeps its old addresses", async ({ page }) => {
  for (const prefix of ["", "/it"]) {
    await page.goto(`${prefix}/art/life`);
    await expect(page).toHaveURL(new RegExp(`${prefix}/art/wayfarer$`));
    await expect(page.locator("h1")).toHaveText(prefix ? "Viandante" : "Wayfarer");
  }
});

test("art: the first photographs load at once, the first one first", async ({ page }) => {
  await page.goto("/art");
  const first = page.locator('[data-panel="mosaic"] .mosaic').first();
  await expect(first.locator('.wall-4 img[fetchpriority="high"]')).toHaveCount(1);
  await expect(first.locator('.wall-4 img[loading="eager"]')).not.toHaveCount(0);
  const others = page.locator('[data-panel="mosaic"] .mosaic').nth(1);
  await expect(others.locator('img[loading="eager"]')).toHaveCount(0);
  // One file for each, whichever set of columns is shown.
  const sizes = await first
    .locator('picture:has(img[loading="eager"]) source')
    .evaluateAll((sources) => [...new Set(sources.map((source) => source.getAttribute("sizes")))]);
  expect(sizes).toHaveLength(1);
});

test("languages and contents have 44px touch areas", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    reducedMotion: "reduce",
    viewport: { width: 1024, height: 800 },
  });
  const page = await context.newPage();
  await page.goto("/column/life-and-tech/terraform-a-deep-dive");
  for (const link of await page.locator(".language-switcher a").all()) {
    // The corners of a 44px square on the outer side of the mark all belong to the link.
    const missed = await link.evaluate((a) => {
      const box = a.getBoundingClientRect();
      const first = a.closest("li")!.matches(":first-child");
      const left = first ? Math.min(box.left, box.right - 44) : box.left;
      const top = box.top + box.height / 2 - 22;
      return [1, 43]
        .flatMap((x) => [1, 43].map((y) => document.elementFromPoint(left + x, top + y)))
        .filter((hit) => hit !== a).length;
    });
    expect(missed).toBe(0);
  }
  const heights = await page
    .locator(".contents a")
    .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(0);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  await context.close();
});

test("every target outside running text has a 44px touch area of its own", async ({
  browser,
  baseURL,
}) => {
  const missed: string[] = [];
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      baseURL,
      reducedMotion: "reduce",
      viewport: { width, height: 900 },
    });
    const page = await context.newPage();
    for (const path of ["/", "/art", "/life-and-tech", "/column/life-and-tech", "/contact"]) {
      await page.goto(path);
      const menu = page.locator(".index-menu button");
      if (await menu.count()) {
        await menu.click();
        // The entries slide in.
        await expect(page.locator(".index-menu li").last()).toHaveCSS("opacity", "1");
      }
      const found = await page.evaluate(() =>
        [
          ...document.querySelectorAll<HTMLElement>(
            ".home-menu a, .legal-links a, .index-menu a, .index-menu button, .lk > a, .lk > button, .items a, .project-group h3 a, .profile a"
          ),
        ]
          .filter((el) => el.checkVisibility({ visibilityProperty: true }))
          .flatMap((el) => {
            el.scrollIntoView({ block: "center", behavior: "instant" });
            const box = el.getBoundingClientRect();
            const x = box.left + box.width / 2;
            const y = box.top + box.height / 2;
            const hits = [-21, 21].flatMap((dx) =>
              [-21, 21].map((dy) => document.elementFromPoint(x + dx, y + dy))
            );
            return hits.every((hit) => hit === el || el.contains(hit))
              ? []
              : [`${el.textContent!.trim()} ${Math.round(box.width)}x${Math.round(box.height)}`];
          })
      );
      missed.push(...found.map((item) => `${width} ${path}: ${item}`));
    }
    await context.close();
  }
  expect(missed).toEqual([]);
});
