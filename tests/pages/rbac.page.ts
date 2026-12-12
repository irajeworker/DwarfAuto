import { Page, Locator, expect } from '@playwright/test';

export class RbacPage {
  readonly page: Page;

  // ---- Super Admin locators ----
  readonly adminConfigLink: Locator;
  readonly smsGatewayCard: Locator;
  readonly emailGatewayCard: Locator;
  readonly mfaCard: Locator;
  readonly alertsCard: Locator;
  readonly domainControllerCard: Locator;
  readonly licenseCard: Locator;
  readonly vodConfigCard: Locator;
  readonly bcpCard: Locator;
  readonly superAdminBadge: Locator;

  // ---- Org Admin locators ----
  readonly orgAdminBadge: Locator;
  readonly dashboardHeading: Locator;

  constructor(page: Page) {
    this.page = page;

    // Sidebar navigation
    this.adminConfigLink = page.getByRole('link', { name: /Admin Config/i }).first();

    // Admin Config module cards (from discovery text)
    this.smsGatewayCard = page.locator('text=SMS Gateway').first();
    this.emailGatewayCard = page.locator('text=Email Gateway').first();
    this.mfaCard = page.locator('text=MFA Configure').first();
    this.alertsCard = page.locator('text=Alerts').first();
    this.domainControllerCard = page.locator('text=Domain Controller').first();
    this.licenseCard = page.locator('text=License').first();
    this.vodConfigCard = page.locator('text=VOD Configuration').first();
    this.bcpCard = page.locator('text=BCP').first();

    // Role badges
    this.superAdminBadge = page.locator('text=SUPER ADMIN').first();
    this.orgAdminBadge = page.locator('text=ORG ADMIN').first();

    // Dashboard
    this.dashboardHeading = page.locator('text=Enrolled endpoints').first();
  }

  async goto() {
    // 🛡️ Re-login if previous test logged out
    const isOnLogin = await this.page.locator('input[placeholder="Enter your ID"]').first()
      .isVisible({ timeout: 2000 }).catch(() => false);

    if (isOnLogin) {
      console.log('[RbacPage] Detected logout - re-logging in');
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

    // Navigate to Account Manager and click Role Mapping tab
    await this.page.goto('/accounts', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForTimeout(2000);

    const bodyText = await this.page.locator('body').innerText();
    if (!bodyText.includes('Role Mapping')) {
      console.log('[RbacPage] Clicking Account Manager link');
      await this.page.getByRole('link', { name: /Account Manager/i }).first().click({ force: true });
      await this.page.waitForTimeout(1000);
    }
  }

  async gotoAdminConfig() {
    await this.page.goto('/config', { waitUntil: 'networkidle', timeout: 30000 });
    await this.page.waitForTimeout(2000);
  }

  async gotoDashboard() {
    await this.page.goto('/dashboard', { waitUntil: 'networkidle', timeout: 30000 });
    await this.page.waitForTimeout(2000);
  }

  async getCurrentUrl(): Promise<string> {
    return this.page.url();
  }

  async getRoleBadge(): Promise<string> {
    const bodyText = await this.page.locator('body').innerText();
    if (/SUPER ADMIN/i.test(bodyText)) return 'Super Admin';
    if (/ORG ADMIN/i.test(bodyText)) return 'Org Admin';
    return 'Unknown';
  }

  async isAdminConfigVisible(): Promise<boolean> {
    return await this.adminConfigLink.isVisible({ timeout: 3000 }).catch(() => false);
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }

  async isModuleVisible(moduleName: string): Promise<boolean> {
    return await this.page.locator(`text=${moduleName}`).first()
      .isVisible({ timeout: 2000 }).catch(() => false);
  }
}