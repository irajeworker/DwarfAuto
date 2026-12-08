import { Page, Locator, expect } from '@playwright/test';

export class RecordingPolicyPage {
  readonly page: Page;

  // ---- Page headings ----
  readonly pageTitle: Locator;
  readonly whitelistSection: Locator;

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
    this.pageTitle = page.locator('h1.rp-title').first();
    this.whitelistSection = page.locator('section.wl-card').first();

    // Search
    this.endpointSearchInput = page.locator('input[placeholder="Search endpoints..."]').first();

    // Action buttons (by aria-label from discovery)
    this.refreshBtn = page.getByRole('button', { name: 'Refresh endpoints' });
    this.fullscreenBtn = page.getByRole('button', { name: 'Open table in fullscreen' });

    // Endpoint rows
    this.endpointRows = page.locator('div.dwtbl-row');
  }

  async goto() {
    await this.page.goto('/', { waitUntil: 'networkidle', timeout: 30000 });
    await this.page.waitForTimeout(2000);

    const rpLink = this.page.getByRole('link', { name: /Recording Policy/i }).first();
    await rpLink.click();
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

  async getManageUsersBtn(hostname: string): Promise<Locator> {
    return this.page.getByRole('button', { name: new RegExp(`Manage recording users for ${hostname}`, 'i') });
  }

  async isEndpointVisible(hostname: string): Promise<boolean> {
    return await this.endpointRows.filter({ hasText: hostname }).first()
      .isVisible({ timeout: 3000 }).catch(() => false);
  }

  async getEndpointCount(): Promise<number> {
    return await this.endpointRows.count();
  }
}