/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

// Unit specs only: tests/e2e holds Playwright specs.
export default getViteConfig({
  test: {
    environment: "node",
    testTimeout: 30_000,
    projects: [
      {
        extends: true,
        test: {
          name: "fast",
          include: ["tests/unit/**/*.test.{ts,mjs}", "src/components/**/*.test.ts"],
        },
      },
    ],
  },
});
