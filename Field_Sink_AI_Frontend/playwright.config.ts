import { defineConfig, devices } from '@playwright/test';

// Default: the app runs in mock mode, no backend needed.
// SMOKE_API_URL=http://localhost:8000    real backend, browser calls it directly (needs CORS on the backend).
// SMOKE_PROXY_TARGET=http://localhost:8000    real backend through the Vite dev proxy (one origin, no CORS).
const direct = process.env.SMOKE_API_URL;
const proxy = process.env.SMOKE_PROXY_TARGET;
const real = Boolean(direct || proxy);

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5174',
    trace: 'retain-on-failure',
    // A 360 px phone, as the app is designed for.
    ...devices['Pixel 5'],
    viewport: { width: 360, height: 740 },
    // Optional: use a preinstalled Chromium instead of `npx playwright install` (e.g. PW_CHROMIUM_PATH=/opt/pw-browsers/chromium).
    ...(process.env.PW_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } } : {}),
  },
  projects: [{ name: 'chromium' }],
  webServer: {
    command: real ? 'npm run dev -- --port 5174 --strictPort' : 'npm run dev:mock -- --port 5174 --strictPort',
    env: direct
      ? { VITE_API_URL: direct, VITE_MOCK_MODE: 'false' }
      : proxy
        ? { VITE_DEV_PROXY_TARGET: proxy, VITE_API_URL: '', VITE_MOCK_MODE: 'false' }
        : {},
    url: 'http://localhost:5174',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
