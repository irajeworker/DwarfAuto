import { Page, Locator, expect } from '@playwright/test';

export class EndpointHealthPage {
  readonly page: Page;

  // ---- Page headings ----
  readonly pageTitle: Locator;
  readonly healthSection: Locator;

  // ---- Search ----
  readonly endpointSearchInput: Locator;

  // ---- Action buttons ----
  readonly refreshBtn: Locator;
  readonly fullscreenBtn: Locator;

  // ---- Endpoint table ----
  readonly endpointRows: Locator;

  constructor(page: Page) {
    this.page = page;

    // Headings
    this.pageTitle = page.locator('h1.eh-title').first();
    this.healthSection = page.locator('section.eh-card').first();

    // Search
    this.endpointSearchInput = page.locator('input[placeholder="Search endpoints..."]').first();

    // Action buttons (by aria-label from discovery)
    this.refreshBtn = page.getByRole('button', { name: 'Refresh' });
    this.fullscreenBtn = page.getByRole('button', { name: 'Open table in fullscreen' });

    // Endpoint rows
    this.endpointRows = page.locator('div.dwtbl-row');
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

    await this.page.goto('/', { waitUntil: 'networkidle', timeout: 30000 });
    await this.page.waitForTimeout(2000);

    const ehLink = this.page.getByRole('link', { name: /Endpoint Health/i }).first();
    await ehLink.click();
    await this.page.waitForTimeout(2000);

    await expect(this.pageTitle).toBeVisible({ timeout: 5000 });
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }

  async searchEndpoints(query: string) {
    await this.endpointSearchInput.scrollIntoViewIfNeeded();
    await this.endpointSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async clickRefresh() {
    await this.refreshBtn.click({ force: true });
    await this.page.waitForTimeout(1500);
  }

  async clickFullscreen() {
    await this.fullscreenBtn.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  async getWatchdogBtn(hostname: string): Promise<Locator> {
    return this.page.getByRole('button', { name: new RegExp(`View watchdog events for ${hostname}`, 'i') });
  }

  async isEndpointVisible(hostname: string): Promise<boolean> {
    return await this.endpointRows.filter({ hasText: hostname }).first()
      .isVisible({ timeout: 3000 }).catch(() => false);
  }

  async getEndpointCount(): Promise<number> {
    return await this.endpointRows.count();
  }
}