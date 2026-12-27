import { defineConfig } from '@playwright/test';

// Uses the browser already on your computer: Edge on Windows, Chrome elsewhere. Nothing extra is downloaded.
const channel = process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome');

export default defineConfig({
  testDir: 'tests/browser',
  testMatch: '*.spec.mjs',
  timeout: 90_000,
  workers: 1,
  maxFailures: 4, // no point in waiting for the rest
  reporter: 'list',
  outputDir: `${import.meta.dirname}/test-results`,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel,
    viewport: { width: 1200, height: 700 },
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--mute-audio'] },
  },
  webServer: {
    cwd: import.meta.dirname,
    command: 'node tools/serve.mjs',
    url: 'http://127.0.0.1:4173',
    timeout: 90_000,
    reuseExistingServer: false,
  },
});
