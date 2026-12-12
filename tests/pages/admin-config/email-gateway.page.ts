import { Page, Locator, expect } from '@playwright/test';

export class EmailGatewayPage {
  readonly page: Page;

  readonly toggle: Locator;
  readonly smtpServerInput: Locator;
  readonly portInput: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly displayNameInput: Locator;
  readonly testEmailInput: Locator;
  readonly sendTestEmailBtn: Locator;
  readonly saveChangesBtn: Locator;
  readonly eyeBtn: Locator;

  constructor(page: Page) {
    this.page = page;

    // 🛡️ EVIDENCE-BASED locators from discovery
    this.toggle = page.getByRole('button', { name: 'Toggle email gateway' });
    this.smtpServerInput = page.locator('input[placeholder="smtp.gmail.com"]');
    this.portInput = page.locator('input[type="number"]').first();
    this.usernameInput = page.locator('input.email-gw-input').nth(2);
    // 🛡️ FIX: Use placeholder (stable) instead of type (changes on eye toggle)
    this.passwordInput = page.locator('input[placeholder="Leave blank to keep existing"]');
    this.displayNameInput = page.locator('input[placeholder="DWARF System"]');
    this.testEmailInput = page.locator('input[type="email"]').first();
    this.sendTestEmailBtn = page.getByRole('button', { name: 'Send test email' });
    this.saveChangesBtn = page.getByRole('button', { name: 'Save Changes' });

    // 🛡️ FIX: Use class-based locator (aria-label changes on toggle)
    this.eyeBtn = page.locator('button.email-gw-eye').first();
  }

  async goto() {
    // 🛡️ Re-login if previous test logged out
    const isOnLogin = await this.page.locator('input[placeholder="Enter your ID"]').first()
      .isVisible({ timeout: 2000 }).catch(() => false);

    if (isOnLogin) {
      console.log('[PageObject] Detected logout - re-logging in');
      await this.page.locator('input[placeholder="Enter your ID"]').first().fill('dwarfsusr');
      await this.page.locator('input[placeholder="Enter your password"]').first().fill('pass@12323');
      const domainTrigger = this.page.locator('text=wdfdsfs.ff').first();
      if (await domainTrigger.isVisible({ timeout: 2000 }).catch(() => false)) {
        await domainTrigger.click();
        await this.page.waitForTimeout(500);
        const opt = this.page.locator('[role="option"], [role="menuitem"], li, [class*="option"]')
          .filter({ hasText: 'dwarf.local' }).first();
        if (await opt.isVisible({ timeout: 2000 }).catch(() => false)) await opt.click();
      }
      await this.page.locator('button:has-text("Get Started")').first().click();
      await this.page.waitForURL(u => !u.pathname.includes('/login'), { timeout: 15000 });
      await this.page.waitForTimeout(2000);
    }

    await this.page.goto('/config/email-gateway', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.toggle).toBeVisible({ timeout: 10000 });
    await this.page.waitForTimeout(1000);
  }

  async fillSmtpServer(server: string) {
    await this.smtpServerInput.fill(server);
    await this.page.waitForTimeout(300);
  }

  async fillPort(port: string) {
    await this.portInput.fill(port);
    await this.page.waitForTimeout(300);
  }

  async fillUsername(username: string) {
    await this.usernameInput.fill(username);
    await this.page.waitForTimeout(300);
  }

  async fillDisplayName(name: string) {
    await this.displayNameInput.fill(name);
    await this.page.waitForTimeout(300);
  }

  async fillTestEmail(email: string) {
    await this.testEmailInput.fill(email);
    await this.page.waitForTimeout(300);
  }

  async isToggleOn(): Promise<boolean> {
    const className = await this.toggle.evaluate(el => el.className);
    return className.includes('on');
  }

  async toggleEmailGateway(targetState: boolean) {
    const isCurrentlyOn = await this.isToggleOn();
    if (isCurrentlyOn !== targetState) {
      await this.toggle.click({ force: true });
      await this.page.waitForTimeout(500);
    }
  }

  async saveChanges() {
    await expect(this.saveChangesBtn).toBeEnabled({ timeout: 5000 });
    await this.saveChangesBtn.click({ force: true });
    await this.page.waitForTimeout(1500);
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }

  async getSaveButtonClass(): Promise<string> {
    return await this.saveChangesBtn.getAttribute('class').catch(() => '');
  }

  async isSaveDisabled(): Promise<boolean> {
    return await this.saveChangesBtn.isDisabled();
  }

  async isTestEmailDisabled(): Promise<boolean> {
    return await this.sendTestEmailBtn.isDisabled();
  }

  async waitForToast(pattern: RegExp, timeout = 5000): Promise<boolean> {
    const toast = this.page.getByText(pattern).first();
    return await toast.isVisible({ timeout }).catch(() => false);
  }

  async revertToInitialState() {
    await this.toggleEmailGateway(true);
    await this.smtpServerInput.fill('DefaultStringValue');
    await this.portInput.fill('80');
    await this.usernameInput.fill('RDFYjolf');
    await this.displayNameInput.fill('RDFYjolf');
    await this.page.waitForTimeout(500);

    if (!(await this.isSaveDisabled())) {
      await this.saveChanges();
    }
  }
}