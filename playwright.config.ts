import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  // Parallel at test level so --shard balances by test, not by file.
  fullyParallel: true,
  forbidOnly: isCI,
  // Retries only in CI: locally a flaky test must fail loudly.
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: {
    timeout: 7_000,
    // Small tolerance for anti-aliasing; baselines are generated on Linux (see README).
    toHaveScreenshot: { maxDiffPixelRatio: 0.01 },
  },
  reporter: isCI
    ? [['blob'], ['github']]
    : [['html', { open: 'never' }], ['list']],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    // Only allowed non-semantic fallback; saucedemo exposes data-test attributes.
    testIdAttribute: 'data-test',
  },
  projects: [
    {
      name: 'e2e',
      testDir: './tests/e2e',
      use: { ...devices['Desktop Chrome'], baseURL: 'https://www.saucedemo.com' },
    },
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: 'https://restful-booker.herokuapp.com',
        extraHTTPHeaders: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      },
    },
  ],
});
