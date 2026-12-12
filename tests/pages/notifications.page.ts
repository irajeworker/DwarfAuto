import { Page, Locator, expect } from '@playwright/test';

export class NotificationsPage {
  readonly page: Page;

  // ---- Page headings ----
  readonly pageTitle: Locator;

  // ---- Filters ----
  readonly typeFilter: Locator;
  readonly levelFilter: Locator;
  readonly unreadOnlyToggle: Locator;
  readonly unreadOnlyCheckbox: Locator;

  // ---- Action buttons ----
  readonly preferencesBtn: Locator;
  readonly refreshBtn: Locator;
  readonly markAllReadBtn: Locator;

  // ---- Notification elements ----
  readonly notificationRows: Locator;
  readonly alertTitle: Locator;
  readonly alertBody: Locator;
  readonly unreadAlerts: Locator;
  readonly markIndividualBtn: Locator;
  readonly showMoreBtn: Locator;
  readonly notificationBadge: Locator;

  constructor(page: Page) {
    this.page = page;

    // Headings
    this.pageTitle = page.locator('h1.nt-title').first();

    // Filters (by class from discovery)
    this.typeFilter = page.locator('select.nt-select').first();
    this.levelFilter = page.locator('select.nt-select').nth(1);
    this.unreadOnlyToggle = page.locator('label.nt-toggle').first();
    this.unreadOnlyCheckbox = page.locator('input[type="checkbox"]').first();

    // Action buttons
    this.preferencesBtn = page.getByRole('button', { name: 'Preferences' });
    this.refreshBtn = page.getByRole('button', { name: 'Refresh' });
    this.markAllReadBtn = page.getByRole('button', { name: 'Mark all read' });

    // Notification elements
    this.notificationRows = page.locator('div.dwtbl-row');
    this.alertTitle = page.locator('span.nt-alert-title').first();
    this.alertBody = page.locator('span.nt-alert-body').first();
    this.unreadAlerts = page.locator('button.nt-alert.nt-unread');
    this.markIndividualBtn = page.locator('button.nt-markbtn').first();
    this.showMoreBtn = page.getByRole('button', { name: /Show more/i });
    this.notificationBadge = page.locator('span.notif-badge').first();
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

    const notifLink = this.page.getByRole('link', { name: /Notifications/i }).first();
    await notifLink.click();
    await this.page.waitForTimeout(2000);

    await expect(this.pageTitle).toBeVisible({ timeout: 5000 });
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }

  async selectTypeFilter(type: string) {
    await this.typeFilter.selectOption({ label: type });
    await this.page.waitForTimeout(1000);
  }

  async selectLevelFilter(level: string) {
    await this.levelFilter.selectOption({ label: level });
    await this.page.waitForTimeout(1000);
  }

  async toggleUnreadOnly() {
    await this.unreadOnlyCheckbox.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  async isUnreadOnlyChecked(): Promise<boolean> {
    return await this.unreadOnlyCheckbox.isChecked();
  }

  async clickRefresh() {
    await this.refreshBtn.click({ force: true });
    await this.page.waitForTimeout(1500);
  }

  async clickMarkAllRead() {
    await this.markAllReadBtn.click({ force: true });
    await this.page.waitForTimeout(1500);
  }

  async clickMarkIndividual() {
    await this.markIndividualBtn.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  async clickShowMore() {
    await this.showMoreBtn.click({ force: true });
    await this.page.waitForTimeout(1500);
  }

  async getUnreadCount(): Promise<number> {
    return await this.unreadAlerts.count();
  }

  async getNotificationCount(): Promise<number> {
    return await this.notificationRows.count();
  }

  async isAlertVisible(title: string): Promise<boolean> {
    return await this.page.locator('span.nt-alert-title').filter({ hasText: title }).first()
      .isVisible({ timeout: 3000 }).catch(() => false);
  }
}