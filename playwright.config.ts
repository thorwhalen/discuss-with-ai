import { defineConfig, devices } from '@playwright/test';

// The smoke test runs in Chromium and WebKit against a local static server. Nothing contacts a real AI site.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173' },
  webServer: { command: 'node e2e/server.mjs', url: 'http://127.0.0.1:4173/examples/01-script-tag.html', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
