import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  retries: 1,
  workers: 1,
  reporter: 'html',
  outputDir: './test-results',

  use: {
    baseURL: process.env.BASE_URL || 'http://192.168.1.14',
    headless: false,
    screenshot: 'on',
    video: 'on',
    trace: 'on-first-retry',
    actionTimeout: 10000,
    navigationTimeout: 15000,
  },

  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: 'superadmin',
      dependencies: ['setup'],
      grep: /@superadmin/,          // 🛡️ run only superadmin-tagged tests
      use: {
        ...devices['Desktop Chrome'],
        storageState: '.auth/user.json',
      },
    },
    {
      name: 'orgadmin',
      dependencies: ['setup'],
      grep: /@orgadmin/,            // 🛡️ run only orgadmin-tagged tests (Phase 5)
      use: {
        ...devices['Desktop Chrome'],
        storageState: '.auth/org-user.json',
      },
    },
  ],
});