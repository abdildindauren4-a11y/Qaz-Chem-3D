import { defineConfig } from "@playwright/test";

// Smoke: жиналған сайтты (vite preview) телефон мен үлкен экранда ашып тексереді.
// Алдымен `npm run build`, сосын `npm run test:e2e`.
const PORT = 4173;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    browserName: "chromium",
  },
  projects: [
    { name: "phone-390x844", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: "desktop-1920x1080", use: { viewport: { width: 1920, height: 1080 } } },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
