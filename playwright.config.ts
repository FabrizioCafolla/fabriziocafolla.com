import { defineConfig } from "@playwright/test";

// E2E_PREVIEW=1 serves the build (dist/) with `astro preview` on E2E_PORT, a fresh server for the
// run; otherwise the tests use the dev server on 4321, and reuse it when it is already up.
const preview = Boolean(process.env.E2E_PREVIEW);
const port = Number(process.env.E2E_PORT ?? 4321);
const baseURL = `http://${preview ? "127.0.0.1" : "localhost"}:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL },
  webServer: {
    command: preview
      ? `yarn astro preview --port ${port} --host 127.0.0.1 --ignore-lock`
      : "yarn dev",
    url: baseURL,
    reuseExistingServer: !preview,
    timeout: 30000,
  },
});
