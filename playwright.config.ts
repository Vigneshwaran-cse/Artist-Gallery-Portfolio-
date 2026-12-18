import { defineConfig } from '@playwright/test';

const sfPort = process.env.E2E_ISOLATED ? 5183 : 5173;
const admPort = process.env.E2E_ISOLATED ? 5184 : 5174;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    channel: 'chrome',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `npm --workspace=@atelier/storefront run dev -- --port ${sfPort}`,
      port: sfPort,
      reuseExistingServer: false,
      env: {
        VITE_SUPABASE_URL: 'https://e2e-studio.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'e2e-public-anon-key-for-playwright-interception',
      },
    },
    {
      command: `npm --workspace=@atelier/artist-admin run dev -- --port ${admPort}`,
      port: admPort,
      reuseExistingServer: false,
      env: {
        VITE_SUPABASE_URL: 'https://e2e-studio.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'e2e-public-anon-key-for-playwright-interception',
        VITE_STOREFRONT_URL: `http://localhost:${sfPort}`,
      },
    },
  ],
});
