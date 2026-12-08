import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, it } from "vitest";
import BodyQuote from "./BodyQuote.astro";

it.each([
  ["<p>Words.</p>", true],
  ["<p>“Words.”</p>", false],
  ["<p><em>«Words.»</em></p>", false],
])("%s gets a mark: %s", async (slot, marked) => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(BodyQuote, { slots: { default: slot } });
  expect(html.includes('class="marked"')).toBe(marked);
});
