import { test, expect } from '@playwright/test';
import { BcpPage } from '../../pages/admin-config/bcp.page';
import { captureDefect } from '../../utils/defect-capture';

test.describe('BCP @superadmin', () => {
  let bcp: BcpPage;

  const uniqueEmail = () => `bcp-${Date.now()}@test.local`;

  test.beforeEach(async ({ page }) => {
    bcp = new BcpPage(page);
    await bcp.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  test('TC-BCP-001: Verify BCP settings page loads with key elements', async () => {
    await expect(bcp.backupsHeading).toBeVisible();
    await expect(bcp.nightlyToggle).toBeVisible();
    await expect(bcp.downloadBtn).toBeVisible();
    await expect(bcp.sendBtn).toBeVisible();
    await expect(bcp.emailHeading).toBeVisible();
    await expect(bcp.driveHeading).toBeVisible();
    await expect(bcp.saveChangesBtn).toBeVisible();
  });

  test('TC-BCP-002: Verify nightly toggle is clickable and enables Save', async () => {
    await bcp.toggleNightly();
    await expect(bcp.saveChangesBtn).toBeEnabled();
  });

  test('TC-BCP-003: Verify Download backup now button is clickable', async () => {
    await bcp.clickDownload();
    await expect(bcp.downloadBtn).toBeVisible();
  });

  test('TC-BCP-004: Verify Send now button is clickable', async () => {
    await bcp.clickSend();
    await expect(bcp.sendBtn).toBeVisible();
  });

  test('TC-BCP-005: Verify email toggle is clickable', async () => {
    await bcp.toggleEmail();
    await expect(bcp.saveChangesBtn).toBeEnabled();
  });

  test('TC-BCP-006: Verify "Enter or comma to add" chip accepts a recipient', async () => {
    const email = uniqueEmail();
    await bcp.addRecipient(email);
    await expect(bcp.page.getByText(email, { exact: false }).first()).toBeVisible({ timeout: 5000 });
  });

  test('TC-BCP-007: Verify saving BCP configuration completes successfully', async () => {
    await bcp.toggleNightly();
    await expect(bcp.saveChangesBtn).toBeEnabled();

    const result = await bcp.saveChanges();
    expect(result.success).toBe(true);
    await expect(bcp.saveChangesBtn).toBeDisabled({ timeout: 5000 });
  });
});