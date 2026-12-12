import { Page, Locator, expect } from '@playwright/test';

export class BcpPage {
  readonly page: Page;

  // ---- Generic locators ----
  readonly saveChangesBtn: Locator;
  readonly allModulesBtn: Locator;

  // ---- Expanded view headings ----
  readonly backupsHeading: Locator;
  readonly emailHeading: Locator;
  readonly driveHeading: Locator;

  // ---- Toggles ----
  readonly nightlyToggle: Locator;
  readonly emailToggle: Locator;
  readonly driveToggle: Locator;

  // ---- Action buttons ----
  readonly downloadBtn: Locator;
  readonly sendBtn: Locator;

  // ---- Inputs ----
  readonly emailInput: Locator;
  readonly drivePathInput: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly eyeBtn: Locator;

  // ---- Notes ----
  readonly encryptionNote: Locator;
  readonly lastSavedNote: Locator;

  constructor(page: Page) {
    this.page = page;

    this.saveChangesBtn = page.getByRole('button', { name: 'Save Changes' });
    this.allModulesBtn = page.getByRole('button', { name: 'All Modules' });

    // Headings
    this.backupsHeading = page.locator('h3.dbk-title, h3:has-text("Database backups")').first();
    this.emailHeading = page.locator('h4:has-text("Email")').first();
    this.driveHeading = page.locator('h4:has-text("Drive")').first();

    // Toggles (aria-label based for stability)
    this.nightlyToggle = page.getByRole('button', { name: 'Toggle nightly backup' });
    this.emailToggle = page.getByRole('button', { name: 'Toggle email delivery' });
    this.driveToggle = page.getByRole('button', { name: 'Toggle drive delivery' });

    // Action buttons
    this.downloadBtn = page.getByRole('button', { name: 'Download backup now' });
  this.sendBtn = page.getByText(/Send now/i).first();

    // Inputs
    this.emailInput = page.locator('input[placeholder*="name@company.com"]');
    this.drivePathInput = page.locator('input[placeholder*="D:\\\\dwarf-backups"], input[placeholder*="WIN-SERVER"]').first();
    this.usernameInput = page.locator('input[placeholder*="WIN-SERVER"]').first();
    this.passwordInput = page.locator('input[type="password"]');
    this.eyeBtn = page.getByRole('button', { name: 'Show password' });

    // Notes (two p.dbk-hint elements)
    this.encryptionNote = page.locator('p.dbk-hint').filter({ hasText: /built-in key|private key/i }).first();
    this.lastSavedNote = page.locator('p.dbk-hint').filter({ hasText: /On-demand actions|last saved/i }).first();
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

    await this.page.goto('/config/bcp', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForLoadState('domcontentloaded');
    await this.page.waitForTimeout(1000);
  }

  async openExpandedView() {
    await this.goto();
    const bcpCard = this.page.locator('a.chub-card').filter({ hasText: /Database backups/i }).first();
    await expect(bcpCard).toBeVisible({ timeout: 5000 });
    await bcpCard.click({ force: true });
    await this.page.waitForTimeout(1500);
    await expect(this.nightlyToggle).toBeVisible({ timeout: 10000 });
  }

  async isToggleOn(toggle: Locator): Promise<boolean> {
    const cls = await toggle.evaluate(el => el.className);
    return cls.includes('on');
  }

  async toggle(toggle: Locator) {
    await toggle.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  // ============================================================
  // NAMED HELPERS (called by your existing 7-test spec)
  // ============================================================

  async toggleNightly() {
    await this.nightlyToggle.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async toggleEmail() {
    await this.emailToggle.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async toggleDrive() {
    await this.driveToggle.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async clickDownload() {
    await this.downloadBtn.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  async clickSend() {
    await this.sendBtn.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  async addRecipient(email: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.emailInput.press('Enter');
    await this.page.waitForTimeout(500);
  }

  async removeRecipient(email: string): Promise<void> {
    const chip = this.page.getByRole('button', { name: `Remove ${email}` });
    await chip.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async isRecipientVisible(email: string): Promise<boolean> {
    const chip = this.page.getByRole('button', { name: `Remove ${email}` });
    return await chip.isVisible({ timeout: 2000 }).catch(() => false);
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

  async isSaveDisabled(): Promise<boolean> {
    return await this.saveChangesBtn.isDisabled();
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }

  async isExpandedViewVisible(): Promise<boolean> {
    return await this.nightlyToggle.isVisible({ timeout: 3000 }).catch(() => false);
  }
}