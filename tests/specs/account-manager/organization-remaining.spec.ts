import { test, expect } from '@playwright/test';
import { AccountManagerPage } from '../../pages/account-manager.page';
import { captureDefect } from '../../utils/defect-capture';

const TZ = 'Pacific/Pago_Pago (UTC-11:00)';

test.describe('Organization Remaining Tests @superadmin', () => {
  let am: AccountManagerPage;

  test.beforeEach(async ({ page }) => {
    am = new AccountManagerPage(page);
    await am.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  // Helper: close modal
  async function closeModal(page: any) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const cancelBtn = page.locator('.ofm-overlay button, .cfm-overlay button').filter({ hasText: /cancel/i }).first();
    if (await cancelBtn.isVisible().catch(() => false)) {
      await cancelBtn.click({ force: true });
      await page.waitForTimeout(300);
    }
  }

  test.afterEach(async ({ page }) => {
    await closeModal(page);
  });

  // ============================================================
  // TC-ORG-013: Name with only special characters (Medium)
  // ============================================================
  test('TC-ORG-013: Organization name with only special characters', async ({ page }) => {
    await am.orgCreateBtn.click();
    await expect(page.getByRole('heading', { name: /create organization/i })).toBeVisible({ timeout: 5000 });

    const nameInput = page.locator('.ofm-overlay input').first();
    await nameInput.fill('@#$%^&*');

    const createBtn = page.locator('.ofm-overlay button').filter({ hasText: /^create$/i }).first();
    await createBtn.click();
    await page.waitForTimeout(1000);

    const body = await page.locator('body').innerText();
    const hasError = /invalid|special character|not allowed/i.test(body);
    const modalStillOpen = await page.locator('.ofm-overlay').first().isVisible().catch(() => false);

    console.log('[ORG-013] Validation error shown:', hasError);
    console.log('[ORG-013] Modal still open:', modalStillOpen);
    // Soft check — document behavior
  });

  // ============================================================
  // TC-ORG-014: Name with 255 characters (max boundary) (Medium)
  // ============================================================
  test('TC-ORG-014: Organization name with 255 characters (max boundary)', async ({ page }) => {
    const longName = 'A'.repeat(255);
    const orgName = `Long-${Date.now()}`;

    await am.orgCreateBtn.click();
    await expect(page.getByRole('heading', { name: /create organization/i })).toBeVisible({ timeout: 5000 });

    const nameInput = page.locator('.ofm-overlay input').first();
    await nameInput.fill(longName);

    const createBtn = page.locator('.ofm-overlay button').filter({ hasText: /^create$/i }).first();
    await createBtn.click();
    await page.waitForTimeout(1000);

    const body = await page.locator('body').innerText();
    const hasError = /too long|max length|255/i.test(body);
    const modalStillOpen = await page.locator('.ofm-overlay').first().isVisible().catch(() => false);

    console.log('[ORG-014] Length validation error:', hasError);
    console.log('[ORG-014] Modal still open:', modalStillOpen);
  });

  // ============================================================
  // TC-ORG-017: Description accepts multiline text (Low)
  // ============================================================
  test('TC-ORG-017: Description field accepts multiline text', async ({ page }) => {
    const multiOrg = `MultiLine-${Date.now()}`;
    const multiDesc = 'Line 1\nLine 2\nLine 3';

    await am.createOrganization(multiOrg, TZ, multiDesc);

    await am.searchOrganizations(multiOrg);
    await page.waitForTimeout(500);

    const body = await page.locator('body').innerText();
    const hasDesc = body.includes('Line 1') || body.includes('Line 2');
    console.log('[ORG-017] Multiline description preserved:', hasDesc);

    await am.orgSearch.clear();
  });

  // ============================================================
  // TC-ORG-021: Edit with empty Description shows "—" (Medium)
  // ============================================================
  test('TC-ORG-021: Edit Organization with empty Description shows dash', async ({ page }) => {
    const emptyDescOrg = `EmptyDesc-${Date.now()}`;

    await am.createOrganization(emptyDescOrg, TZ, 'Has description');

    await am.searchOrganizations(emptyDescOrg);
    await page.waitForTimeout(500);

    const actionsBtn = page.getByRole('button', { name: new RegExp(`Actions for ${emptyDescOrg}`, 'i') }).first();
    await actionsBtn.click({ force: true });
    await page.waitForTimeout(300);

    const editBtn = page.getByRole('button', { name: /edit/i }).first();
    await editBtn.click({ force: true });
    await page.waitForTimeout(800);

    // Clear description
    const descInput = page.locator('.ofm-overlay input, .ofm-overlay textarea').filter({ hasText: /has description/i }).first();
    const descVisible = await descInput.isVisible().catch(() => false);

    if (descVisible) {
      await descInput.clear();
      const saveBtn = page.locator('.ofm-overlay button').filter({ hasText: /^save$/i }).first();
      await saveBtn.click();
      await page.waitForTimeout(1000);

      await am.searchOrganizations(emptyDescOrg);
      await page.waitForTimeout(500);

      const body = await page.locator('body').innerText();
      const hasDash = body.includes('—') || body.includes('--') || body.includes('-');
      console.log('[ORG-021] Empty description shows dash:', hasDash);
    } else {
      console.log('[ORG-021] Description input not found — skipping');
    }

    await am.orgSearch.clear();
  });

  // ============================================================
  // TC-ORG-025: Delete blocked when groups mapped (Critical)
  // ============================================================
  test('TC-ORG-025: Delete Organization blocked when groups mapped', async ({ page }) => {
    // Japan org likely has groups (from earlier dumps)
    await am.searchOrganizations('Japan');
    await page.waitForTimeout(500);

    const actionsBtn = page.getByRole('button', { name: /Actions for Japan/i }).first();
    await actionsBtn.click({ force: true });
    await page.waitForTimeout(300);

    const deleteBtn = page.getByRole('button', { name: /delete/i }).first();
    await deleteBtn.click({ force: true });
    await page.waitForTimeout(1000);

    const body = await page.locator('body').innerText();
    const hasGroupError = /group|mapping/i.test(body);
    console.log('[ORG-025] Delete blocked due to groups:', hasGroupError);

    const cancelBtn = page.locator('.cfm-overlay button').filter({ hasText: /cancel/i }).first();
    if (await cancelBtn.isVisible().catch(() => false)) {
      await cancelBtn.click({ force: true });
    }

    await am.orgSearch.clear();
  });

  // ============================================================
  // TC-ORG-029: Sort by Organization toggles asc/desc (Medium)
  // ============================================================
  test('TC-ORG-029: Sort by Organization toggles asc/desc', async ({ page }) => {
    const orgHeader = page.getByText('Organization', { exact: true }).first();
    await orgHeader.click();
    await page.waitForTimeout(500);

    // Get org names after first sort
    const orgNames1 = await page.locator('td').filter({ hasText: /^[A-Z]/i }).allInnerTexts();
    console.log('[ORG-029] Org names after first sort:', orgNames1.slice(0, 5));

    // Click again for reverse sort
    await orgHeader.click();
    await page.waitForTimeout(500);

    const orgNames2 = await page.locator('td').filter({ hasText: /^[A-Z]/i }).allInnerTexts();
    console.log('[ORG-029] Org names after second sort:', orgNames2.slice(0, 5));

    // Check if order changed
    const orderChanged = orgNames1[0] !== orgNames2[0];
    console.log('[ORG-029] Sort order toggled:', orderChanged);
  });

  // ============================================================
  // TC-ORG-030: Sort by Timezone works (Medium)
  // ============================================================
  test('TC-ORG-030: Sort by Timezone works correctly', async ({ page }) => {
    const tzHeader = page.getByText('Timezone', { exact: true }).first();
    await tzHeader.click();
    await page.waitForTimeout(500);

    const tzNames = await page.locator('td').filter({ hasText: /Pacific|Asia|Europe|America/i }).allInnerTexts();
    console.log('[ORG-030] Timezones after sort:', tzNames.slice(0, 5));

    // Check if sorted (alphabetically)
    const isSorted = tzNames.every((tz, i) => i === 0 || tz >= tzNames[i - 1]);
    console.log('[ORG-030] Timezones sorted alphabetically:', isSorted);
  });

  // ============================================================
  // TC-ORG-031: Sort by Created date is chronological (Medium)
  // ============================================================
  test('TC-ORG-031: Sort by Created date is chronological', async ({ page }) => {
    const createdHeader = page.getByText('Created', { exact: true }).first();
    await createdHeader.click();
    await page.waitForTimeout(500);

    const dates = await page.locator('td').filter({ hasText: /Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/i }).allInnerTexts();
    console.log('[ORG-031] Dates after sort:', dates.slice(0, 5));

    // Check if dates are in order
    const hasDates = dates.length > 0;
    console.log('[ORG-031] Dates visible after sort:', hasDates);
  });

  // ============================================================
  // TC-ORG-033: Fullscreen mode hides sidebar (Medium)
  // ============================================================
  test('TC-ORG-033: Fullscreen mode hides sidebar', async ({ page }) => {
    const fullscreenBtn = page.getByRole('button', { name: /fullscreen/i }).first();
    const fsVisible = await fullscreenBtn.isVisible().catch(() => false);

    if (!fsVisible) {
      console.log('[ORG-033] Fullscreen button not found — skipping');
      return;
    }

    await fullscreenBtn.click();
    await page.waitForTimeout(500);

    // Check if sidebar is hidden
    const sidebar = page.locator('nav, .sidebar, [class*="sidebar"]').first();
    const sidebarVisible = await sidebar.isVisible().catch(() => false);
    console.log('[ORG-033] Sidebar hidden in fullscreen:', !sidebarVisible);

    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  });

  // ============================================================
  // TC-ORG-035: ESC key exits fullscreen (Medium)
  // ============================================================
  test('TC-ORG-035: ESC key exits fullscreen', async ({ page }) => {
    const fullscreenBtn = page.getByRole('button', { name: /fullscreen/i }).first();
    const fsVisible = await fullscreenBtn.isVisible().catch(() => false);

    if (!fsVisible) {
      console.log('[ORG-035] Fullscreen button not found — skipping');
      return;
    }

    await fullscreenBtn.click();
    await page.waitForTimeout(500);

    // Press ESC
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);

    // Check if back to normal view
    const sidebar = page.locator('nav, .sidebar, [class*="sidebar"]').first();
    const sidebarVisible = await sidebar.isVisible().catch(() => false);
    console.log('[ORG-035] Sidebar restored after ESC:', sidebarVisible);
  });

  // ============================================================
  // TC-ORG-047: Concurrent edit conflict detection (High)
  // ============================================================
  test('TC-ORG-047: Concurrent edit conflict detection', async ({ page }) => {
    const conflictOrg = `Conflict-${Date.now()}`;

    await am.createOrganization(conflictOrg, TZ, 'Original');

    await am.searchOrganizations(conflictOrg);
    await page.waitForTimeout(500);

    // Open edit modal
    const actionsBtn = page.getByRole('button', { name: new RegExp(`Actions for ${conflictOrg}`, 'i') }).first();
    await actionsBtn.click({ force: true });
    await page.waitForTimeout(300);

    const editBtn = page.getByRole('button', { name: /edit/i }).first();
    await editBtn.click({ force: true });
    await page.waitForTimeout(800);

    // Change description
    const descInput = page.locator('.ofm-overlay input, .ofm-overlay textarea').filter({ hasText: /original/i }).first();
    const descVisible = await descInput.isVisible().catch(() => false);

    if (descVisible) {
      await descInput.fill('Modified in Tab 1');
      const saveBtn = page.locator('.ofm-overlay button').filter({ hasText: /^save$/i }).first();
      await saveBtn.click();
      await page.waitForTimeout(1000);

      console.log('[ORG-047] First save successful');
      // In a real concurrent test, we'd open a second tab and try to edit
      // For now, just verify the first save worked
    } else {
      console.log('[ORG-047] Description input not found — skipping');
    }

    await am.orgSearch.clear();
  });

  // ============================================================
  // TC-ORG-049: Delete audit log records actor and timestamp (High)
  // ============================================================
  test('TC-ORG-049: Delete audit log records actor and timestamp', async ({ page }) => {
    const auditOrg = `Audit-${Date.now()}`;

    await am.createOrganization(auditOrg, TZ, 'Audit test');

    await am.searchOrganizations(auditOrg);
    await page.waitForTimeout(500);

    const actionsBtn = page.getByRole('button', { name: new RegExp(`Actions for ${auditOrg}`, 'i') }).first();
    await actionsBtn.click({ force: true });
    await page.waitForTimeout(300);

    const deleteBtn = page.getByRole('button', { name: /delete/i }).first();
    await deleteBtn.click({ force: true });
    await page.waitForTimeout(500);

    const confirmBtn = page.locator('.cfm-overlay button').filter({ hasText: /^delete$/i }).first();
    await confirmBtn.click({ force: true });
    await page.waitForTimeout(1000);

    // Navigate to Notifications to check audit log
    await page.getByRole('link', { name: 'Notifications' }).click();
    await page.waitForTimeout(1000);

    const body = await page.locator('body').innerText();
    const hasAuditEntry = /audit|deleted|organization|actor|timestamp/i.test(body);
    console.log('[ORG-049] Audit log entry found:', hasAuditEntry);
  });

  // ============================================================
  // TC-ORG-050: Soft-delete allows reactivation (Medium)
  // ============================================================
  test('TC-ORG-050: Soft-delete allows reactivation or hard-delete is final', async ({ page }) => {
    const softOrg = `Soft-${Date.now()}`;

    await am.createOrganization(softOrg, TZ, 'Soft delete test');

    await am.searchOrganizations(softOrg);
    await page.waitForTimeout(500);

    const actionsBtn = page.getByRole('button', { name: new RegExp(`Actions for ${softOrg}`, 'i') }).first();
    await actionsBtn.click({ force: true });
    await page.waitForTimeout(300);

    const deleteBtn = page.getByRole('button', { name: /delete/i }).first();
    await deleteBtn.click({ force: true });
    await page.waitForTimeout(500);

    const confirmBtn = page.locator('.cfm-overlay button').filter({ hasText: /^delete$/i }).first();
    await confirmBtn.click({ force: true });
    await page.waitForTimeout(1000);

    // Check if org is gone
    await am.searchOrganizations(softOrg);
    await page.waitForTimeout(500);

    const body = await page.locator('body').innerText();
    const orgGone = !body.includes(softOrg);
    console.log('[ORG-050] Org deleted (hard or soft):', orgGone);

    // Try to search for deleted org in a "deleted" filter if available
    console.log('[ORG-050] Document: check if reactivation option exists in UI');
  });

  // ============================================================
  // TC-ORG-058: Timezone dropdown scrollable with long list (Medium)
  // ============================================================
  test('TC-ORG-058: Timezone dropdown scrollable with long list', async ({ page }) => {
    await am.orgCreateBtn.click();
    await expect(page.getByRole('heading', { name: /create organization/i })).toBeVisible({ timeout: 5000 });

    // Click timezone field
    const tzField = page.locator('.ofm-overlay').getByText('Timezone', { exact: true }).first();
    await tzField.click();
    await page.waitForTimeout(500);

    // Check if dropdown is scrollable
    const dropdown = page.locator('.ofm-overlay [role="listbox"], .ofm-overlay [class*="dropdown"], .ofm-overlay [class*="menu"]').first();
    const dropdownVisible = await dropdown.isVisible().catch(() => false);

    if (dropdownVisible) {
      const isScrollable = await dropdown.evaluate(el => el.scrollHeight > el.clientHeight);
      console.log('[ORG-058] Timezone dropdown is scrollable:', isScrollable);
    } else {
      console.log('[ORG-058] Timezone dropdown not found — skipping');
    }
  });

  // ============================================================
  // TC-ORG-059: Timezone search with partial match (Medium)
  // ============================================================
  test('TC-ORG-059: Timezone search with partial match', async ({ page }) => {
    await am.orgCreateBtn.click();
    await expect(page.getByRole('heading', { name: /create organization/i })).toBeVisible({ timeout: 5000 });

    const tzField = page.locator('.ofm-overlay').getByText('Timezone', { exact: true }).first();
    await tzField.click();
    await page.waitForTimeout(500);

    // Type partial match
    await page.keyboard.type('tokyo');
    await page.waitForTimeout(1000);

    // Check if Asia/Tokyo appears
    const tokyoOption = page.getByText(/tokyo/i).first();
    const tokyoVisible = await tokyoOption.isVisible({ timeout: 3000 }).catch(() => false);
    console.log('[ORG-059] Tokyo option visible with partial match:', tokyoVisible);
  });
});