import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.journey.ts",
  use: { channel: process.env.CI ? "chromium" : "chrome" },
});
