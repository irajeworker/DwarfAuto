import { test, expect } from '@playwright/test';
import { VodConfigurationPage } from '../../pages/admin-config/vod-configuration.page';
import { captureDefect } from '../../utils/defect-capture';

test.describe('VOD Configuration @superadmin', () => {
  let vod: VodConfigurationPage;

  const uniquePath = () => `\\\\TEST-${Date.now()}\\\\Rec`;

  test.beforeEach(async ({ page }) => {
    vod = new VodConfigurationPage(page);
    await vod.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  test('TC-VOD-001: Verify VOD Configuration page loads with key elements', async () => {
    await expect(vod.localDriveOption).toBeVisible();
    await expect(vod.networkShareOption).toBeVisible();
    await expect(vod.recordingsRootPath).toBeVisible();
    await expect(vod.testConnectionBtn).toBeVisible();
    await expect(vod.downloadLimitsHeading).toBeVisible();
    await expect(vod.globalCreditsInput).toBeVisible();
    await expect(vod.userCreditsHeading).toBeVisible();
    await expect(vod.saveChangesBtn).toBeVisible();
  });

  test('TC-VOD-002: Verify storage mode toggles fields; download limits stay visible in both modes', async () => {
    await expect(vod.networkUsername).toBeVisible();
    await expect(vod.networkPassword).toBeVisible();

    await vod.selectLocalDrive();
    await expect(vod.networkUsername).toBeHidden();
    await expect(vod.networkPassword).toBeHidden();

    await expect(vod.downloadLimitsHeading).toBeVisible();
    await expect(vod.globalCreditsInput).toBeVisible();

    await vod.selectNetworkShare();
    await expect(vod.networkUsername).toBeVisible();
    await expect(vod.networkPassword).toBeVisible();
  });

  test('TC-VOD-003: Verify Test connection button is clickable', async () => {
    await vod.fillRecordingsPath(uniquePath());
    await vod.clickTestConnection();
    await expect(vod.testConnectionBtn).toBeVisible();
  });

  test('TC-VOD-004: Verify toggling Download Limits enables Save Changes', async () => {
    await vod.toggleDownloadLimits();
    await expect(vod.saveChangesBtn).toBeEnabled();
  });

  test('TC-VOD-005: Verify saving VOD configuration completes successfully', async () => {
    await vod.fillRecordingsPath(uniquePath());
    await expect(vod.saveChangesBtn).toBeEnabled();

    const result = await vod.saveChanges();
    expect(result.success).toBe(true);
    await expect(vod.saveChangesBtn).toBeDisabled({ timeout: 5000 });
  });

  test('TC-VOD-006: Verify per-user download exception row is operable', async () => {
    await vod.searchUser('asss');

    await expect(vod.rowSetBtn('asss')).toBeVisible({ timeout: 10000 });
    await expect(vod.rowSaveBtn('asss')).toBeVisible();

    await vod.rowExceptionInput('asss').fill('10');
    await vod.rowSaveBtn('asss').click();
    await vod.page.waitForTimeout(800);

    await expect(vod.saveChangesBtn).toBeVisible();
  });
});