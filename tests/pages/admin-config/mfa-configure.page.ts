import { Page, Locator, expect } from '@playwright/test';

export class MfaConfigurePage {
  readonly page: Page;

  // ---- Generic locators ----
  readonly saveChangesBtn: Locator;

  // ---- Master MFA toggle ----
  readonly mfaEnableToggle: Locator;
  readonly mfaEnableLabel: Locator;

  // ---- Method toggles ----
  readonly emailOtpToggle: Locator;
  readonly smsOtpToggle: Locator;
  readonly authenticatorAppToggle: Locator;
  readonly smsAndEmailOtpToggle: Locator;

  // ---- Method cards ----
  readonly emailOtpCard: Locator;
  readonly smsOtpCard: Locator;
  readonly authenticatorAppCard: Locator;
  readonly smsAndEmailOtpCard: Locator;

  constructor(page: Page) {
    this.page = page;
    this.saveChangesBtn = page.getByRole('button', { name: 'Save Changes' });

    // Master toggle
    this.mfaEnableToggle = page.getByRole('button', { name: 'Toggle MFA requirement' });
    this.mfaEnableLabel = page.locator('span.mfa-enable-label').first();

    // Method toggles (by aria-label from discovery)
    this.emailOtpToggle = page.getByRole('button', { name: 'Toggle Email OTP' });
    this.smsOtpToggle = page.getByRole('button', { name: 'Toggle SMS OTP' });
    this.authenticatorAppToggle = page.getByRole('button', { name: 'Toggle Authenticator app' });
    this.smsAndEmailOtpToggle = page.getByRole('button', { name: 'Toggle SMS & Email OTP' });

    // Method cards
    this.emailOtpCard = page.locator('div.mfa-method-card').filter({ hasText: /Email OTP/i }).first();
    this.smsOtpCard = page.locator('div.mfa-method-card').filter({ hasText: /SMS OTP/i }).first();
    this.authenticatorAppCard = page.locator('div.mfa-method-card').filter({ hasText: /Authenticator app/i }).first();
    this.smsAndEmailOtpCard = page.locator('div.mfa-method-card').filter({ hasText: /SMS & Email OTP/i }).first();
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

    await this.page.goto('/config/mfa-configure', { waitUntil: 'networkidle', timeout: 30000 });
    await this.page.waitForTimeout(2000);
  }

  async isMfaEnabled(): Promise<boolean> {
    const label = await this.mfaEnableLabel.innerText();
    return label.toUpperCase() === 'ENABLED';
  }

  async toggleMfa() {
    await this.mfaEnableToggle.click({ force: true });
    await this.page.waitForTimeout(800);
  }

  async isMethodToggleDisabled(toggle: Locator): Promise<boolean> {
    return await toggle.isDisabled();
  }

  async toggleMethod(toggle: Locator) {
    await toggle.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async isMethodCardDisabled(card: Locator): Promise<boolean> {
    const cls = await card.evaluate(el => el.className);
    return cls.includes('disabled');
  }

  async isSaveDisabled(): Promise<boolean> {
    return await this.saveChangesBtn.isDisabled();
  }

  async saveChanges(): Promise<{ success: boolean; toast: string }> {
    const enabled = await this.saveChangesBtn.isEnabled().catch(() => false);
    if (!enabled) return { success: false, toast: 'Save button was disabled' };

    await this.saveChangesBtn.click({ force: true });
    await this.page.waitForTimeout(1500);

    let toast = '';
    const toastEl = this.page.locator('[class*="toast"], [role="status"]').first();
    if (await toastEl.isVisible({ timeout: 1000 }).catch(() => false)) {
      toast = (await toastEl.innerText()).trim();
    } else {
      const body = await this.page.locator('body').innerText();
      const m = body.match(/saved|success/i);
      toast = m ? m[0] : '';
    }

    const disabled = await this.saveChangesBtn.isDisabled().catch(() => false);
    return { success: disabled, toast };
  }

  // ✅ FIX: Added missing method
  async getCurrentUrl(): Promise<string> {
    return this.page.url();
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }
}