import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "https://fabriziocafolla.com";
const all = (text: string, pattern: RegExp) => [...text.matchAll(pattern)];
const pathOf = (url: string) => url.replace(SITE, "") || "/";
// A site URL ending in "/" (the home aside) in a link, a meta tag, a redirect or the sitemap.
const SLASHED = new RegExp(
  `(?:href="|content="(?:0;url=)?|<loc>)((?:${SITE})?/(?!/)[^"<?#]*/)(?=["<?#])`,
  "g"
);

/**
 * Checks every page of a build: language, one h1, translations, sitemap, social image and one
 * address per page.
 * Returns the pages, the redirects and what is wrong with the pages.
 */
export function checkBuild(dist: string) {
  const built = readdirSync(dist, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".html"))
    .map((file): [string, string] => [
      `/${file.replace(/(^|\/)index\.html$|\.html$/, "")}`,
      readFileSync(join(dist, file), "utf8"),
    ]);
  // Redirect pages are not pages of the site: kept apart, with where they lead.
  const redirects = new Map<string, string>();
  const pages = new Map<string, string>();
  for (const [path, html] of built) {
    const target = html.match(/<meta http-equiv="refresh" content="0;url=([^"]+)"/)?.[1];
    if (target) redirects.set(path, pathOf(target));
    else pages.set(path, html);
  }
  const alternates = (html: string, pattern: RegExp) =>
    all(html, pattern)
      .filter(([, lang]) => lang !== "x-default")
      .map(([, lang, url]) => `${lang} ${pathOf(url)}`)
      .sort();
  const hreflang = new Map(
    [...pages].map(([path, html]) => [
      path,
      alternates(html, /<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g),
    ])
  );
  const problems: string[] = [];
  const check = (ok: boolean, path: string, message: string) => {
    if (!ok) problems.push(`${path}: ${message}`);
  };

  for (const [path, html] of pages) {
    const italian = path === "/it" || path.startsWith("/it/");
    const lang = italian ? "it-IT" : "en-GB";
    check(html.includes(`<html lang="${lang}"`), path, `html lang is not ${lang}`);
    check(all(html, /<h1[\s>]/g).length === 1, path, "not exactly one h1");

    const images = all(
      html,
      /<meta (?:property="og:image"|name="twitter:image") content="([^"]+)"/g
    );
    check(html.includes('property="og:image"'), path, "no og:image");
    for (const [, url] of images) {
      check(url.startsWith(`${SITE}/`), path, `image outside the site: ${url}`);
      check(!url.includes("/assets/img/logo/"), path, `logo as social image: ${url}`);
      check(existsSync(join(dist, pathOf(url))), path, `missing image: ${url}`);
    }

    if (path === "/404") continue;
    const other = italian ? path.slice(3) || "/" : `/it${path === "/" ? "" : path}`;
    const links = hreflang.get(path)!;
    const switcher = html.includes('class="language-switcher');
    if (pages.has(other)) {
      check(links.includes(`${lang} ${path}`), path, "hreflang does not name the page");
      check(links.length === 2 && links.some((l) => l.endsWith(` ${other}`)), path, "hreflang");
      check(String(hreflang.get(other)) === String(links), path, "hreflang is not reciprocal");
      check(switcher, path, "no language switcher");
    } else {
      check(links.length === 0, path, "hreflang to a page that does not exist");
      check(!switcher, path, "language switcher without a translation");
    }
  }

  const sitemap = readFileSync(join(dist, "sitemap-0.xml"), "utf8");
  const listed = all(sitemap, /<url>(.*?)<\/url>/g).map(([, url]) => {
    const path = pathOf(url.match(/<loc>([^<]+)<\/loc>/)![1]);
    const links = alternates(url, /hreflang="([^"]+)" href="([^"]+)"/g);
    check(String(links) === String(hreflang.get(path)), path, "sitemap alternates differ");
    return path;
  });
  const expected = [...pages.keys()].filter((path) => path !== "/404").sort();
  check(String(listed.sort()) === String(expected), "sitemap", `lists ${listed.join(" ")}`);

  for (const [path, text] of [...built, ["sitemap", sitemap]]) {
    for (const [, url] of all(text, SLASHED)) check(false, path, `trailing slash: ${url}`);
  }

  return { pages, redirects, problems };
}
