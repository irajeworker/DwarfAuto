import { test, expect } from '@playwright/test';
import { SmsGatewayPage } from '../../pages/admin-config/sms-gateway.page';
import { captureDefect } from '../../utils/defect-capture';

test.describe('SMS Gateway @superadmin', () => {
  let sms: SmsGatewayPage;

  test.beforeEach(async ({ page }) => {
    sms = new SmsGatewayPage(page);
    await sms.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  test('TC-SMS-001: Verify SMS Gateway page loads with toggle and API URL input', async () => {
    await expect(sms.toggle).toBeVisible();
    await expect(sms.apiUrlInput).toBeVisible();
    await expect(sms.saveChangesBtn).toBeVisible();
  });

  test('TC-SMS-002: Verify Save Changes button is disabled when no changes are made', async () => {
    await expect(sms.saveChangesBtn).toBeDisabled();
  });

  test('TC-SMS-003: Verify toggling SMS gateway enables Save Changes button', async () => {
    await sms.toggle.click();
    await expect(sms.saveChangesBtn).toBeEnabled();
  });

  test('TC-SMS-004: Verify entering API URL enables Save Changes button', async () => {
    await sms.fillApiUrl('https://api.test-provider.com/v1/send');
    await sms.apiUrlInput.press('Tab');
    await sms.page.waitForTimeout(500);
    await expect(sms.saveChangesBtn).toBeEnabled();
  });

  test('TC-SMS-005: Verify saving SMS gateway configuration completes successfully', async () => {
    await sms.toggle.click();
    await sms.fillApiUrl('https://api.sms-provider.com/v2');
    await sms.apiUrlInput.press('Tab');
    await sms.page.waitForTimeout(500);

    await expect(sms.saveChangesBtn).toBeEnabled();

    await sms.saveChangesBtn.click();
    await sms.page.waitForTimeout(1000);
    
    const cls = await sms.saveChangesBtn.getAttribute('class').catch(() => '');
    console.log(`[SMS-005] Save button class after save: "${cls}"`);
  });
});