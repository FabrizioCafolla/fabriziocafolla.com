import type { Lang } from "./labels";

/** Address of a site path in a language: English has no prefix, Italian lives under /it. */
export const href = (path: string, lang: Lang) =>
  lang === "it" ? `/it${path === "/" ? "" : path}` : path;

/** Short by default; "long" spells the month out, for the date of a legal document. */
export const formatDate = (date: Date, lang: Lang, month: "short" | "long" = "short") =>
  date.toLocaleDateString(lang === "it" ? "it-IT" : month === "long" ? "en-US" : "en-GB", {
    day: "numeric",
    month,
    year: "numeric",
    timeZone: "UTC",
  });

export const langParams = () => [{ params: { lang: undefined } }, { params: { lang: "it" } }];

export const langOf = (param: string | undefined): Lang => (param === "it" ? "it" : "en");

/** The value of a localized text, English when there is no translation. */
export const pick = (value: { en: string; it?: string } | undefined, lang: Lang) =>
  value?.[lang] ?? value?.en;

/** The tech column and the page about it are at "life-and-tech"; the content calls them "tech". */
export const columnPath = (column: "tech" | "art", slug?: string) =>
  ["/column", column === "tech" ? "life-and-tech" : column, slug].filter(Boolean).join("/");

/** The address of a section of the menu. */
export const sectionPath = (section: "art" | "tech" | "contact") =>
  section === "tech" ? "/life-and-tech" : `/${section}`;
