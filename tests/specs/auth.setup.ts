import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import * as fs from 'fs';
import * as path from 'path';

const authFile = path.join(__dirname, '../../.auth/user.json');
const orgAuthFile = path.join(__dirname, '../../.auth/org-user.json');

setup('login as Super Admin', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.login(
    process.env.TEST_USER_ID || 'dwarfsusr',
    process.env.TEST_USER_PASS || 'pass@12323',
    process.env.TEST_DOMAIN || 'dwarf.local'
  );
  await loginPage.expectLoggedIn('dwarfsusr', 'Super Admin');
  fs.mkdirSync(path.dirname(authFile), { recursive: true });
  await page.context().storageState({ path: authFile });
});

setup('login as Org Admin', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.login(
    process.env.ORG_ADMIN_USER_ID || 'yoo',
    process.env.ORG_ADMIN_PASS || 'pass@12323',
    process.env.TEST_DOMAIN || 'dwarf.local'
  );
  await loginPage.expectLoggedIn('yoo', 'Org Admin');
  fs.mkdirSync(path.dirname(orgAuthFile), { recursive: true });
  await page.context().storageState({ path: orgAuthFile });
});