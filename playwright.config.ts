import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 60000,            // 🛡️ bumped from 30s (Dashboard + AC sub-modules need headroom)
  retries: 1,
  workers: 1,
  reporter: 'html',
  outputDir: './test-results',

  use: {
    baseURL: process.env.BASE_URL || 'https://192.168.1.8',  // 🛡️ HTTPS (app now enforces it)
    ignoreHTTPSErrors: true,                                  // 🛡️ self-signed cert on local IIS
    headless: false,
    screenshot: 'on',
    video: 'on',
    trace: 'on-first-retry',
    actionTimeout: 10000,
    navigationTimeout: 30000,  // 🛡️ bumped from 15s (was causing setup flakes)
  },

  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
      use: {
        ignoreHTTPSErrors: true,  // 🛡️ setup pages also need this
        navigationTimeout: 30000,
      },
    },
    {
      name: 'superadmin',
      dependencies: ['setup'],
      grep: /@superadmin/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: '.auth/user.json',
        ignoreHTTPSErrors: true,  // 🛡️ belt & suspenders
        navigationTimeout: 30000,
      },
    },
    {
      name: 'orgadmin',
      dependencies: ['setup'],
      grep: /@orgadmin/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: '.auth/org-user.json',
        ignoreHTTPSErrors: true,  // 🛡️ belt & suspenders
        navigationTimeout: 30000,
      },
    },
  ],
});