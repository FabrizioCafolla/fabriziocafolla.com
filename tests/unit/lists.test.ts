import { describe, expect, it } from "vitest";
import { distribute, listEntries, projectFacts } from "../../src/utils/content";

const entry = (id: string, date: string, column: "tech" | "art" = "tech", draft = false) => ({
  id,
  data: {
    title: id,
    column,
    kind: "article" as const,
    topics: [],
    publishDate: new Date(date),
    draft,
  },
});

describe("column lists", () => {
  const entries = [
    entry("en/old", "2024-01-01"),
    entry("en/new", "2025-01-01"),
    entry("it/new", "2025-01-01"),
    entry("en/hidden", "2026-01-01", "tech", true),
    entry("en/poem", "2025-01-01", "art"),
  ];

  it("lists newest first, without drafts or the other column", () => {
    expect(listEntries(entries, "tech", "en").map((item) => item.slug)).toEqual(["new", "old"]);
  });

  it("falls back to English in the Italian list", () => {
    expect(listEntries(entries, "tech", "it").map((item) => [item.slug, item.lang])).toEqual([
      ["new", "it"],
      ["old", "en"],
    ]);
  });
});

describe("photographs", () => {
  const photos = [
    { id: 1, width: 2, height: 3 },
    { id: 2, width: 3, height: 2 },
    { id: 3, width: 1, height: 1 },
  ];

  it("puts each one in the shortest column, the same way every time", () => {
    const ids = () => distribute(photos, 2).map((column) => column.map((photo) => photo.id));
    expect(ids()).toEqual([[1], [2, 3]]);
    expect(ids()).toEqual(ids());
  });

  it("derives count, years and places of a project", () => {
    expect(
      projectFacts([
        { place: "Tenerife", year: 2025 },
        { place: "Tenerife", year: 2024 },
        { place: "Utrecht", year: 2026 },
      ])
    ).toEqual({ count: 3, years: "2024–2026", places: ["Tenerife", "Utrecht"] });
  });
});
