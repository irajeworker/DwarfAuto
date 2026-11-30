import { test, expect } from '@playwright/test';
import { AlertsPage } from '../../pages/admin-config/alerts.page';
import { captureDefect } from '../../utils/defect-capture';

test.describe('Alerts @superadmin', () => {
  let alerts: AlertsPage;

  test.beforeEach(async ({ page }) => {
    alerts = new AlertsPage(page);
    await alerts.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  test('TC-AL-001: Verify Alerts page loads with key elements', async () => {
    await expect(alerts.resetToDefaultsBtn).toBeVisible();
    await expect(alerts.endpointOfflineEmailToggle).toBeVisible();
    await expect(alerts.detailsForEndpointOfflineBtn).toBeVisible();
    await expect(alerts.extraEmailInput).toBeVisible();
    await expect(alerts.addEmailBtn).toBeVisible();
    await expect(alerts.saveChangesBtn).toBeVisible();
  });

  test('TC-AL-002: Verify toggling an alert channel enables Save Changes', async () => {
    await alerts.toggleEndpointOfflineEmail();
    await expect(alerts.saveChangesBtn).toBeEnabled();
  });

  test('TC-AL-003: Verify expanding details and changing value enables Save Changes', async () => {
    await alerts.expandEndpointOfflineDetails();
    await alerts.fillOfflineMinutes('30');
    await expect(alerts.saveChangesBtn).toBeEnabled();
  });

  test('TC-AL-004: Verify adding an extra email recipient enables Save Changes', async () => {
    await alerts.addExtraEmail('test-alerts@example.com');
    await expect(alerts.saveChangesBtn).toBeEnabled();
  });

  // 🛡️ FIX: Use the robust saveChanges() method instead of a broad regex that matches UI text
  test('TC-AL-005: Verify saving alert changes completes successfully', async () => {
    // Make a change first
    await alerts.toggleEndpointOfflineEmail();
    await expect(alerts.saveChangesBtn).toBeEnabled();

    // Save using the base class method
    const result = await alerts.saveChanges();
    
    // Assert success
    expect(result.success).toBe(true);
    
    // Verify button returns to disabled state
    await expect(alerts.saveChangesBtn).toBeDisabled({ timeout: 5000 });
  });

  test('TC-AL-006: Verify Reset to defaults works without confirmation', async () => {
    // Make a change first
    await alerts.toggleEndpointOfflineEmail();
    await expect(alerts.saveChangesBtn).toBeEnabled();

    // Click reset (no confirmation modal should appear)
    await alerts.clickResetToDefaults();
    
    // Verify the page is still interactive and the reset button is still visible
    await expect(alerts.resetToDefaultsBtn).toBeVisible({ timeout: 5000 });
    await expect(alerts.saveChangesBtn).toBeVisible({ timeout: 5000 });
  });
});