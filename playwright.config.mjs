import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45000,
  expect: { timeout: 8000 },
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:8000",
    channel: "chrome",
    trace: "off"
  },
  webServer: [
    {
      command: "JOIN_TEST_MODE=1 JOIN_STORE=pglite MAIL_DRIVER=memory JOIN_API_PORT=3001 node scripts/join-dev-server.mjs",
      url: "http://127.0.0.1:3001/api/health",
      reuseExistingServer: false,
      timeout: 30000
    },
    {
      command: "python3 -m http.server 8000",
      url: "http://127.0.0.1:8000",
      reuseExistingServer: true,
      timeout: 15000
    }
  ],
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }
  ]
});
