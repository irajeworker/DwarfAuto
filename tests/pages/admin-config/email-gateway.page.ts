import { Page, Locator, expect } from '@playwright/test';
import { AdminConfigBasePage } from './admin-config-base.page';

export class EmailGatewayPage extends AdminConfigBasePage {
  readonly toggle: Locator;
  readonly smtpServerInput: Locator;
  readonly portInput: Locator;
  readonly passwordInput: Locator;
  readonly showPasswordBtn: Locator;
  readonly displayNameInput: Locator;

  constructor(page: Page) {
    super(page);
    this.toggle = page.getByLabel('Toggle email gateway');
    this.smtpServerInput = page.getByPlaceholder('smtp.gmail.com');
    this.portInput = page.getByPlaceholder('587');
    this.passwordInput = page.getByPlaceholder('Leave blank to keep existing');
    
    // 🛡️ FIX: Target the specific class from the UI map, with aria-label as a fallback
    this.showPasswordBtn = page.locator('button.email-gw-eye, button[aria-label*="Show password" i]');
    
    this.displayNameInput = page.getByPlaceholder('DWARF System');
  }

  async goto() {
    await this.gotoSubModule('Email Gateway');
    await expect(this.toggle).toBeVisible({ timeout: 10000 });
  }

  async isToggleOn(): Promise<boolean> {
    const cls = await this.toggle.getAttribute('class');
    return cls?.includes('on') ?? false;
  }

  async toggleEmailGateway() {
    await this.toggle.click();
    await this.page.waitForTimeout(300);
  }

  async fillSmtpServer(server: string) {
    await this.smtpServerInput.fill(server);
    await this.page.waitForTimeout(300);
  }

  async fillPort(port: string) {
    await this.portInput.fill(port);
    await this.page.waitForTimeout(300);
  }

  async fillPassword(password: string) {
    await this.passwordInput.fill(password);
    await this.passwordInput.press('Tab'); // Triggers change detection
    await this.page.waitForTimeout(300);
  }

  async fillDisplayName(name: string) {
    await this.displayNameInput.fill(name);
    await this.page.waitForTimeout(300);
  }

  async clickShowPassword() {
    // 🛡️ FIX: Explicitly focus the password field. Some UIs hide the eye icon on blur.
    await this.passwordInput.focus();
    await this.page.waitForTimeout(300);
    
    // Wait for the eye icon to become visible, then click
    await this.showPasswordBtn.waitFor({ state: 'visible', timeout: 5000 });
    await this.showPasswordBtn.click();
    await this.page.waitForTimeout(300);
  }

  async getPasswordFieldType(): Promise<string> {
    return this.passwordInput.getAttribute('type');
  }
}