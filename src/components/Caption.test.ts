import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, it, vi } from "vitest";
import Caption from "./Caption.astro";

// The test container has no i18n routing: the page language is set here.
const page = vi.hoisted(() => ({ lang: "en" }));
vi.mock("../utils/urls", async (original) => ({ ...(await original()), langOf: () => page.lang }));

it.each([
  ["en", "Untitled"],
  ["it", "Senza titolo"],
])("a photograph without a title, in %s", async (lang, expected) => {
  page.lang = lang;
  const container = await AstroContainer.create();
  const html = await container.renderToString(Caption, { props: { place: "Utrecht", year: 2024 } });
  expect(html).toContain(expected);
  expect(html).toContain("Utrecht, 2024");
});
