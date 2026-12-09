import { test, expect } from '@playwright/test';
import { EndpointHealthPage } from '../../pages/endpoint-health.page';
import { captureDefect } from '../../utils/defect-capture';

test.describe('Endpoint Health @superadmin', () => {
  let eh: EndpointHealthPage;

  test.beforeEach(async ({ page }) => {
    eh = new EndpointHealthPage(page);
    await eh.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  test('TC-EH-001: Verify Endpoint Health page loads', async () => {
    await expect(eh.pageTitle).toBeVisible();
    await expect(eh.pageTitle).toHaveText('Endpoint Health');
    console.log('[EH-001] ✅ Endpoint Health page loads');
  });

  test('TC-EH-002: Verify health section displays with endpoint count', async () => {
    await expect(eh.healthSection).toBeVisible();
    const bodyText = await eh.getBodyText();
    expect(bodyText).toContain('endpoint');
    expect(bodyText).toContain('tampered');
    console.log('[EH-002] ✅ Health section displays with endpoint count');
  });

  test('TC-EH-003: Verify endpoint table displays with correct columns', async () => {
    const bodyText = await eh.getBodyText();
    expect(bodyText).toContain('HOSTNAME');
    expect(bodyText).toContain('ORGANIZATION');
    expect(bodyText).toContain('GROUP');
    expect(bodyText).toContain('INTEGRITY');
    expect(bodyText).toContain('EVENTS (7D)');
    expect(bodyText).toContain('LAST EVENT');
    console.log('[EH-003] ✅ Endpoint table displays with correct columns');
  });

  test('TC-EH-004: Verify endpoint data displays', async () => {
    const isVisible = await eh.isEndpointVisible('DESKTOP-6MK8ABE');
    expect(isVisible).toBe(true);

    const bodyText = await eh.getBodyText();
    expect(bodyText).toContain('Center-Square');
    expect(bodyText).toContain('Tester');
    console.log('[EH-004] ✅ Endpoint data displays');
  });

  test('TC-EH-005: Verify integrity status shows CLEAN', async () => {
    const bodyText = await eh.getBodyText();
    expect(bodyText).toContain('CLEAN');
    console.log('[EH-005] ✅ Integrity status shows CLEAN');
  });

  test('TC-EH-006: Verify search endpoints filters list', async () => {
    await eh.searchEndpoints('DESKTOP-6MK8ABE');
    const isVisible = await eh.isEndpointVisible('DESKTOP-6MK8ABE');
    expect(isVisible).toBe(true);
    console.log('[EH-006] ✅ Search endpoints filters list');
  });

  test('TC-EH-007: Verify search with nonexistent endpoint shows no results', async () => {
    await eh.searchEndpoints('nonexistent-endpoint-xyz');
    const isVisible = await eh.isEndpointVisible('nonexistent-endpoint-xyz');
    expect(isVisible).toBe(false);
    console.log('[EH-007] ✅ Search with nonexistent endpoint shows no results');
  });

  test('TC-EH-008: Verify Refresh button is visible and clickable', async () => {
    await expect(eh.refreshBtn).toBeVisible();
    await eh.clickRefresh();
    console.log('[EH-008] ✅ Refresh button is visible and clickable');
  });

  test('TC-EH-009: Verify Fullscreen button is visible and clickable', async () => {
    await expect(eh.fullscreenBtn).toBeVisible();
    await eh.clickFullscreen();
    console.log('[EH-009] ✅ Fullscreen button is visible and clickable');
  });

  test('TC-EH-010: Verify View watchdog events button is visible for endpoint', async () => {
    const watchdogBtn = await eh.getWatchdogBtn('DESKTOP-6MK8ABE');
    await expect(watchdogBtn).toBeVisible({ timeout: 5000 });
    console.log('[EH-010] ✅ View watchdog events button is visible');
  });

  test('TC-EH-011: Verify events (7d) column displays', async () => {
    const bodyText = await eh.getBodyText();
    // Should contain a number for events count
    expect(bodyText).toMatch(/\d+\s*$/m);
    console.log('[EH-011] ✅ Events (7d) column displays');
  });

  test('TC-EH-012: Verify last event column displays', async () => {
    const bodyText = await eh.getBodyText();
    // Last event may show "—" if no events
    expect(bodyText).toContain('—');
    console.log('[EH-012] ✅ Last event column displays');
  });

  test('TC-EH-013: Verify Endpoint Health accessible only to Super Admin', async ({ browser }) => {
    const orgAuthPath = '.auth/org-user.json';
    const context = await browser.newContext({ storageState: orgAuthPath });
    const page = await context.newPage();
    const orgEh = new EndpointHealthPage(page);

    await orgEh.goto();
    const url = await page.url();

    // Org Admin should be redirected away from /endpoint-health
    expect(url).not.toContain('/endpoint-health');
    console.log(`[EH-013] Org Admin redirected to: ${url}`);
    console.log('[EH-013] ✅ Endpoint Health accessible only to Super Admin');

    await context.close();
  });
});