import { Page, Locator, expect } from '@playwright/test';

export class SmsGatewayPage {
  readonly page: Page;
  readonly toggle: Locator;
  readonly apiUrlInput: Locator;
  readonly saveChangesBtn: Locator;
  readonly allModulesBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    // Selectors verified from ui-map-superadmin-deep.md for /config/sms-gateway
    this.toggle = page.getByLabel('Toggle SMS gateway');
    this.apiUrlInput = page.getByPlaceholder('https://api.provider.com/send?user=X&pass=Y&to={phone}&text={code}');
    this.saveChangesBtn = page.getByRole('button', { name: 'Save Changes', exact: true });
    this.allModulesBtn = page.getByRole('button', { name: 'All Modules', exact: true });
  }

  async goto() {
    await this.page.goto('/config/sms-gateway');
    await this.page.waitForLoadState('domcontentloaded');
    // Verify we are on the correct page by checking the toggle is visible
    await expect(this.toggle).toBeVisible({ timeout: 10000 });
  }

  async isToggleOn(): Promise<boolean> {
    // The toggle gets an 'on' class when active, based on standard UI patterns
    const className = await this.toggle.getAttribute('class');
    return className?.includes('on') ?? false;
  }

  async toggleSmsGateway() {
    await this.toggle.click();
    await this.page.waitForTimeout(300);
  }

  async fillApiUrl(url: string) {
    await this.apiUrlInput.fill(url);
    await this.page.waitForTimeout(300);
  }

  async isSaveEnabled(): Promise<boolean> {
    return this.saveChangesBtn.isEnabled();
  }

  async saveChanges() {
    await this.saveChangesBtn.click();
    
    // In this app, a successful save is indicated by the "Save Changes" button 
    // returning to a disabled state (🔒 Disabled in the UI map)
    await expect(this.saveChangesBtn).toBeDisabled({ timeout: 10000 });
    await this.page.waitForTimeout(500);
  }

  async backToHub() {
    await this.allModulesBtn.click();
    await this.page.waitForLoadState('domcontentloaded');
  }
}