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
      // Builds the site: run by `just check`, not by the pre-commit.
      { extends: true, test: { name: "slow", include: ["tests/slow/**/*.test.ts"] } },
    ],
  },
});
