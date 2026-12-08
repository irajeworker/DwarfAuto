import { test, expect } from '@playwright/test';
import { RbacPage } from '../../pages/rbac.page';
import { captureDefect } from '../../utils/defect-capture';

test.describe('RBAC @superadmin', () => {
  let rbac: RbacPage;

  test.beforeEach(async ({ page }) => {
    rbac = new RbacPage(page);
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  // ============================================================
  // SUPER ADMIN ACCESS TESTS (TC-RBAC-001 to 010)
  // ============================================================

  test('TC-RBAC-001: Verify Super Admin can access SMS Gateway', async () => {
    await rbac.gotoAdminConfig();
    await expect(rbac.smsGatewayCard).toBeVisible({ timeout: 5000 });
    console.log('[RBAC-001] ✅ Super Admin can access SMS Gateway');
  });

  test('TC-RBAC-002: Verify Super Admin can access Email Gateway', async () => {
    await rbac.gotoAdminConfig();
    await expect(rbac.emailGatewayCard).toBeVisible({ timeout: 5000 });
    console.log('[RBAC-002] ✅ Super Admin can access Email Gateway');
  });

  test('TC-RBAC-003: Verify Super Admin can access MFA Configure', async () => {
    await rbac.gotoAdminConfig();
    await expect(rbac.mfaCard).toBeVisible({ timeout: 5000 });
    console.log('[RBAC-003] ✅ Super Admin can access MFA Configure');
  });

  test('TC-RBAC-004: Verify Super Admin can access Domain Controller', async () => {
    await rbac.gotoAdminConfig();
    await expect(rbac.domainControllerCard).toBeVisible({ timeout: 5000 });
    console.log('[RBAC-004] ✅ Super Admin can access Domain Controller');
  });

  test('TC-RBAC-005: Verify Super Admin can access License module', async () => {
    await rbac.gotoAdminConfig();
    await expect(rbac.licenseCard).toBeVisible({ timeout: 5000 });
    console.log('[RBAC-005] ✅ Super Admin can access License module');
  });

  test('TC-RBAC-006: Verify Super Admin can access VOD Configuration', async () => {
    await rbac.gotoAdminConfig();
    await expect(rbac.vodConfigCard).toBeVisible({ timeout: 5000 });
    console.log('[RBAC-006] ✅ Super Admin can access VOD Configuration');
  });

  test('TC-RBAC-007: Verify Super Admin can access BCP', async () => {
    await rbac.gotoAdminConfig();
    await expect(rbac.bcpCard).toBeVisible({ timeout: 5000 });
    console.log('[RBAC-007] ✅ Super Admin can access BCP');
  });

  test('TC-RBAC-008: Verify Super Admin can access Alerts', async () => {
    await rbac.gotoAdminConfig();
    await expect(rbac.alertsCard).toBeVisible({ timeout: 5000 });
    console.log('[RBAC-008] ✅ Super Admin can access Alerts');
  });

  test('TC-RBAC-009: Verify Super Admin sees SUPER ADMIN badge', async () => {
    await rbac.gotoAdminConfig();
    await expect(rbac.superAdminBadge).toBeVisible({ timeout: 5000 });
    console.log('[RBAC-009] ✅ Super Admin badge visible');
  });

  test('TC-RBAC-010: Verify Super Admin can navigate to /config landing', async () => {
    await rbac.gotoAdminConfig();
    const url = await rbac.getCurrentUrl();
    expect(url).toContain('/config');
    console.log('[RBAC-010] ✅ Super Admin can access /config landing');
  });

  // ============================================================
  // ORG ADMIN ISOLATION TESTS (TC-RBAC-011 to 014)
  // ============================================================

  test('TC-RBAC-011: Verify Org Admin cannot access /config (redirects to dashboard)', async ({ browser }) => {
    const orgAuthPath = '.auth/org-user.json';
    const context = await browser.newContext({ storageState: orgAuthPath });
    const page = await context.newPage();
    const orgRbac = new RbacPage(page);

    await orgRbac.gotoAdminConfig();
    const url = await orgRbac.getCurrentUrl();

    expect(url).not.toContain('/config');
    expect(url).toContain('/dashboard');

    console.log('[RBAC-011] ✅ Org Admin redirected from /config to /dashboard');
    await context.close();
  });

  test('TC-RBAC-012: Verify Org Admin cannot see admin modules in sidebar', async ({ browser }) => {
    const orgAuthPath = '.auth/org-user.json';
    const context = await browser.newContext({ storageState: orgAuthPath });
    const page = await context.newPage();
    const orgRbac = new RbacPage(page);

    await orgRbac.gotoDashboard();

    const adminConfigVisible = await orgRbac.isAdminConfigVisible();
    expect(adminConfigVisible).toBe(false);

    console.log('[RBAC-012] ✅ Org Admin cannot see Admin Config in sidebar');
    await context.close();
  });

  test('TC-RBAC-013: Verify Org Admin sees ORG ADMIN badge', async ({ browser }) => {
    const orgAuthPath = '.auth/org-user.json';
    const context = await browser.newContext({ storageState: orgAuthPath });
    const page = await context.newPage();
    const orgRbac = new RbacPage(page);

    await orgRbac.gotoDashboard();
    await expect(orgRbac.orgAdminBadge).toBeVisible({ timeout: 5000 });

    console.log('[RBAC-013] ✅ Org Admin badge visible');
    await context.close();
  });

  test('TC-RBAC-014: Verify Org Admin can access dashboard', async ({ browser }) => {
    const orgAuthPath = '.auth/org-user.json';
    const context = await browser.newContext({ storageState: orgAuthPath });
    const page = await context.newPage();
    const orgRbac = new RbacPage(page);

    await orgRbac.gotoDashboard();
    const url = await orgRbac.getCurrentUrl();
    expect(url).toContain('/dashboard');

    const bodyText = await orgRbac.getBodyText();
    expect(bodyText).toContain('Enrolled endpoints');

    console.log('[RBAC-014] ✅ Org Admin can access dashboard');
    await context.close();
  });
});