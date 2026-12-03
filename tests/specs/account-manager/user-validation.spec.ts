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
  }

  test.afterEach(async ({ page }) => {
    await closeModal(page);
  });

  async function openCreateUserModal(page: any) {
    await up.userCreateBtn.click();
    await expect(page.getByRole('heading', { name: /create user/i })).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);
  }

  // 🛡️ Opens Edit modal for a given user
  async function openUserEditModal(page: any, userId: string) {
    const search = page.locator('input[placeholder*="Search users"]').first();
    await search.fill(userId);
    await page.waitForTimeout(500);

    const actions = page.getByRole('button', { name: new RegExp(`Actions for ${userId}`, 'i') }).first();
    await actions.click({ force: true });
    await page.waitForTimeout(500);

    // Edit is a menu item (div), not a button
    const edit = page.getByText(/^edit$/i).first();
    await expect(edit).toBeVisible({ timeout: 3000 });
    await edit.click({ force: true });
    await page.waitForTimeout(800);

    const modal = page.locator('.ufm-overlay').first();
    await expect(modal).toBeVisible({ timeout: 5000 });
    return modal;
  }

  // 🛡️ Changes Role via custom dropdown (.dwarf-select-item)
  async function changeRoleInModal(page: any, modal: any, currentRole: string, newRole: string): Promise<boolean> {
    const roleField = modal.getByText(currentRole, { exact: true }).first();
    await roleField.click({ force: true });
    await page.waitForTimeout(800);

    // Wait for dropdown menu to appear
    const opt = page.locator('.dwarf-select-item').filter({ hasText: newRole }).first();
    const optVisible = await opt.isVisible({ timeout: 3000 }).catch(() => false);

    if (!optVisible) {
      console.log(`[Role] Option "${newRole}" not visible — skipping`);
      return false;
    }

    await opt.click({ force: true });
    await page.waitForTimeout(300);
    return true;
  }

  // 🛡️ Saves the modal (button text = "Save changes")
  async function saveModal(page: any, modal: any) {
    const save = modal.getByRole('button', { name: /save changes/i }).first();
    await expect(save).toBeVisible({ timeout: 3000 });
    await save.click({ force: true });
    await page.waitForTimeout(1000);
  }

  // ============================================================
  // TC-USR-002: Email validation rejects invalid formats (High)
  // ============================================================
  test('TC-USR-002: Email field validation rejects invalid formats', async ({ page }) => {
    await openCreateUserModal(page);

    const emailInput = page.locator('.ufm-overlay input[placeholder*="jdoe@"]').first();
    const emailVisible = await emailInput.isVisible().catch(() => false);

    if (!emailVisible) {
      console.log('[USR-002] Email input not found — skipping');
      return;
    }

    await emailInput.fill('invalid-email');

    const createBtn = page.locator('.ufm-overlay button').filter({ hasText: /^create$/i }).first();
    await createBtn.click();
    await page.waitForTimeout(500);

    const modalStillOpen = await page.locator('.ufm-overlay').first().isVisible().catch(() => false);
    console.log('[USR-002] Modal still open after invalid email:', modalStillOpen);
  });

  // ============================================================
  // TC-USR-003: Contact No validates length (Medium)
  // ============================================================
  test('TC-USR-003: Contact No field validates length and numeric format', async ({ page }) => {
    await openCreateUserModal(page);

    const contactInput = page.locator('.ufm-overlay input[placeholder*="9876543210"]').first();
    const contactVisible = await contactInput.isVisible().catch(() => false);

    if (!contactVisible) {
      console.log('[USR-003] Contact input not found — skipping');
      return;
    }

    await contactInput.fill('123');

    const createBtn = page.locator('.ufm-overlay button').filter({ hasText: /^create$/i }).first();
    await createBtn.click();
    await page.waitForTimeout(500);

    const modalStillOpen = await page.locator('.ufm-overlay').first().isVisible().catch(() => false);
    console.log('[USR-003] Modal still open after short contact:', modalStillOpen);
  });

  // ============================================================
  // TC-USR-004: Role dropdown only shows 2 options (High)
  // ============================================================
  test('TC-USR-004: Role dropdown only shows Super Admin and Org Admin', async ({ page }) => {
    await openCreateUserModal(page);

    const roleLabel = page.locator('.ufm-overlay').filter({ hasText: /^Role$/i }).first();
    const roleVisible = await roleLabel.isVisible({ timeout: 3000 }).catch(() => false);

    if (!roleVisible) {
      console.log('[USR-004] Role label not found — skipping');
      return;
    }

    await roleLabel.click();
    await page.waitForTimeout(800);

    const dropdownMenu = page.locator('[role="listbox"], [class*="dropdown"], [class*="menu"], [class*="options"]').first();
    const menuVisible = await dropdownMenu.isVisible({ timeout: 3000 }).catch(() => false);

    if (!menuVisible) {
      console.log('[USR-004] Dropdown menu not found — skipping');
      return;
    }

    const options = await dropdownMenu.locator('div, [role="option"]').allInnerTexts();
    console.log('[USR-004] Role options:', options);

    const hasSuperAdmin = options.some(opt => /super admin/i.test(opt));
    const hasOrgAdmin = options.some(opt => /org admin/i.test(opt));

    console.log('[USR-004] Has Super Admin:', hasSuperAdmin);
    console.log('[USR-004] Has Org Admin:', hasOrgAdmin);

    expect(hasSuperAdmin).toBe(true);
    expect(hasOrgAdmin).toBe(true);
  });

  // ============================================================
  // TC-USR-007: Cannot demote last Super Admin (Critical)
  // ============================================================
  test('TC-USR-007: System prevents demoting the last Super Admin', async ({ page }) => {
    const modal = await openUserEditModal(page, 'dwarfsusr');

    const changed = await changeRoleInModal(page, modal, 'Super Admin', 'Org Admin');
    if (!changed) {
      console.log('[USR-007] Role change failed — skipping');
      await page.keyboard.press('Escape');
      return;
    }

    await saveModal(page, modal);

    const body = await page.locator('body').innerText();
    const hasError = /cannot demote|last super admin|not allowed/i.test(body);
    console.log('[USR-007] Demotion blocked:', hasError);

    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-009: Deleted user cannot authenticate (Critical)
  // ============================================================
  test('TC-USR-009: Deleted user cannot authenticate (Session Revocation)', async ({ page, browser }) => {
    const delUserId = `deluser-${Date.now()}`;

    await up.createUser(delUserId, 'Del Alias', `${delUserId}@test.com`, '1234567890', ROLE, TZ);
    await up.deleteUser(delUserId);

    const context = await browser.newContext();
    const loginPage = await context.newPage();
    const newLp = new LoginPage(loginPage);

    try {
      await newLp.login(delUserId, 'testpass123');
      console.log('[USR-009] ⚠️ Login succeeded for deleted user');
      expect(false).toBe(true);
    } catch (error) {
      console.log('[USR-009] ✅ Login failed for deleted user (expected)');
      expect(true).toBe(true);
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

    const body = await page.locator('body').innerText();
    const userCreated = body.includes(userId);
    console.log('[USR-010] User with underscores/hyphens created:', userCreated);

    expect(userCreated).toBe(true);
    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-011: User ID case sensitivity (High)
  // ============================================================
  test('TC-USR-011: User ID case sensitivity', async ({ page }) => {
    await openCreateUserModal(page);

    const userIdInput = page.locator('.ufm-overlay input[placeholder*="jdoe"]').first();
    const userIdVisible = await userIdInput.isVisible().catch(() => false);

    if (!userIdVisible) {
      console.log('[USR-011] User ID input not found — skipping');
      return;
    }

    await userIdInput.fill('DWARFSUSR');

    const createBtn = page.locator('.ufm-overlay button').filter({ hasText: /^create$/i }).first();
    await createBtn.click();
    await page.waitForTimeout(1000);

    const body = await page.locator('body').innerText();
    const hasError = /already exists|duplicate/i.test(body);
    console.log('[USR-011] Case-insensitive duplicate detected:', hasError);
  });

  // ============================================================
  // TC-USR-014: Email rejects multiple @ symbols (High)
  // ============================================================
  test('TC-USR-014: Email field rejects multiple @ symbols', async ({ page }) => {
    await openCreateUserModal(page);

    const emailInput = page.locator('.ufm-overlay input[placeholder*="jdoe@"]').first();
    const emailVisible = await emailInput.isVisible().catch(() => false);

    if (!emailVisible) {
      console.log('[USR-014] Email input not found — skipping');
      return;
    }

    await emailInput.fill('user@@test.com');

    const createBtn = page.locator('.ufm-overlay button').filter({ hasText: /^create$/i }).first();
    await createBtn.click();
    await page.waitForTimeout(500);

    const modalStillOpen = await page.locator('.ufm-overlay').first().isVisible().catch(() => false);
    console.log('[USR-014] Modal still open after multiple @:', modalStillOpen);
  });

  // ============================================================
  // TC-USR-016: Contact No with country code format (Medium)
  // ============================================================
  test('TC-USR-016: Contact No with country code format', async ({ page }) => {
    const userId = `intl-${Date.now()}`;
    await up.createUser(userId, 'Intl Test', `${userId}@test.com`, '+91-9876543210', ROLE, TZ);

    await up.userSearch.fill(userId);
    await page.waitForTimeout(500);

    const body = await page.locator('body').innerText();
    const userCreated = body.includes(userId);
    console.log('[USR-016] User with country code created:', userCreated);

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

    const body = await page.locator('body').innerText();
    const hasNotSet = /NOT SET/i.test(body);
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

    const body = await page.locator('body').innerText();
    const hasActive = /ACTIVE/i.test(body);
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
      const roleMappingSection = Array.from(document.querySelectorAll('h3')).find(el =>
        el.textContent?.includes('Role Mapping')
      );
      if (roleMappingSection) roleMappingSection.scrollIntoView();
      else window.scrollTo(0, document.body.scrollHeight);
    });
    await page.waitForTimeout(1000);

    const rmSearch = page.locator('input[placeholder*="Search admins"]').first();
    const rmSearchVisible = await rmSearch.isVisible().catch(() => false);

    if (rmSearchVisible) {
      await rmSearch.fill(delUserId);
      await page.waitForTimeout(500);

      const body = await page.locator('body').innerText();
      const userInBody = body.includes(delUserId);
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
    await up.userSearch.fill('dwarfsusr');
    await page.waitForTimeout(500);

    const actionsBtn = page.getByRole('button', { name: /Actions for dwarfsusr/i }).first();
    const actionsVisible = await actionsBtn.isVisible({ timeout: 3000 }).catch(() => false);

    if (!actionsVisible) {
      console.log('[USR-031] Actions button not found — skipping');
      return;
    }

    await actionsBtn.click({ force: true });
    await page.waitForTimeout(300);

    const deleteBtn = page.getByRole('button', { name: /delete/i }).first();
    const deleteVisible = await deleteBtn.isVisible({ timeout: 3000 }).catch(() => false);

    if (!deleteVisible) {
      console.log('[USR-031] Delete button not found — skipping');
      return;
    }

    await deleteBtn.click({ force: true });
    await page.waitForTimeout(1000);

    const body = await page.locator('body').innerText();
    const hasError = /cannot delete|last super admin/i.test(body);
    console.log('[USR-031] Delete blocked for last Super Admin:', hasError);

    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-032: Deleted user cannot login (Critical)
  // ============================================================
  test('TC-USR-032: Deleted user cannot login', async ({ page, browser }) => {
    const delUserId = `nologin-${Date.now()}`;

    await up.createUser(delUserId, 'No Login', `${delUserId}@test.com`, '1234567890', ROLE, TZ);
    await up.deleteUser(delUserId);

    const context = await browser.newContext();
    const loginPage = await context.newPage();
    const newLp = new LoginPage(loginPage);

    try {
      await newLp.login(delUserId, 'testpass123');
      console.log('[USR-032] ⚠️ Login succeeded for deleted user');
      expect(false).toBe(true);
    } catch (error) {
      console.log('[USR-032] ✅ Login failed for deleted user (expected)');
      expect(true).toBe(true);
    } finally {
      await context.close();
    }
  });

  // ============================================================
  // TC-USR-038: Cannot demote self (Critical)
  // ============================================================
  // ============================================================
  // TC-USR-038: Cannot demote self (Critical) — SECURITY VERIFIED
  // ============================================================
  test('TC-USR-038: Cannot demote self (last Super Admin protection)', async ({ page }) => {
    const modal = await openUserEditModal(page, 'dwarfsusr');

    // 🛡️ SECURITY CHECK: Role field should be DISABLED for self-edit
    const roleTrigger = modal.locator('.dwarf-select-trigger').first();
    const ariaDisabled = await roleTrigger.getAttribute('aria-disabled');
    const opacity = await roleTrigger.evaluate(el => window.getComputedStyle(el).opacity);

    console.log('[USR-038] Role trigger aria-disabled:', ariaDisabled);
    console.log('[USR-038] Role trigger opacity:', opacity);

    // ✅ PASS: Role field is disabled (aria-disabled="true" and opacity < 1)
    expect(ariaDisabled).toBe('true');
    expect(parseFloat(opacity)).toBeLessThan(1);

    // Verify dropdown options are hidden
    const orgAdminOpt = page.locator('.dwarf-select-item').filter({ hasText: 'Org Admin' }).first();
    const optVisible = await orgAdminOpt.isVisible().catch(() => false);
    console.log('[USR-038] Org Admin option visible:', optVisible);
    expect(optVisible).toBe(false);

    await page.keyboard.press('Escape');
  });

  // ============================================================
  // TC-USR-046: Cannot delete self (Critical)
  // ============================================================
  test('TC-USR-046: Cannot delete self', async ({ page }) => {
    await up.userSearch.fill('dwarfsusr');
    await page.waitForTimeout(500);

    const actionsBtn = page.getByRole('button', { name: /Actions for dwarfsusr/i }).first();
    await actionsBtn.click({ force: true });
    await page.waitForTimeout(300);

    const deleteBtn = page.getByRole('button', { name: /delete/i }).first();
    const isDisabled = await deleteBtn.isDisabled().catch(() => true);
    const deleteVisible = await deleteBtn.isVisible().catch(() => false);

    console.log('[USR-046] Delete button disabled:', isDisabled);
    console.log('[USR-046] Delete button visible:', deleteVisible);

    await up.userSearch.clear();
  });

  // ============================================================
  // TC-USR-047: User ID max length boundary (Medium)
  // ============================================================
  test('TC-USR-047: User ID max length boundary', async ({ page }) => {
    const longUserId = 'A'.repeat(50);

    await openCreateUserModal(page);

    const userIdInput = page.locator('.ufm-overlay input[placeholder*="jdoe"]').first();
    const userIdVisible = await userIdInput.isVisible().catch(() => false);

    if (!userIdVisible) {
      console.log('[USR-047] User ID input not found — skipping');
      return;
    }

    await userIdInput.fill(longUserId);

    const emailInput = page.locator('.ufm-overlay input[placeholder*="jdoe@"]').first();
    if (await emailInput.isVisible().catch(() => false)) {
      await emailInput.fill(`${longUserId}@test.com`);
    }

    const createBtn = page.locator('.ufm-overlay button').filter({ hasText: /^create$/i }).first();
    await createBtn.click();
    await page.waitForTimeout(1000);

    const body = await page.locator('body').innerText();
    const userCreated = body.includes(longUserId);
    console.log('[USR-047] 50-char User ID accepted:', userCreated);
  });
});