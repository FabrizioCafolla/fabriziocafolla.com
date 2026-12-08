import type { OgEntry, OgTemplate, SatoriElement } from "../@walle/og/render";
import type { OgTheme } from "../@walle/og/theme";

const NAME = "Fabrizio Cafolla";

const line = (children: string, style: Record<string, unknown>): SatoriElement => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

// White ground, the title in the foreground colour, the name in italic over one accent rule.
const template: OgTemplate = (entry: OgEntry, theme: OgTheme): SatoriElement => {
  const title = (entry.data.title as { en?: string })?.en ?? entry.title;
  const isSite = title === NAME;
  return {
    type: "div",
    props: {
      style: {
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: isSite ? "center" : "space-between",
        alignItems: isSite ? "center" : "flex-start",
        padding: "80px",
        backgroundColor: theme.background,
        color: theme.foreground,
        fontFamily: "Michelangelus",
      },
      children: [
        ...(isSite ? [] : [line(title, { fontSize: 68, lineHeight: 1.1 })]),
        line(NAME, {
          fontSize: isSite ? 110 : 40,
          fontStyle: "italic",
          letterSpacing: "-0.06em",
          paddingBottom: 20,
          borderBottom: `3px solid ${theme.primary}`,
        }),
      ],
    },
  };
};

export default template;
