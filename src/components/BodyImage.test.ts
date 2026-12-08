import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, it } from "vitest";
import cover from "../assets/photos/teide.jpg";
import BodyImage from "./BodyImage.astro";

it("takes the particle effect only when asked", async () => {
  const container = await AstroContainer.create();
  const render = (props: object) =>
    container.renderToString(BodyImage, { props: { src: cover, alt: "A", ...props } });
  expect(await render({})).not.toContain("particle-effect");
  const html = await render({ effect: "flat", effectOptions: { radius: 90 } });
  expect(html).toMatch(/<particle-effect[^>]* data-radius="90"[^]*<picture[^]*<canvas/);
  expect(html).toContain('data-depth="0"');
});
