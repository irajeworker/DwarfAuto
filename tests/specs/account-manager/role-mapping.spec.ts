import { test, expect } from '@playwright/test';
import { RoleMappingPage } from '../../pages/role-mapping.page';
import { captureDefect } from '../../utils/defect-capture';

test.describe('Role Mapping @superadmin', () => {
  let rm: RoleMappingPage;

  test.beforeEach(async ({ page }) => {
    rm = new RoleMappingPage(page);
    await rm.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  test('TC-RM-001: Verify Assign Organizations modal lists all available orgs', async ({ page }) => {
    await rm.rmSearch.fill('yoo');
    await page.waitForTimeout(500);

    await page.getByRole('button', { name: 'Modify organizations for yoo' }).click();
    await expect(page.locator('form').getByText('Center-Square').first()).toBeVisible();
    await expect(page.locator('form').getByText('Japan').first()).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();

    await rm.rmSearch.clear();
  });

  test('TC-RM-002: Verify saving organization mapping updates the table tag', async () => {
    // assignOrgToUser already asserts the chip appears in the Role Mapping table
    await rm.assignOrgToUser('yoo', 'Center-Square');
  });

  test('TC-RM-006: Verify Save mappings with 0 selections clears all', async () => {
    // removeOrgFromUser already asserts the chip is gone from the Role Mapping table
    await rm.removeOrgFromUser('yoo', 'Center-Square');
  });
});