// Who owns what the site shows, for the footer and the structured data.
import { business } from "../configs/business";
import { text } from "./labels";

export const rightsNotice = (lang: string) => text(lang)("footer.rights", new Date().getFullYear());

export const ownership = (lang: string, site: URL | undefined) => {
  const owner = { "@type": "Person", name: business.legalName, url: new URL("/", site).href };
  return { author: owner, copyrightHolder: owner, copyrightNotice: rightsNotice(lang) };
};
