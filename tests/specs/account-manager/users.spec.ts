import { test, expect } from '@playwright/test';
import { UsersPage } from '../../pages/users.page';
import { captureDefect } from '../../utils/defect-capture';

const TZ = 'Pacific/Pago_Pago (UTC-11:00)';
const ROLE = 'Org Admin';

test.describe('Users CRUD @superadmin', () => {
  let up: UsersPage;

  test.beforeEach(async ({ page }) => {
    up = new UsersPage(page);
    await up.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  test('TC-USR-008: Verify Delete User confirmation and cascade cleanup', async () => {
    test.setTimeout(60000);
    
    const delUserId = `deluser-${Date.now()}`;
    
    await up.createUser(delUserId, 'Del Alias', `${delUserId}@test.com`, '1234567890', ROLE, TZ);
    await up.deleteUser(delUserId);
    
    await up.userSearch.fill(delUserId);
    await up.page.waitForTimeout(300);
    await expect(up.page.getByRole('button', { name: `Actions for ${delUserId}`, exact: true })).not.toBeVisible({ timeout: 5000 });
    await up.userSearch.clear();
    
    await up.assertRemovedFromRoleMapping(delUserId);
  });

  test.afterAll(async ({ browser }) => {
    const page = await browser.newPage({ storageState: 'playwright/.auth/superadmin.json' });
    page.setDefaultTimeout(5000);
    try {
      const cleanup = new UsersPage(page);
      await cleanup.goto();
      for (const prefix of ['autouser', 'deluser']) {
        await cleanup.userSearch.fill(prefix);
        await page.waitForTimeout(300);
        const rows = page.getByRole('button', { name: new RegExp(`Actions for ${prefix}`) });
        let guard = 0;
        while (await rows.count() > 0 && guard++ < 40) {
          const label = await rows.first().getAttribute('aria-label');
          if (!label) break;
          try { await cleanup.deleteUser(label.replace('Actions for ', '')); }
          catch { break; }
        }
        await cleanup.userSearch.clear();
      }
    } catch { /* best effort */ }
    finally { await page.close(); }
  });
});