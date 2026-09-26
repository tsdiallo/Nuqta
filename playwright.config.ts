import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  // Reduced motion ends the entrance animations at once, so checks (axe contrast, positions)
  // see the final state rather than a half-faded one.
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure", reducedMotion: "reduce" },
  webServer: { command: "npm run build && npm start", url: "http://localhost:3000", reuseExistingServer: true, timeout: 120_000 },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
