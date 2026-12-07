import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, it } from "vitest";
import {{name}} from "./{{name}}.astro";

it("{{name}} renders its content with the given class and attributes", async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString({{name}}, {
    props: { class: "extra", id: "given" },
    slots: { default: "content" },
  });
  expect(html).toContain("{{kebab}} extra");
  expect(html).toContain('id="given"');
  expect(html).toContain("content");
});
