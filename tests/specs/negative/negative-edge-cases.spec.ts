import { test, expect, Browser, Page, BrowserContext } from '@playwright/test';
import { ReportsPage } from '../../pages/reports.page';
import { LoginPage } from '../../pages/login.page';
import { captureDefect } from '../../utils/defect-capture';

// ============================================================
// ✅ Helper: get a TRULY anonymous browser + login form visible.
//    Fixes the storageState leak by passing an EMPTY storageState
//    and wiping storage via init script. Falls back to logout if
//    the server holds an IP-bound session.
// ============================================================
async function getCleanLoginPage(browser: Browser): Promise<{ context: BrowserContext; page: Page; loginPage: LoginPage }> {
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] }, // <-- KEY: force anonymous
  });
  // Wipe any storage the SPA might read on boot
  await context.addInitScript(() => {
    try { localStorage.clear(); sessionStorage.clear(); } catch {}
  });
  const page = await context.newPage();
  const loginPage = new LoginPage(page);

  await page.goto('/login', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1500);

  // If still redirected (server IP-session), force a real logout then retry
  if (!page.url().includes('/login')) {
    await page.goto('/', { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const avatar = page.locator('.user-profile, [class*="avatar"], [class*="user-menu"]').first();
    if (await avatar.isVisible({ timeout: 2000 }).catch(() => false)) {
      await avatar.click().catch(() => {});
      await page.waitForTimeout(500);
      const logoutBtn = page.locator('text=Logout, text=Sign out, text=Log out').first();
      if (await logoutBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await logoutBtn.click().catch(() => {});
        await page.waitForTimeout(2000);
      }
    }
    await page.goto('/login', { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
  }

  return { context, page, loginPage };
}

// ============================================================
// TIER 1: Authentication & Security (Unauthenticated)
// ============================================================
test.describe('Tier 1: Authentication & Security @superadmin', () => {

  test('NEG-AUTH-01: Empty User ID and Password rejected', async ({ browser }) => {
    const { context, page, loginPage } = await getCleanLoginPage(browser);
    await expect(loginPage.userIdInput).toBeVisible({ timeout: 10000 }); // proves form is up

    await loginPage.userIdInput.fill('');
    await loginPage.passwordInput.fill('');
    await loginPage.selectDomain('dwarf.local');
    await loginPage.loginBtn.click();
    await page.waitForTimeout(3000);

    expect(page.url()).toContain('/login');
    console.log('[NEG-AUTH] ✅ Empty credentials rejected');
    await context.close();
  });

  test('NEG-AUTH-02: SQL Injection in User ID rejected', async ({ browser }) => {
    const { context, page, loginPage } = await getCleanLoginPage(browser);
    await expect(loginPage.userIdInput).toBeVisible({ timeout: 10000 });

    await loginPage.userIdInput.fill("' OR 1=1 --");
    await loginPage.passwordInput.fill('pass@12323');
    await loginPage.selectDomain('dwarf.local');
    await loginPage.loginBtn.click();
    await page.waitForTimeout(3000);

    expect(page.url()).toContain('/login');
    const bodyText = await page.locator('body').innerText();
    expect(/invalid|error|failed/i.test(bodyText)).toBe(true);
    console.log('[NEG-AUTH] ✅ SQL Injection rejected');
    await context.close();
  });

  test('NEG-AUTH-03: XSS payload in User ID sanitized', async ({ browser }) => {
    const { context, page, loginPage } = await getCleanLoginPage(browser);
    await expect(loginPage.userIdInput).toBeVisible({ timeout: 10000 });

    const xssPayload = '<script>alert("XSS")</script>';
    await loginPage.userIdInput.fill(xssPayload);
    await loginPage.passwordInput.fill('pass@12323');
    await loginPage.selectDomain('dwarf.local');
    await loginPage.loginBtn.click();
    await page.waitForTimeout(3000);

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('alert("XSS")');
    expect(page.url()).toContain('/login');
    console.log('[NEG-AUTH] ✅ XSS payload sanitized');
    await context.close();
  });

  test('NEG-AUTH-04: Very long User ID handled gracefully', async ({ browser }) => {
    const { context, page, loginPage } = await getCleanLoginPage(browser);
    await expect(loginPage.userIdInput).toBeVisible({ timeout: 10000 });

    await loginPage.userIdInput.fill('a'.repeat(1000));
    await loginPage.passwordInput.fill('pass@12323');
    await loginPage.selectDomain('dwarf.local');
    await loginPage.loginBtn.click();
    await page.waitForTimeout(3000);

    expect(page.url()).toContain('/login');
    console.log('[NEG-AUTH] ✅ Long User ID handled without crash');
    await context.close();
  });

  test('NEG-AUTH-05: Wrong password shows Invalid credentials', async ({ browser }) => {
    const { context, page, loginPage } = await getCleanLoginPage(browser);
    await expect(loginPage.userIdInput).toBeVisible({ timeout: 10000 });

    await loginPage.userIdInput.fill('dwarfsusr');
    await loginPage.passwordInput.fill('WRONG-PASSWORD');
    await loginPage.selectDomain('dwarf.local');
    await loginPage.loginBtn.click();
    await page.waitForTimeout(3000);

    expect(page.url()).toContain('/login');
    const bodyText = await page.locator('body').innerText();
    expect(/invalid credentials/i.test(bodyText)).toBe(true);
    console.log('[NEG-AUTH] ✅ Wrong password shows correct error');
    await context.close();
  });
});

// ============================================================
// TIER 2: Search & Filter Injection (Authenticated)
// ============================================================
test.describe('Tier 2: Search & Filter Injection @superadmin', () => {
  let reports: ReportsPage;
  test.beforeEach(async ({ page }) => { reports = new ReportsPage(page); });
  test.afterEach(async ({ page }, testInfo) => { await captureDefect(page, testInfo); });

  test('NEG-SEARCH-01: SQL Injection in Report Search returns 0 or safe results', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.searchInput.fill("' OR 1=1 --");
    await reports.page.waitForTimeout(2000);
    const bodyText = await reports.getBodyText();
    expect(bodyText).not.toContain('SQL');
    expect(bodyText).not.toContain('syntax error');
    console.log('[NEG-SEARCH] ✅ SQLi in search handled safely');
  });

  test('NEG-SEARCH-02: XSS payload in Report Search is sanitized', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.searchInput.fill('<script>alert(1)</script>');
    await reports.page.waitForTimeout(2000);
    const bodyText = await reports.getBodyText();
    expect(bodyText).not.toContain('<script>');
    expect(bodyText).not.toContain('alert(1)');
    console.log('[NEG-SEARCH] ✅ XSS in search sanitized');
  });

  test('NEG-SEARCH-03: Special characters in Search handled', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.searchInput.fill('@#$%^&*()_+{}|:"<>?');
    await reports.page.waitForTimeout(2000);
    const bodyText = await reports.getBodyText();
    expect(bodyText).not.toContain('exception');
    console.log('[NEG-SEARCH] ✅ Special chars handled');
  });

  test('NEG-SEARCH-04: Very long search string handled', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.searchInput.fill('a'.repeat(500));
    await reports.page.waitForTimeout(2000);
    const bodyText = await reports.getBodyText();
    expect(bodyText).not.toContain('exception');
    console.log('[NEG-SEARCH] ✅ Long search string handled');
  });

  test('NEG-SEARCH-05: Unicode/Emoji search handled', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.searchInput.fill('你好世界 🌍🚀');
    await reports.page.waitForTimeout(2000);
    const bodyText = await reports.getBodyText();
    expect(bodyText).not.toContain('exception');
    console.log('[NEG-SEARCH] ✅ Unicode search handled');
  });
});

