import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, test } from "@playwright/test";
import type { Stats } from "../../src/components/particles/element";
import { DEV_URL } from "../../playwright.config";

// The playground exists only on the dev server.
test.use({ baseURL: DEV_URL });

const stats = (effect: Locator) =>
  effect.evaluate((el) => (el as HTMLElement & { stats?: Stats }).stats);

test("the controls change the running effect and the block to paste", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/playground/portrait");
  const tuned = page.locator(".tuned");
  await expect(tuned).toHaveAttribute("data-ready", "");
  const block = page.getByRole("textbox", { name: "preset block" });
  await expect(block).toHaveValue(/portrait: \{[^}]*radius: 50,/);
  const fine = (await stats(tuned))!.count;

  await page.locator('input[name="density"]').fill("5");
  await expect.poll(async () => (await stats(tuned))!.count).toBeLessThan(fine / 2);
  await expect(block).toHaveValue(/density: 5,/);

  await page.getByRole("button", { name: "flat" }).click();
  await expect(tuned).toHaveAttribute("data-depth", "0");
  await expect(block).toHaveValue(/flat: \{\n {4}depth: 0,/);
  await page.getByRole("button", { name: "reset" }).click();
  await expect(tuned).toHaveAttribute("data-radius", "50");
  await page.getByLabel("dark background").check();
  await expect(page.locator("#stage")).toHaveClass("dark");

  const { violations } = await new AxeBuilder({ page }).exclude("astro-dev-toolbar").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  expect(errors).toEqual([]);
});

test("a second image starts only when scrolled to, and the first then stops", async ({ page }) => {
  await page.goto("/playground/portrait");
  await page.setViewportSize({ width: 390, height: 700 });
  const tuned = page.locator(".tuned");
  const second = page.locator(".second");
  await expect(tuned).toHaveAttribute("data-ready", "");
  await expect(second).not.toHaveAttribute("data-ready", "");
  await second.scrollIntoViewIfNeeded();
  await expect(second).toHaveAttribute("data-ready", "");
  await expect.poll(async () => (await stats(second))!.running).toBe(true);
  await expect.poll(async () => (await stats(tuned))!.running).toBe(false);
});
