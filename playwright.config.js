import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  reporter: "list",
  workers: 1,
  timeout: 90000,
  use: { browserName: "chromium", headless: true, launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader"] } },
  webServer: {
    command: "python -m http.server 4173 --directory site --bind 127.0.0.1",
    url: "http://127.0.0.1:4173/",
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  }
});