// ============================================================
// TIER 3: Date & Boundary Edge Cases
// ============================================================
test.describe('Tier 3: Date & Boundary Edge Cases @superadmin', () => {
  let reports: ReportsPage;
  test.beforeEach(async ({ page }) => { reports = new ReportsPage(page); });
  test.afterEach(async ({ page }, testInfo) => { await captureDefect(page, testInfo); });

  test('NEG-DATE-01: Future date range shows 0 records safely', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.fromDateInput.fill('2030-01-01');
    await reports.page.waitForTimeout(1000);
    await reports.toDateInput.fill('2030-12-31');
    await reports.page.waitForTimeout(2000);
    expect(await reports.getRecordCountNumber()).toBe(0);
    console.log('[NEG-DATE] ✅ Future dates return 0 records');
  });

  test('NEG-DATE-02: Very old date range shows 0 records safely', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.fromDateInput.fill('2000-01-01');
    await reports.page.waitForTimeout(1000);
    await reports.toDateInput.fill('2000-12-31');
    await reports.page.waitForTimeout(2000);
    expect(await reports.getRecordCountNumber()).toBe(0);
    console.log('[NEG-DATE] ✅ Old dates return 0 records');
  });

  test('NEG-DATE-03: Inverted date range (From > To) handled', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.fromDateInput.fill('2026-12-09');
    await reports.page.waitForTimeout(1000);
    await reports.toDateInput.fill('2026-11-01');
    await reports.page.waitForTimeout(2000);
    const bodyText = await reports.getBodyText();
    expect(bodyText).not.toContain('exception');
    console.log('[NEG-DATE] ✅ Inverted dates handled without crash');
  });

  test('NEG-DATE-04: Single day date range works', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.fromDateInput.fill('2026-12-09');
    await reports.page.waitForTimeout(1000);
    await reports.toDateInput.fill('2026-12-09');
    await reports.page.waitForTimeout(2000);
    expect(await reports.getBodyText()).not.toContain('exception');
    console.log('[NEG-DATE] ✅ Single day range works');
  });
});

