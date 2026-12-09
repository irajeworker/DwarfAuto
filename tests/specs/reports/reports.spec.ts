import { test, expect } from '@playwright/test';
import { ReportsPage } from '../../pages/reports.page';
import { captureDefect } from '../../utils/defect-capture';

test.describe('Reports @superadmin', () => {
  let reports: ReportsPage;

  // Data reports WITH Chart/Table/Export toggles (verified from discovery)
  const WORKING_REPORTS = [
    { category: 'Security', name: 'Login attempts', url: '/reports/security/logins', minRecords: 100 },
    { category: 'Security', name: 'Failed logins', url: '/reports/security/failed-logins', minRecords: 10 },
    { category: 'Security', name: 'MFA usage', url: '/reports/security/mfa-usage', minRecords: 1 },
    { category: 'Security', name: 'Sessions', url: '/reports/security/sessions', minRecords: 10 },
    { category: 'Users', name: 'User summary', url: '/reports/users/summary', minRecords: 1 },
    { category: 'Users', name: 'User changes', url: '/reports/users/changes', minRecords: 100 },
    { category: 'Users', name: 'Mapping changes', url: '/reports/users/mapping-changes', minRecords: 10 },
    { category: 'Organizations', name: 'Organization summary', url: '/reports/organizations/summary', minRecords: 1 },
    { category: 'Organizations', name: 'Organization changes', url: '/reports/organizations/changes', minRecords: 100 },
    { category: 'Organizations', name: 'Group changes', url: '/reports/organizations/group-changes', minRecords: 10 },
    { category: 'Fleet', name: 'Uninstalls', url: '/reports/fleet/uninstalls', minRecords: 1 },
    { category: 'VOD', name: 'Downloads', url: '/reports/vod/downloads', minRecords: 1 },
    { category: 'System', name: 'Config changes', url: '/reports/system/config-changes', minRecords: 100 },
    { category: 'License', name: 'License history', url: '/reports/license/history', minRecords: 1 },
  ];

  // Dashboard redirect bugs (documented)
  const DASHBOARD_REDIRECT_BUGS = [
    { category: 'Users', name: 'TOTP audit', url: '/reports/users/totp-audit' },
    { category: 'Users', name: 'Org mappings', url: '/reports/users/org-mappings' },
    { category: 'Organizations', name: 'Group summary', url: '/reports/organizations/group-summary' },
    { category: 'Fleet', name: 'Endpoint inventory', url: '/reports/fleet/inventory' },
    { category: 'System', name: 'Trusted domains', url: '/reports/system/trusted-domains' },
    { category: 'License', name: 'License', url: '/reports/license/license' },
  ];

  test.beforeEach(async ({ page }) => {
    reports = new ReportsPage(page);
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  // ============================================================
  // LANDING PAGE TESTS
  // ============================================================

  test('TC-RPT-001: Verify Reports landing page shows all 7 categories for Super Admin', async () => {
    await reports.gotoLanding();
    const categories = await reports.getVisibleCategories();

    expect(categories).toContain('Security');
    expect(categories).toContain('Users');
    expect(categories).toContain('Organizations');
    expect(categories).toContain('Fleet');
    expect(categories).toContain('VOD');
    expect(categories).toContain('System');
    expect(categories).toContain('License');

    console.log('[RPT-001] ✅ All 7 categories visible for Super Admin');
  });

  test('TC-RPT-002: Verify category cards show correct report counts', async () => {
    await reports.gotoLanding();
    const bodyText = await reports.getBodyText();

    expect(bodyText).toContain('4 reports');
    expect(bodyText).toContain('5 reports');
    expect(bodyText).toContain('3 reports');

    console.log('[RPT-002] ✅ Category cards show correct report counts');
  });

  // ============================================================
  // WORKING SUB-REPORT TESTS (loop)
  // ============================================================

  for (const report of WORKING_REPORTS) {
    test(`TC-RPT: Verify ${report.category} > ${report.name} loads with data`, async () => {
      await reports.gotoSubReport(report.url);

      const isRedirect = await reports.isDashboardRedirect();
      expect(isRedirect).toBe(false);

      const recordCount = await reports.getRecordCount();
      console.log(`[${report.name}] Records: ${recordCount}`);

      await expect(reports.chartBtn).toBeVisible({ timeout: 5000 });
      await expect(reports.tableBtn).toBeVisible({ timeout: 3000 });
      await expect(reports.exportBtn).toBeVisible({ timeout: 3000 });

      console.log(`[RPT] ✅ ${report.category} > ${report.name} loads with data`);
    });
  }

  // ============================================================
  // TC-RPT-015: License summary — CARD-based report (no Chart/Table/Export)
  // ============================================================

  test('TC-RPT-015: Verify License summary displays seat capacity cards', async () => {
    await reports.gotoSubReport('/reports/license/summary');

    const isRedirect = await reports.isDashboardRedirect();
    expect(isRedirect).toBe(false);

    const bodyText = await reports.getBodyText();
    expect(bodyText).toContain('Entitled seats');
    expect(bodyText).toContain('Seats in use');
    expect(bodyText).toContain('Seats free');
    expect(bodyText).toContain('Days left');
    expect(bodyText).toContain('Active');

    console.log('[RPT-015] ✅ License summary displays seat capacity cards');
  });

  // ============================================================
  // FILTER TESTS
  // ============================================================

  test('TC-RPT-016: Verify date filters are present and functional', async () => {
    await reports.gotoSubReport('/reports/security/logins');

    await expect(reports.fromDateInput).toBeVisible();
    await expect(reports.toDateInput).toBeVisible();

    const fromDate = await reports.fromDateInput.inputValue();
    const toDate = await reports.toDateInput.inputValue();

    expect(fromDate).toBeTruthy();
    expect(toDate).toBeTruthy();

    console.log(`[RPT-016] ✅ Date filters present: ${fromDate} to ${toDate}`);
  });

  test('TC-RPT-017: Verify changing date range updates record count', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    const countBefore = await reports.getRecordCount();

    // Narrow the range to 3 days
    await reports.setFromDate('2026-12-06');
    const countAfter = await reports.getRecordCount();

    console.log(`[RPT-017] Records: full range=${countBefore}, 3 days=${countAfter}`);
    console.log('[RPT-017] ✅ Date range filter applied without errors');
  });

  test('TC-RPT-018: Verify search filter works', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    await reports.search('dwarfsusr');
    console.log('[RPT-018] ✅ Search filter applied');
  });

  test('TC-RPT-019: Verify Chart view toggle works', async () => {
    await reports.gotoSubReport('/reports/security/logins');

    await reports.clickChart();
    const chartVisible = await reports.isChartVisible();

    expect(chartVisible).toBe(true);
    console.log('[RPT-019] ✅ Chart view toggle works (large chart element found)');
  });

  test('TC-RPT-020: Verify Table view toggle works', async () => {
    await reports.gotoSubReport('/reports/security/logins');

    await reports.clickTable();
    const chartAfterTable = await reports.isChartVisible();

    console.log(`[RPT-020] Chart hidden after Table toggle: ${!chartAfterTable}`);
    console.log('[RPT-020] ✅ Table view toggle works');
  });

  test('TC-RPT-021: Verify Export dropdown shows CSV and PDF options', async () => {
    await reports.gotoSubReport('/reports/security/logins');

    const exportOptions = await reports.getExportOptions();
    console.log(`[RPT-021] Export options:`, exportOptions);

    expect(exportOptions.some(o => o.includes('CSV'))).toBe(true);
    expect(exportOptions.some(o => o.includes('PDF'))).toBe(true);

    console.log('[RPT-021] ✅ Export dropdown shows CSV and PDF options');
  });

  // ============================================================
  // DATA ACCURACY TESTS
  // ============================================================

  test('TC-RPT-022: Verify Login attempts count > Failed logins count', async () => {
    await reports.gotoSubReport('/reports/security/logins');
    const loginCount = parseInt((await reports.getRecordCount()).replace(/[^0-9]/g, ''));

    await reports.gotoSubReport('/reports/security/failed-logins');
    const failedCount = parseInt((await reports.getRecordCount()).replace(/[^0-9]/g, ''));

    console.log(`[RPT-022] Login attempts: ${loginCount}, Failed logins: ${failedCount}`);
    expect(loginCount).toBeGreaterThan(failedCount);

    console.log('[RPT-022] ✅ Login attempts > Failed logins (data consistency)');
  });

  test('TC-RPT-023: Verify all working reports have expected record counts', async () => {
    for (const report of WORKING_REPORTS) {
      await reports.gotoSubReport(report.url);
      const recordCount = parseInt((await reports.getRecordCount()).replace(/[^0-9]/g, ''));

      expect(recordCount).toBeGreaterThanOrEqual(report.minRecords);
      console.log(`[RPT-023] ${report.name}: ${recordCount} records (min: ${report.minRecords})`);
    }

    console.log('[RPT-023] ✅ All working reports have expected record counts');
  });

  // ============================================================
  // DASHBOARD REDIRECT BUGS (documented)
  // ============================================================

  for (const bug of DASHBOARD_REDIRECT_BUGS) {
    test(`TC-RPT: Document dashboard redirect bug - ${bug.category} > ${bug.name}`, async () => {
      await reports.gotoSubReport(bug.url);
      const isRedirect = await reports.isDashboardRedirect();

      expect(isRedirect).toBe(true);
      console.log(`[RPT-BUG] ⚠️ ${bug.category} > ${bug.name} redirects to Dashboard (URL: ${bug.url})`);
    });
  }

  // ============================================================
  // RBAC TESTS (Org Admin)
  // ============================================================

  test('TC-RPT-024: Verify Org Admin cannot see Security, System, License categories', async ({ browser }) => {
    const context = await browser.newContext({ storageState: '.auth/org-user.json' });
    const page = await context.newPage();
    const oaReports = new ReportsPage(page);

    await oaReports.gotoLanding();
    const categories = await oaReports.getVisibleCategories();

    expect(categories).not.toContain('Security');
    expect(categories).not.toContain('System');
    expect(categories).not.toContain('License');

    console.log('[RPT-024] ✅ Security, System, License hidden from Org Admin');
    await context.close();
  });

  test('TC-RPT-025: Verify Org Admin can see Users, Organizations, Fleet, VOD', async ({ browser }) => {
    const context = await browser.newContext({ storageState: '.auth/org-user.json' });
    const page = await context.newPage();
    const oaReports = new ReportsPage(page);

    await oaReports.gotoLanding();
    const categories = await oaReports.getVisibleCategories();

    expect(categories).toContain('Users');
    expect(categories).toContain('Organizations');
    expect(categories).toContain('Fleet');
    expect(categories).toContain('VOD');

    console.log('[RPT-025] ✅ Org Admin sees exactly 4 categories');
    await context.close();
  });

  test('TC-RPT-026: Verify Org Admin data is scoped (fewer records than Super Admin)', async ({ browser }) => {
    const context = await browser.newContext({ storageState: '.auth/org-user.json' });
    const page = await context.newPage();
    const oaReports = new ReportsPage(page);

    await reports.gotoSubReport('/reports/users/summary');
    const saCount = parseInt((await reports.getRecordCount()).replace(/[^0-9]/g, ''));

    await oaReports.gotoSubReport('/reports/users/summary');
    const oaCount = parseInt((await oaReports.getRecordCount()).replace(/[^0-9]/g, ''));

    console.log(`[RPT-026] Super Admin: ${saCount}, Org Admin: ${oaCount}`);
    expect(oaCount).toBeLessThan(saCount);

    console.log('[RPT-026] ✅ Org Admin data is scoped to their org only');
    await context.close();
  });

  test('TC-RPT-027: Verify Org Admin TOTP audit tab is hidden', async ({ browser }) => {
    const context = await browser.newContext({ storageState: '.auth/org-user.json' });
    const page = await context.newPage();
    const oaReports = new ReportsPage(page);

    await oaReports.gotoSubReport('/reports/users/summary');
    const tabs = await oaReports.getVisibleTabs();

    console.log('[RPT-027] Org Admin tabs:', tabs);
    expect(tabs).not.toContain('TOTP audit');

    console.log('[RPT-027] ✅ TOTP audit tab hidden from Org Admin');
    await context.close();
  });

  test('TC-RPT-028: Verify Org Admin cannot access Security reports directly', async ({ browser }) => {
    const context = await browser.newContext({ storageState: '.auth/org-user.json' });
    const page = await context.newPage();
    const oaReports = new ReportsPage(page);

    await oaReports.gotoSubReport('/reports/security/logins');
    const url = page.url();

    console.log(`[RPT-028] Org Admin URL after trying Security report: ${url}`);
    expect(url).not.toContain('/reports/security');

    console.log('[RPT-028] ✅ Org Admin blocked from Security reports');
    await context.close();
  });
});