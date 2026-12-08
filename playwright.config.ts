import { defineConfig } from "@playwright/test";

// E2E_PREVIEW=1 serves the build (dist/) with `astro preview` on E2E_PORT, a fresh server for the
// run; otherwise the tests use the dev server on 4321, and reuse it when it is already up.
const preview = Boolean(process.env.E2E_PREVIEW);
const port = Number(process.env.E2E_PORT ?? 4321);
const baseURL = `http://${preview ? "127.0.0.1" : "localhost"}:${port}`;
// What exists on the dev server only is tested there: a second server beside the preview.
export const DEV_URL = preview ? `http://127.0.0.1:${port + 1}` : baseURL;

const server = {
  command: preview
    ? `yarn astro preview --port ${port} --host 127.0.0.1 --ignore-lock`
    : "yarn dev",
  url: baseURL,
  reuseExistingServer: !preview,
  timeout: 30000,
};
const dev = {
  command: `yarn astro dev --port ${port + 1} --host 127.0.0.1 --ignore-lock`,
  url: DEV_URL,
  reuseExistingServer: false,
  timeout: 60000,
};

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL },
  webServer: preview ? [server, dev] : server,
});
