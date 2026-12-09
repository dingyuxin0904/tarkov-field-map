import { defineConfig } from "@playwright/test";

const port = 4193;
const baseURL = "http://127.0.0.1:" + port;

export default defineConfig({
  testDir: "./tests",
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  webServer: {
    command: "node server.mjs",
    url: baseURL,
    env: { PORT: String(port) },
    reuseExistingServer: false,
  },
});
