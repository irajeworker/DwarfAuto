import { Page, Locator, expect } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly userIdInput: Locator;
  readonly passwordInput: Locator;
  readonly loginBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    this.userIdInput = page.locator('input[placeholder="Enter your ID"]').first();
    this.passwordInput = page.locator('input[placeholder="Enter your password"]').first();
    this.loginBtn = page.locator('button:has-text("Get Started")').first();
  }

  async selectDomain(domain: string): Promise<void> {
    const nativeSelect = this.page.locator('select').first();
    if (await nativeSelect.isVisible({ timeout: 1000 }).catch(() => false)) {
      try { await nativeSelect.selectOption({ label: domain }); return; } catch { /* fall through */ }
    }
    const trigger = this.page
      .locator('[role="combobox"], [class*="domain"], [class*="select"], [class*="dropdown"]')
      .filter({ hasText: /\./ }).first();
    const fallbackTrigger = this.page.locator('text=wdfdsfs.ff').first();
    const openTarget = (await trigger.isVisible({ timeout: 1000 }).catch(() => false)) ? trigger : fallbackTrigger;
    await openTarget.click({ force: true });
    await this.page.waitForTimeout(500);
    const option = this.page
      .getByRole('option', { name: domain, exact: false })
      .or(this.page.locator('[role="menuitem"], li, [class*="option"], [class*="item"]').filter({ hasText: domain }))
      .first();
    if (await option.isVisible({ timeout: 2000 }).catch(() => false)) {
      await option.click();
      console.log(`[LOGIN] ✅ Domain selected: ${domain}`);
    } else {
      await this.page.keyboard.press('Escape');
      console.log(`[LOGIN] ⚠️ Domain "${domain}" not found`);
    }
  }

  // ✅ ALWAYS performs a REAL fresh login (clears session first so identity can switch)
  async login(userId: string, password: string, domain: string = 'dwarf.local'): Promise<void> {
    // Force a clean, unauthenticated state
    await this.page.context().clearCookies().catch(() => {});
    await this.page.goto('/login', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    // If the app redirected us to dashboard (token in localStorage), wipe storage and retry
    if (!this.page.url().includes('/login')) {
      await this.page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }).catch(() => {});
      await this.page.goto('/login', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    }

    console.log(`[LOGIN] Real login as: ${userId}`);
    await this.userIdInput.waitFor({ state: 'visible', timeout: 15000 });
    await this.userIdInput.click();
    await this.userIdInput.fill(userId);
    await this.passwordInput.click();
    await this.passwordInput.fill(password);
    await this.selectDomain(domain);
    await this.loginBtn.click();

    await this.page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 15000 }).catch(() => {});
    await this.page.waitForTimeout(2000);

    if (this.page.url().includes('/login')) {
      const bodyText = await this.page.locator('body').innerText();
      const toast = /invalid credentials/i.test(bodyText) ? ' → "Invalid credentials"' : '';
      throw new Error(`Login failed for ${userId}${toast}`);
    }
    console.log(`[LOGIN] ✅ ${userId} logged in, URL: ${this.page.url()}`);
  }

  async expectLoggedIn(userId: string, expectedRole: string): Promise<void> {
    expect(this.page.url()).not.toContain('/login');
    const bodyText = await this.page.locator('body').innerText();
    const roleVisible = new RegExp(expectedRole.replace(' ', '\\s+'), 'i').test(bodyText);
    expect(roleVisible).toBe(true);
    console.log(`[LOGIN] ✅ Verified: ${userId} as ${expectedRole}`);
  }

  async getRoleBadge(): Promise<string> {
    const bodyText = await this.page.locator('body').innerText();
    if (/SUPER ADMIN/i.test(bodyText)) return 'Super Admin';
    if (/ORG ADMIN/i.test(bodyText)) return 'Org Admin';
    return 'Unknown';
  }
}