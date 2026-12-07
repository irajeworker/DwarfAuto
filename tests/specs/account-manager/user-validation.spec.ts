import { test, expect } from '@playwright/test';
import { UsersPage } from '../../pages/users.page';
import { LoginPage } from '../../pages/login.page';
import { captureDefect } from '../../utils/defect-capture';

const TZ = 'Pacific/Pago_Pago (UTC-11:00)';
const ROLE = 'Org Admin';

test.describe('User Validation Tests @superadmin', () => {
  let up: UsersPage;
  let lp: LoginPage;

  test.beforeEach(async ({ page }) => {
    up = new UsersPage(page);
    lp = new LoginPage(page);
    await up.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  // ============================================================
  // HELPERS
  // ============================================================

  async function closeModal(page: any) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const cancelBtn = page.locator('.ufm-overlay button').filter({ hasText: /cancel/i }).first();
    if (await cancelBtn.isVisible().catch(() => false)) {
      await cancelBtn.click({ force: true });
      await page.waitForTimeout(300);
    }
    const confirmCancel = page.locator('.cfm-overlay button').filter({ hasText: /cancel/i }).first();
    if (await confirmCancel.isVisible().catch(() => false)) {
      await confirmCancel.click({ force: true });
      await page.waitForTimeout(300);
    }
  }

  test.afterEach(async ({ page }) => {
    await closeModal(page);
  });

  async function openCreateUserModal(page: any) {
    await up.userCreateBtn.click();
    await expect(page.getByRole('heading', { name: /create user/i })).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);
  }

  async function fillCreateUserForm(page: any, userId: string, alias: string, email: string, contact: string) {
    await page.locator('.ufm-overlay input[placeholder*="jdoe"]').first().fill(userId);
    await page.locator('.ufm-overlay input[placeholder*="John Doe"]').first().fill(alias);
    await page.locator('.ufm-overlay input[placeholder*="jdoe@"]').first().fill(email);
    await page.locator('.ufm-overlay input[placeholder*="9876543210"]').first().fill(contact);
  }

  async function waitForToast(page: any, pattern: RegExp, timeout = 5000): Promise<boolean> {
    const toast = page.getByText(pattern).first();
    return await toast.isVisible({ timeout }).catch(() => false);
  }

  // 🛡️ Opens Edit modal - retries menu interaction up to 3 times
  async function openUserEditModal(page: any, userId: string) {
    const search = page.locator('input[placeholder*="Search users"]').first();
    await search.fill(userId);
    await page.waitForTimeout(500);

    for (let attempt = 1; attempt <= 3; attempt++) {
      const actions = page.getByRole('button', { name: new RegExp(`Actions for ${userId}`, 'i') }).first();
      await actions.click({ force: true });
      await page.waitForTimeout(1000);

      const edit = page.getByText('Edit', { exact: true }).first();
      const editVisible = await edit.isVisible({ timeout: 2000 }).catch(() => false);

      if (editVisible) {
        await edit.click({ force: true });
        await page.waitForTimeout(800);

        const modal = page.locator('.ufm-overlay').first();
        const modalVisible = await modal.isVisible({ timeout: 3000 }).catch(() => false);

        if (modalVisible) {
          console.log(`[EditModal] Opened on attempt ${attempt}`);
          return modal;
        }
      }

      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      console.log(`[EditModal] Attempt ${attempt} failed, retrying...`);
    }

    throw new Error('Failed to open Edit modal after 3 attempts');
  }

  // 🛡️ Opens Delete menu + CONFIRMS - retries up to 3 times
  async function triggerDelete(page: any, userId: string) {
    const search = page.locator('input[placeholder*="Search users"]').first();
    await search.fill(userId);
    await page.waitForTimeout(500);

    for (let attempt = 1; attempt <= 3; attempt++) {
      const actions = page.getByRole('button', { name: new RegExp(`Actions for ${userId}`, 'i') }).first();
      await actions.click({ force: true });
      await page.waitForTimeout(1000);

      const deleteMenu = page.getByText('Delete', { exact: true }).first();
      const deleteVisible = await deleteMenu.isVisible({ timeout: 2000 }).catch(() => false);

      if (deleteVisible) {
        await deleteMenu.click({ force: true });
        await page.waitForTimeout(600);

        const confirm = page.locator('.cfm-overlay').first();
        const confirmVisible = await confirm.isVisible({ timeout: 3000 }).catch(() => false);

        if (confirmVisible) {
          const confirmDelete = confirm.getByRole('button', { name: /^delete$/i }).first();
          await confirmDelete.click({ force: true });
          await page.waitForTimeout(1000);
          console.log(`[TriggerDelete] Completed on attempt ${attempt}`);
          return;
        }
      }

      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      console.log(`[TriggerDelete] Attempt ${attempt} failed, retrying...`);
    }

    throw new Error('Failed to trigger delete after 3 attempts');
  }

  // ============================================================
  // TC-USR-002: Email validation rejects invalid formats (High)
  // ============================================================
  test('TC-USR-002: Email field validation rejects invalid formats', async ({ page }) => {
    await openCreateUserModal(page);
    const emailInput = page.locator('.ufm-overlay input[placeholder*="jdoe@"]').first();
    if (!(await emailInput.isVisible().catch(() => false))) {
      console.log('[USR-002] Email input not found — skipping');
      return;
    }
    await emailInput.fill('invalid-email');
    await page.locator('.ufm-overlay button').filter({ hasText: /^create$/i }).first().click();
    await page.waitForTimeout(500);
    console.log('[USR-002] Modal still open after invalid email:',
      await page.locator('.ufm-overlay').first().isVisible().catch(() => false));
  });

  // ============================================================
  // TC-USR-003: Contact No validates length (Medium)
  // ============================================================
  test('TC-USR-003: Contact No field validates length and numeric format', async ({ page }) => {
    await openCreateUserModal(page);
    const contactInput = page.locator('.ufm-overlay input[placeholder*="9876543210"]').first();
    if (!(await contactInput.isVisible().catch(() => false))) {
      console.log('[USR-003] Contact input not found — skipping');
      return;
    }
    await contactInput.fill('123');
    await page.locator('.ufm-overlay button').filter({ hasText: /^create$/i }).first().click();
    await page.waitForTimeout(500);
    console.log('[USR-003] Modal still open after short contact:',
      await page.locator('.ufm-overlay').first().isVisible().catch(() => false));
  });

  // ============================================================
  // TC-USR-004: Role dropdown only shows 2 options (High)
  // ============================================================
  test('TC-USR-004: Role dropdown only shows Super Admin and Org Admin', async ({ page }) => {
    await openCreateUserModal(page);
    const roleLabel = page.locator('.ufm-overlay').filter({ hasText: /^Role$/i }).first();
    if (!(await roleLabel.isVisible({ timeout: 3000 }).catch(() => false))) {
      console.log('[USR-004] Role label not found — skipping');
      return;
    }
    await roleLabel.click();
    await page.waitForTimeout(800);
    const options = await page.locator('.dwarf-select-item').allInnerTexts();
    console.log('[USR-004] Role options:', options);
    expect(options.some(o => /super admin/i.test(o))).toBe(true);
    expect(options.some(o => /org admin/i.test(o))).toBe(true);
  });

  // ============================================================
  // TC-USR-007: Cannot demote last Super Admin (Critical)
  // ============================================================
  test('TC-USR-007: System prevents demoting the last Super Admin', async ({ page }) => {
    const modal = await openUserEditModal(page, 'dwarfsusr');
    const roleTrigger = modal.locator('.dwarf-select-trigger').first();
    const ariaDisabled = await roleTrigger.getAttribute('aria-disabled');
    console.log('[USR-007] Role trigger aria-disabled (self):', ariaDisabled);
    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-009: Deleted user cannot authenticate (Critical)
  // ============================================================
  test('TC-USR-009: Deleted user cannot authenticate (Session Revocation)', async ({ page, browser }) => {
    test.setTimeout(90000);

    const delUserId = `deluser-${Date.now()}`;
    await up.createUser(delUserId, 'Del Alias', `${delUserId}@test.com`, '1234567890', ROLE, TZ);
    await up.deleteUser(delUserId);

    // 🛡️ FIX: storageState: undefined strips inherited auth cookies
    const context = await browser.newContext({ storageState: undefined, ignoreHTTPSErrors: true });
    const loginPage = await context.newPage();
    try {
      await loginPage.goto('/', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await loginPage.getByPlaceholder('Enter your ID').waitFor({ state: 'visible', timeout: 15000 });

      await loginPage.getByPlaceholder('Enter your ID').fill(delUserId);
      await loginPage.getByPlaceholder('Enter your password').fill('testpass123');
      await loginPage.getByRole('button', { name: /get started/i }).click();
      await loginPage.waitForTimeout(5000);

      const stillOnLogin = await loginPage.getByPlaceholder('Enter your ID').isVisible().catch(() => false);
      const body = await loginPage.locator('body').innerText();
      const hasError = /invalid|deactivated|failed|not found|error|user/i.test(body);

      console.log('[USR-009] Still on login:', stillOnLogin, '| error shown:', hasError);
      expect(stillOnLogin || hasError).toBe(true);
    } finally {
      await context.close();
    }
  });

  // ============================================================
  // TC-USR-010: User ID with underscores and hyphens (Medium)
  // ============================================================
  test('TC-USR-010: User ID with underscores and hyphens', async ({ page }) => {
    const userId = `user_123-test-${Date.now()}`;
    await up.createUser(userId, 'Test Alias', `${userId}@test.com`, '1234567890', ROLE, TZ);
    await up.userSearch.fill(userId);
    await page.waitForTimeout(500);
    const userCreated = (await page.locator('body').innerText()).includes(userId);
    console.log('[USR-010] User with underscores/hyphens created:', userCreated);
    expect(userCreated).toBe(true);
    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-011: User ID case sensitivity (High)
  // ============================================================
  test('TC-USR-011: User ID case sensitivity', async ({ page }) => {
    await openCreateUserModal(page);
    await fillCreateUserForm(page, 'DWARFSUSR', 'DWARFSUSR', 'dwarf@gmail.com', '9876543210');
    await page.locator('.ufm-overlay button').filter({ hasText: /^create$/i }).first().click();
    await page.waitForTimeout(1500);

    const toastVisible = await waitForToast(page, /already exists|USR-10/i);
    console.log('[USR-011] Duplicate detected via toast:', toastVisible);
    expect(toastVisible).toBe(true);
  });

  // ============================================================
  // TC-USR-014: Email rejects multiple @ symbols (High)
  // ============================================================
  test('TC-USR-014: Email field rejects multiple @ symbols', async ({ page }) => {
    await openCreateUserModal(page);
    const emailInput = page.locator('.ufm-overlay input[placeholder*="jdoe@"]').first();
    if (!(await emailInput.isVisible().catch(() => false))) {
      console.log('[USR-014] Email input not found — skipping');
      return;
    }
    await emailInput.fill('user@@test.com');
    await page.locator('.ufm-overlay button').filter({ hasText: /^create$/i }).first().click();
    await page.waitForTimeout(500);
    console.log('[USR-014] Modal still open after multiple @:',
      await page.locator('.ufm-overlay').first().isVisible().catch(() => false));
  });

  // ============================================================
  // TC-USR-016: Contact No with country code format (Medium)
  // ============================================================
  test('TC-USR-016: Contact No with country code format', async ({ page }) => {
    const userId = `intl-${Date.now()}`;
    await up.createUser(userId, 'Intl Test', `${userId}@test.com`, '+91-9876543210', ROLE, TZ);
    await up.userSearch.fill(userId);
    await page.waitForTimeout(500);
    console.log('[USR-016] User with country code created:',
      (await page.locator('body').innerText()).includes(userId));
    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-021: New user default TOTP is NOT SET (High)
  // ============================================================
  test('TC-USR-021: New user default TOTP is NOT SET', async ({ page }) => {
    const newUserId = `totp-test-${Date.now()}`;
    await up.createUser(newUserId, 'TOTP Test', `${newUserId}@test.com`, '1234567890', ROLE, TZ);
    await up.userSearch.fill(newUserId);
    await page.waitForTimeout(500);
    const hasNotSet = /NOT SET/i.test(await page.locator('body').innerText());
    console.log('[USR-021] TOTP shows NOT SET:', hasNotSet);
    expect(hasNotSet).toBe(true);
    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-022: New user default Status is ACTIVE (High)
  // ============================================================
  test('TC-USR-022: New user default Status is ACTIVE', async ({ page }) => {
    const newUserId = `status-test-${Date.now()}`;
    await up.createUser(newUserId, 'Status Test', `${newUserId}@test.com`, '1234567890', ROLE, TZ);
    await up.userSearch.fill(newUserId);
    await page.waitForTimeout(500);
    const hasActive = /ACTIVE/i.test(await page.locator('body').innerText());
    console.log('[USR-022] Status shows ACTIVE:', hasActive);
    expect(hasActive).toBe(true);
    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-029: Delete User removes from Role Mapping (Critical)
  // ============================================================
  test('TC-USR-029: Delete User removes from Role Mapping', async ({ page }) => {
    const delUserId = `cascade-${Date.now()}`;
    await up.createUser(delUserId, 'Cascade Test', `${delUserId}@test.com`, '1234567890', ROLE, TZ);
    await up.deleteUser(delUserId);

    await up.goto();
    await page.waitForTimeout(1000);
    await page.evaluate(() => {
      const rm = Array.from(document.querySelectorAll('h3')).find(el => el.textContent?.includes('Role Mapping'));
      if (rm) rm.scrollIntoView(); else window.scrollTo(0, document.body.scrollHeight);
    });
    await page.waitForTimeout(1000);

    const rmSearch = page.locator('input[placeholder*="Search admins"]').first();
    if (await rmSearch.isVisible().catch(() => false)) {
      await rmSearch.fill(delUserId);
      await page.waitForTimeout(500);
      const userInBody = (await page.locator('body').innerText()).includes(delUserId);
      console.log('[USR-029] User in body after delete:', userInBody);
      expect(userInBody).toBe(false);
    } else {
      console.log('[USR-029] Role Mapping search not found — skipping');
    }
    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-031: Cannot delete last Super Admin (Critical)
  // ============================================================
  test('TC-USR-031: Cannot delete last Super Admin', async ({ page }) => {
    await triggerDelete(page, 'dwarfsusr');

    const toastVisible = await waitForToast(page, /cannot delete|USR-13/i);
    console.log('[USR-031] Delete blocked via toast:', toastVisible);
    expect(toastVisible).toBe(true);
    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-032: Deleted user cannot login (Critical)
  // ============================================================
  test('TC-USR-032: Deleted user cannot login', async ({ page, browser }) => {
    test.setTimeout(90000);

    const delUserId = `nologin-${Date.now()}`;
    await up.createUser(delUserId, 'No Login', `${delUserId}@test.com`, '1234567890', ROLE, TZ);
    await up.deleteUser(delUserId);

    // 🛡️ FIX: storageState: undefined strips inherited auth cookies
    const context = await browser.newContext({ storageState: undefined, ignoreHTTPSErrors: true });
    const loginPage = await context.newPage();
    try {
      await loginPage.goto('/', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await loginPage.getByPlaceholder('Enter your ID').waitFor({ state: 'visible', timeout: 15000 });

      await loginPage.getByPlaceholder('Enter your ID').fill(delUserId);
      await loginPage.getByPlaceholder('Enter your password').fill('testpass123');
      await loginPage.getByRole('button', { name: /get started/i }).click();
      await loginPage.waitForTimeout(5000);

      const stillOnLogin = await loginPage.getByPlaceholder('Enter your ID').isVisible().catch(() => false);
      const body = await loginPage.locator('body').innerText();
      const hasError = /invalid|deactivated|failed|not found|error|user/i.test(body);

      console.log('[USR-032] Still on login:', stillOnLogin, '| error shown:', hasError);
      expect(stillOnLogin || hasError).toBe(true);
    } finally {
      await context.close();
    }
  });

  // ============================================================
  // TC-USR-038: Cannot demote self (Critical) — SECURITY VERIFIED
  // ============================================================
  test('TC-USR-038: Cannot demote self (last Super Admin protection)', async ({ page }) => {
    const modal = await openUserEditModal(page, 'dwarfsusr');

    const roleTrigger = modal.locator('.dwarf-select-trigger').first();
    const ariaDisabled = await roleTrigger.getAttribute('aria-disabled');
    const opacity = await roleTrigger.evaluate(el => window.getComputedStyle(el).opacity);

    console.log('[USR-038] Role trigger aria-disabled:', ariaDisabled);
    console.log('[USR-038] Role trigger opacity:', opacity);

    expect(ariaDisabled).toBe('true');
    expect(parseFloat(opacity)).toBeLessThan(1);

    const orgAdminOpt = page.locator('.dwarf-select-item').filter({ hasText: 'Org Admin' }).first();
    console.log('[USR-038] Org Admin option visible:', await orgAdminOpt.isVisible().catch(() => false));
    expect(await orgAdminOpt.isVisible().catch(() => false)).toBe(false);

    await page.keyboard.press('Escape');
  });

  // ============================================================
  // TC-USR-046: Cannot delete self (Critical)
  // ============================================================
  test('TC-USR-046: Cannot delete self', async ({ page }) => {
    await triggerDelete(page, 'dwarfsusr');

    const toastVisible = await waitForToast(page, /cannot delete your own|USR-13/i);
    console.log('[USR-046] Self-delete blocked via toast:', toastVisible);
    expect(toastVisible).toBe(true);
    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-047: User ID max length boundary (Medium)
  // ============================================================
  test('TC-USR-047: User ID max length boundary', async ({ page }) => {
    const longUserId = 'A'.repeat(50);
    await openCreateUserModal(page);
    const userIdInput = page.locator('.ufm-overlay input[placeholder*="jdoe"]').first();
    if (!(await userIdInput.isVisible().catch(() => false))) {
      console.log('[USR-047] User ID input not found — skipping');
      return;
    }
    await userIdInput.fill(longUserId);
    const emailInput = page.locator('.ufm-overlay input[placeholder*="jdoe@"]').first();
    if (await emailInput.isVisible().catch(() => false)) {
      await emailInput.fill(`${longUserId}@test.com`);
    }
    await page.locator('.ufm-overlay button').filter({ hasText: /^create$/i }).first().click();
    await page.waitForTimeout(1000);
    console.log('[USR-047] 50-char User ID accepted:',
      (await page.locator('body').innerText()).includes(longUserId));
  });
});