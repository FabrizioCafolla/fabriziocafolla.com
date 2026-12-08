import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, it, vi } from "vitest";
import ColumnList from "./ColumnList.astro";

// The test container has no i18n routing: the page language is set here.
vi.mock("../utils/urls", async (original) => ({ ...(await original()), langOf: () => "it" }));

const data = {
  title: "A title",
  column: "tech",
  kind: "article",
  topics: [],
  publishDate: new Date("2025-01-02"),
};

it("marks the English-only entries of an Italian list and links the English page", async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(ColumnList, {
    props: { items: [{ slug: "a-title", lang: "en", entry: { data } }] },
  });
  expect(html).toContain('href="/column/life-and-tech/a-title"');
  expect(html).toMatch(/class="tag"[^>]*>\s*EN\s*</);
  expect(html).toContain('lang="en"');
});
