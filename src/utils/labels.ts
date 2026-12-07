import labels from "../configs/labels.json";

export type Lang = keyof typeof labels;
export type LabelKey = keyof (typeof labels)["en"];

/** The site's own interface strings, per language. Walle's strings stay in app.json. */
export const text =
  (lang: string | undefined) =>
  (key: LabelKey, n?: number | string): string => {
    const value = labels[lang === "it" ? "it" : "en"][key];
    return n === undefined ? value : value.replace("{n}", String(n));
  };
