import { Page, Locator, expect } from '@playwright/test';
import { readAppError, AppDefectError } from '../../utils/defect-capture';

export class SmsGatewayPage {
  readonly page: Page;

  // 🛡️ EVIDENCE-BASED locators from discovery
  readonly toggle: Locator;
  readonly apiUrlInput: Locator;
  readonly testPhoneInput: Locator;
  readonly sendTestSmsBtn: Locator;
  readonly saveChangesBtn: Locator;
  readonly allModulesBtn: Locator;
  readonly pageTitle: Locator;

  constructor(page: Page) {
    this.page = page;

    // From discovery: button.pill-toggle with aria-label "Toggle SMS gateway"
    this.toggle = page.getByRole('button', { name: 'Toggle SMS gateway' });

    // From discovery: first input.sms-gw-input (placeholder contains "api.provider.com")
    this.apiUrlInput = page.locator('input.sms-gw-input').first();

    // From discovery: second input.sms-gw-input (placeholder "+919876543210")
    this.testPhoneInput = page.locator('input.sms-gw-input').nth(1);

    // From discovery: button.vodc-test with text "Send test SMS"
    this.sendTestSmsBtn = page.getByRole('button', { name: 'Send test SMS' });

    // From discovery: button.global-save-btn with text "Save Changes"
    this.saveChangesBtn = page.getByRole('button', { name: 'Save Changes' });

    // From discovery: button.neu-button.all-modules-btn with text "All Modules"
    this.allModulesBtn = page.getByRole('button', { name: 'All Modules' });

    this.pageTitle = page.locator('h1, h2').first();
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

    await this.page.goto('/config/sms-gateway', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.toggle).toBeVisible({ timeout: 10000 });
    await this.page.waitForTimeout(1000);
  }

  async fillApiUrl(url: string) {
    await this.apiUrlInput.fill(url);
    await this.page.waitForTimeout(300);
  }

  async fillTestPhone(phone: string) {
    await this.testPhoneInput.fill(phone);
    await this.page.waitForTimeout(300);
  }

  async isToggleOn(): Promise<boolean> {
    const className = await this.toggle.evaluate(el => el.className);
    return className.includes('on');
  }

  async toggleSmsGateway(targetState: boolean) {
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

  async navigateToAllModules() {
    await this.allModulesBtn.click({ force: true });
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

  async isTestSmsDisabled(): Promise<boolean> {
    return await this.sendTestSmsBtn.isDisabled();
  }

  async waitForToast(pattern: RegExp, timeout = 5000): Promise<boolean> {
    const toast = this.page.getByText(pattern).first();
    return await toast.isVisible({ timeout }).catch(() => false);
  }

  async revertToInitialState() {
    await this.toggleSmsGateway(true);
    await this.apiUrlInput.clear();
    await this.page.waitForTimeout(500);

    if (!(await this.isSaveDisabled())) {
      await this.saveChanges();
    }
  }
}