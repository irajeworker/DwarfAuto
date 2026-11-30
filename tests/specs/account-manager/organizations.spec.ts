import { test, expect } from '@playwright/test';
import { AccountManagerPage } from '../../pages/account-manager.page';
import { captureDefect } from '../../utils/defect-capture';

const TZ = 'Pacific/Pago_Pago (UTC-11:00)';

test.describe('Organization CRUD @superadmin', () => {
  let am: AccountManagerPage;
  const testOrgName   = `AutoTestOrg-${Date.now()}`;
  const deleteOrgName = `ToDelete-${Date.now()}`;

  test.beforeEach(async ({ page }) => {
    am = new AccountManagerPage(page);
    await am.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  test('TC-ORG-001: Verify Create Organization modal opens', async ({ page }) => {
    await am.orgCreateBtn.click();
    await expect(page.getByRole('heading', { name: /create organization/i })).toBeVisible();
  });

  test('TC-ORG-006: Verify Create Organization success', async () => {
    await am.createOrganization(testOrgName, TZ, 'Automation Test Org');
    
    // Search again to ensure the row is visible in the unfiltered table
    await am.searchOrganizations(testOrgName);
    await expect(am.page.getByRole('button', { name: `Actions for ${testOrgName}`, exact: true })).toBeVisible();
    await am.orgSearch.clear(); // Clean up for next test
  });

  test('TC-ORG-027: Verify Search Organizations with partial match', async () => {
    await am.searchOrganizations('Center');
    await expect(am.page.getByRole('button', { name: 'Actions for Center-Square', exact: true })).toBeVisible();
    await expect(am.page.getByRole('button', { name: 'Actions for Japan', exact: true })).not.toBeVisible();
    await am.orgSearch.clear();
  });

  test('TC-ORG-022: Verify Delete Organization with 0 devices succeeds', async () => {
    await am.createOrganization(deleteOrgName, TZ, 'To be deleted');
    await am.deleteOrganization(deleteOrgName);
    // If backend is broken, this will throw AppDefectError and fail cleanly with the Ref code
  });

  test.afterAll(async ({ browser }) => {
    const page = await browser.newPage({ storageState: 'playwright/.auth/superadmin.json' });
    page.setDefaultTimeout(5000);
    try {
      const cleanup = new AccountManagerPage(page);
      await cleanup.goto();
      for (const prefix of ['AutoTestOrg', 'ToDelete']) {
        await cleanup.searchOrganizations(prefix);
        await page.waitForTimeout(300);
        const rows = page.getByRole('button', { name: new RegExp(`Actions for ${prefix}`) });
        let guard = 0;
        while (await rows.count() > 0 && guard++ < 5) {
          const label = await rows.first().getAttribute('aria-label');
          if (!label) break;
          try { await cleanup.deleteOrganization(label.replace('Actions for ', '')); }
          catch { break; } // Org backend broken → stop, don't hang
        }
        await cleanup.orgSearch.clear();
      }
    } catch { /* best effort */ }
    finally { await page.close(); }
  });
});