import type { Lang } from "./labels";

/** Address of a site path in a language: English has no prefix, Italian lives under /it. */
export const href = (path: string, lang: Lang) =>
  lang === "it" ? `/it${path === "/" ? "" : path}` : path;

export const formatDate = (date: Date, lang: Lang) =>
  date.toLocaleDateString(lang === "it" ? "it-IT" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export const langParams = () => [{ params: { lang: undefined } }, { params: { lang: "it" } }];

export const langOf = (param: string | undefined): Lang => (param === "it" ? "it" : "en");

/** The value of a localized text, English when there is no translation. */
export const pick = (value: { en: string; it?: string } | undefined, lang: Lang) =>
  value?.[lang] ?? value?.en;
