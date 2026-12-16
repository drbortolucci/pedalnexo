import { defineConfig } from "@playwright/test";

const executablePath = process.env.CHROMIUM_PATH;
export default defineConfig({
  testDir: "./e2e", workers: 3, timeout: 45000, reporter: "line",
  use: { baseURL: "http://127.0.0.1:3100", locale: "pt-BR", trace: "retain-on-failure" },
  webServer: { command: "npm run start -- --hostname 127.0.0.1 --port 3100", url: "http://127.0.0.1:3100", reuseExistingServer: !process.env.CI, timeout: 90000 },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1440, height: 900 }, launchOptions: { executablePath } } },
    { name: "android", use: { browserName: "chromium", viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, launchOptions: { executablePath } } },
    { name: "tablet", use: { browserName: "firefox", viewport: { width: 820, height: 1180 } } },
    { name: "iphone", use: { browserName: "webkit", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
});
