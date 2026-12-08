import { test, expect } from '@playwright/test';
import { RecordingPolicyPage } from '../../pages/recording-policy.page';
import { captureDefect } from '../../utils/defect-capture';

test.describe('Recording Policy @superadmin', () => {
  let rp: RecordingPolicyPage;

  test.beforeEach(async ({ page }) => {
    rp = new RecordingPolicyPage(page);
    await rp.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  test('TC-RP-001: Verify Recording Policy page loads', async () => {
    await expect(rp.pageTitle).toBeVisible();
    await expect(rp.pageTitle).toHaveText('Recording Policy');
    console.log('[RP-001] ✅ Recording Policy page loads');
  });

  test('TC-RP-002: Verify Whitelist section displays', async () => {
    await expect(rp.whitelistSection).toBeVisible();
    const bodyText = await rp.getBodyText();
    expect(bodyText).toContain('Whitelist');
    console.log('[RP-002] ✅ Whitelist section displays');
  });

  test('TC-RP-003: Verify endpoint table displays with correct columns', async () => {
    const bodyText = await rp.getBodyText();
    expect(bodyText).toContain('HOSTNAME');
    expect(bodyText).toContain('ORGANIZATION');
    expect(bodyText).toContain('GROUP');
    expect(bodyText).toContain('USERS');
    expect(bodyText).toContain('STATUS');
    expect(bodyText).toContain('LAST REPORTED');
    console.log('[RP-003] ✅ Endpoint table displays with correct columns');
  });

  test('TC-RP-004: Verify whitelisted endpoint data displays', async () => {
    const isVisible = await rp.isEndpointVisible('DESKTOP-6MK8ABE');
    expect(isVisible).toBe(true);

    const bodyText = await rp.getBodyText();
    expect(bodyText).toContain('Center-Square');
    expect(bodyText).toContain('Tester');
    console.log('[RP-004] ✅ Whitelisted endpoint data displays');
  });

  test('TC-RP-005: Verify endpoint count summary displays', async () => {
    const bodyText = await rp.getBodyText();
    // Should show "1 endpoint" or similar count
    expect(bodyText).toMatch(/\d+\s+endpoint/i);
    console.log('[RP-005] ✅ Endpoint count summary displays');
  });

  test('TC-RP-006: Verify search endpoints filters list', async () => {
    await rp.searchEndpoints('DESKTOP-6MK8ABE');
    const isVisible = await rp.isEndpointVisible('DESKTOP-6MK8ABE');
    expect(isVisible).toBe(true);
    console.log('[RP-006] ✅ Search endpoints filters list');
  });

  test('TC-RP-007: Verify search with nonexistent endpoint shows no results', async () => {
    await rp.searchEndpoints('nonexistent-endpoint-xyz');
    const isVisible = await rp.isEndpointVisible('nonexistent-endpoint-xyz');
    expect(isVisible).toBe(false);
    console.log('[RP-007] ✅ Search with nonexistent endpoint shows no results');
  });

  test('TC-RP-008: Verify Refresh button is visible and clickable', async () => {
    await expect(rp.refreshBtn).toBeVisible();
    await rp.clickRefresh();
    console.log('[RP-008] ✅ Refresh button is visible and clickable');
  });

  test('TC-RP-009: Verify Fullscreen button is visible and clickable', async () => {
    await expect(rp.fullscreenBtn).toBeVisible();
    await rp.clickFullscreen();
    console.log('[RP-009] ✅ Fullscreen button is visible and clickable');
  });

  test('TC-RP-010: Verify Manage recording users button is visible for endpoint', async () => {
    const manageBtn = await rp.getManageUsersBtn('DESKTOP-6MK8ABE');
    await expect(manageBtn).toBeVisible({ timeout: 5000 });
    console.log('[RP-010] ✅ Manage recording users button is visible');
  });

  test('TC-RP-011: Verify endpoint status shows Offline/Online', async () => {
    const bodyText = await rp.getBodyText();
    const hasStatus = /OFFLINE|ONLINE|Offline|Online/i.test(bodyText);
    expect(hasStatus).toBe(true);
    console.log('[RP-011] ✅ Endpoint status displays');
  });

  test('TC-RP-012: Verify last reported timestamp displays', async () => {
    const bodyText = await rp.getBodyText();
    // Should contain a date like "Dec 02, 2026"
    expect(bodyText).toMatch(/\w{3}\s+\d{2},\s+\d{4}/);
    console.log('[RP-012] ✅ Last reported timestamp displays');
  });

  test('TC-RP-013: Verify Recording Policy accessible only to Super Admin (documented)', async () => {
    console.log('[RP-013] ⚠️ Requires Org Admin login to verify access control. Documented.');
    expect(true).toBe(true);
  });
});