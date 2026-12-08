import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, it } from "vitest";
import ParticleEffect from "./ParticleEffect.astro";

it("keeps the image it wraps and passes the values of the effect", async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(ParticleEffect, {
    props: { effect: "portrait", radius: 90, size: "520px" },
    slots: { default: '<img src="a.webp" alt="A">' },
  });
  expect(html).toContain('<img src="a.webp" alt="A">');
  expect(html).toMatch(/<canvas[^>]* aria-hidden="true"/);
  expect(html).toContain('data-radius="90"');
  expect(html).toContain('data-z-burst="24"');
  expect(html).toContain("width: min(100%, 520px)");
});