// ============================================================
// TIER 4: Export & Empty State Edge Cases
// ============================================================
test.describe('Tier 4: Export & Empty State Edge Cases @superadmin', () => {
  let reports: ReportsPage;
  test.beforeEach(async ({ page }) => { reports = new ReportsPage(page); });
  test.afterEach(async ({ page }, testInfo) => { await captureDefect(page, testInfo); });

  test('NEG-EXPORT-01: Export button visible on empty report (0 records)', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.fromDateInput.fill('2030-01-01');
    await reports.page.waitForTimeout(1000);
    await reports.toDateInput.fill('2030-12-31');
    await reports.page.waitForTimeout(2000);
    expect(await reports.getRecordCountNumber()).toBe(0);
    expect(await reports.exportBtn.isVisible({ timeout: 3000 }).catch(() => false)).toBe(true);
    console.log('[NEG-EXPORT] ✅ Export button visible on 0-record report');
  });

  test('NEG-EXPORT-02: Chart view shows empty state gracefully', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.fromDateInput.fill('2030-01-01');
    await reports.page.waitForTimeout(1000);
    await reports.toDateInput.fill('2030-12-31');
    await reports.page.waitForTimeout(2000);
    expect(await reports.getBodyText()).toContain('0 records');
    console.log('[NEG-EXPORT] ✅ Empty state displayed gracefully');
  });
});

// ============================================================
// TIER 5: RBAC & Direct URL Attacks
// ============================================================
test.describe('Tier 5: RBAC & Direct URL Attacks @superadmin', () => {

  test('NEG-RBAC-01: Org Admin blocked from System reports via direct URL', async ({ browser }) => {
    const context = await browser.newContext({ storageState: '.auth/org-user.json' });
    const page = await context.newPage();
    await page.goto('/reports/system/config-changes', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);
    expect(page.url()).not.toContain('/reports/system');
    console.log('[NEG-RBAC] ✅ Org Admin blocked from System reports');
    await context.close();
  });

  test('NEG-RBAC-02: Org Admin blocked from License reports via direct URL', async ({ browser }) => {
    const context = await browser.newContext({ storageState: '.auth/org-user.json' });
    const page = await context.newPage();
    await page.goto('/reports/license/summary', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);
    expect(page.url()).not.toContain('/reports/license');
    console.log('[NEG-RBAC] ✅ Org Admin blocked from License reports');
    await context.close();
  });

  test('NEG-RBAC-03: Org Admin blocked from Security reports via direct URL', async ({ browser }) => {
    const context = await browser.newContext({ storageState: '.auth/org-user.json' });
    const page = await context.newPage();
    await page.goto('/reports/security/logins', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);
    expect(page.url()).not.toContain('/reports/security');
    console.log('[NEG-RBAC] ✅ Org Admin blocked from Security reports');
    await context.close();
  });

  test('NEG-RBAC-04: Non-existent report URL handled gracefully', async ({ page }) => {
    await page.goto('/reports/nonexistent-report-xyz', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);
    expect((await page.locator('body').innerText()).length).toBeGreaterThan(0);
    console.log('[NEG-RBAC] ✅ Non-existent URL handled gracefully');
  });
});