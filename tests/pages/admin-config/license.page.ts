import { Page, Locator, expect } from '@playwright/test';

export class LicensePage {
  readonly page: Page;

  // ---- Generic locators ----
  readonly saveChangesBtn: Locator;
  readonly allModulesBtn: Locator;

  // ---- License card ----
  readonly licenseCard: Locator;
  readonly entitledSeatsTile: Locator;
  readonly activeDevicesTile: Locator;
  readonly remainingTile: Locator;
  readonly expiryDateTile: Locator;
  readonly statusBadge: Locator;

  // ---- Apply key form ----
  readonly applyForm: Locator;
  readonly applyInput: Locator;
  readonly applyBtn: Locator;
  readonly superAdminBadge: Locator;

  constructor(page: Page) {
    this.page = page;

    this.saveChangesBtn = page.getByRole('button', { name: 'Save Changes' });
    this.allModulesBtn = page.getByRole('button', { name: 'All Modules' });

    // License card
    this.licenseCard = page.locator('div.lic-card').first();
    this.entitledSeatsTile = page.locator('div.lic-tile').filter({ hasText: /Entitled seats/i }).first();
    this.activeDevicesTile = page.locator('div.lic-tile').filter({ hasText: /Active devices/i }).first();
    this.remainingTile = page.locator('div.lic-tile').filter({ hasText: /Remaining/i }).first();
    this.expiryDateTile = page.locator('div.lic-tile').filter({ hasText: /Expiry date/i }).first();
    this.statusBadge = page.locator('span.lic-status').first();

    // Apply key form
    this.applyForm = page.locator('form.lic-apply').first();
    this.applyInput = page.locator('input.lic-apply-input');
    this.applyBtn = page.getByRole('button', { name: 'Apply key' });
    this.superAdminBadge = page.locator('span.lic-apply-badge').first();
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

    await this.page.goto('/config/license', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.licenseCard).toBeVisible({ timeout: 10000 });
    await this.page.waitForTimeout(1000);
  }

  async getEntitledSeats(): Promise<number> {
    const value = await this.entitledSeatsTile.locator('span.lic-tile-value').innerText();
    return parseInt(value.trim(), 10);
  }

  async getActiveDevices(): Promise<number> {
    const value = await this.activeDevicesTile.locator('span.lic-tile-value').innerText();
    return parseInt(value.trim(), 10);
  }

  async getRemaining(): Promise<number> {
    const value = await this.remainingTile.locator('span.lic-tile-value').innerText();
    return parseInt(value.trim(), 10);
  }

  async getExpiryDate(): Promise<string> {
    const value = await this.expiryDateTile.locator('span.lic-tile-value').innerText();
    return value.trim();
  }

  async getStatus(): Promise<string> {
    const text = await this.statusBadge.innerText();
    return text.trim();
  }

  async isStatusActive(): Promise<boolean> {
    const cls = await this.statusBadge.evaluate(el => el.className);
    return cls.includes('active');
  }

  async fillApplyKey(key: string): Promise<void> {
    await this.applyInput.fill(key);
    await this.page.waitForTimeout(300);
  }

  async clickApplyKey(): Promise<void> {
    await this.applyBtn.click({ force: true });
    await this.page.waitForTimeout(1500);
  }

  async isApplyBtnDisabled(): Promise<boolean> {
    return await this.applyBtn.isDisabled();
  }

  async getToastMessage(): Promise<string> {
    const toast = this.page.locator('div.toast-container').first();
    if (await toast.isVisible({ timeout: 2000 }).catch(() => false)) {
      return (await toast.innerText()).trim();
    }
    return '';
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }

  async isSuperAdminBadgeVisible(): Promise<boolean> {
    return await this.superAdminBadge.isVisible({ timeout: 3000 }).catch(() => false);
  }

  async clearApplyInput(): Promise<void> {
    await this.applyInput.clear();
    await this.page.waitForTimeout(300);
  }
}