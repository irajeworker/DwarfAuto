import { Page, Locator, expect } from '@playwright/test';
import { AdminConfigBasePage } from './admin-config-base.page';

export class AlertsPage extends AdminConfigBasePage {
  readonly resetToDefaultsBtn: Locator;
  readonly endpointOfflineEmailToggle: Locator;
  readonly detailsForEndpointOfflineBtn: Locator;
  readonly offlineMinutesInput: Locator;
  readonly extraEmailInput: Locator;
  readonly addEmailBtn: Locator;
  readonly superAdminsChip: Locator;
  readonly orgAdminsChip: Locator;

  constructor(page: Page) {
    super(page);
    this.resetToDefaultsBtn = page.getByText('Reset to defaults', { exact: true });
    
    // Specific alert toggles (from UI map)
    this.endpointOfflineEmailToggle = page.getByLabel('Endpoint offline: email');
    this.detailsForEndpointOfflineBtn = page.getByLabel('Details for Endpoint offline');
    
    // Expanded details input (e.g., "No heartbeat for [15] minutes")
    this.offlineMinutesInput = page.locator('input[type="number"]').first(); // Fallback, will target specifically when expanded
    
    // Recipients section
    this.extraEmailInput = page.getByPlaceholder('name@company.com');
    this.addEmailBtn = page.getByText('Add', { exact: true });
    
    // Audience chips
    this.superAdminsChip = page.getByText('Super admins', { exact: true });
    this.orgAdminsChip = page.getByText('Org admins', { exact: true });
  }

  async goto() {
    await this.gotoSubModule('Alerts');
    await expect(this.resetToDefaultsBtn).toBeVisible({ timeout: 10000 });
  }

  async toggleEndpointOfflineEmail() {
    await this.endpointOfflineEmailToggle.click();
    await this.page.waitForTimeout(300);
  }

  async expandEndpointOfflineDetails() {
    await this.detailsForEndpointOfflineBtn.click();
    await this.page.waitForTimeout(500);
  }

  async fillOfflineMinutes(minutes: string) {
    // When expanded, the input for minutes appears. We target it by its proximity or type.
    const minutesInput = this.page.locator('input[type="number"]').first();
    await minutesInput.fill(minutes);
    await minutesInput.press('Tab'); // Trigger change
    await this.page.waitForTimeout(300);
  }

  async addExtraEmail(email: string) {
    await this.extraEmailInput.fill(email);
    await this.addEmailBtn.click();
    await this.page.waitForTimeout(500);
  }

  async clickResetToDefaults() {
    await this.resetToDefaultsBtn.click();
    await this.page.waitForTimeout(500);
  }
}