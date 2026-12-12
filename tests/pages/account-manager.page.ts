import { Page, Locator, expect } from '@playwright/test';

export class AccountManagerPage {
  readonly page: Page;

  // ---- Page headings ----
  readonly pageTitle: Locator;
  readonly orgSectionTitle: Locator;
  readonly userSectionTitle: Locator;
  readonly roleMappingTitle: Locator;

  // ---- Search inputs ----
  readonly orgSearchInput: Locator;
  readonly userSearchInput: Locator;
  readonly adminSearchInput: Locator;

  // ---- Create buttons ----
  readonly createOrgBtn: Locator;
  readonly createUserBtn: Locator;

  // ---- Expand buttons ----
  readonly expandOrgsBtn: Locator;
  readonly expandUsersBtn: Locator;
  readonly expandRoleMappingBtn: Locator;

  constructor(page: Page) {
    this.page = page;

    // Headings
    this.pageTitle = page.locator('h1.acct-title').first();
    this.orgSectionTitle = page.locator('h3.osum-title').first();
    this.userSectionTitle = page.locator('h3.usum-title').first();
    this.roleMappingTitle = page.locator('h3.rmap-title').first();

    // Search inputs
    this.orgSearchInput = page.locator('input[placeholder="Search organizations..."]').first();
    this.userSearchInput = page.locator('input[placeholder="Search users..."]').first();
    this.adminSearchInput = page.locator('input[placeholder="Search admins..."]').first();

    // Create buttons
    this.createOrgBtn = page.locator('button.osum-create').first();
    this.createUserBtn = page.locator('button.usum-create').first();

    // Expand buttons
    this.expandOrgsBtn = page.locator('button.osum-expand').first();
    this.expandUsersBtn = page.locator('button.usum-expand').first();
    this.expandRoleMappingBtn = page.locator('button.rmap-expand').first();
  }

  async goto() {
    // 🛡️ Re-login if previous test logged out
    const isOnLogin = await this.page.locator('input[placeholder="Enter your ID"]').first()
      .isVisible({ timeout: 2000 }).catch(() => false);

    if (isOnLogin) {
      console.log('[AccountManagerPage] Detected logout - re-logging in');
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

    // Navigate directly to Account Manager page
    await this.page.goto('/accounts', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForTimeout(2000);

    // If still on dashboard (sidebar link didn't work), click it
    const bodyText = await this.page.locator('body').innerText();
    if (bodyText.includes('Sign-ins') && !bodyText.includes('Search organizations')) {
      console.log('[AccountManagerPage] Still on dashboard - clicking sidebar link');
      await this.page.getByRole('link', { name: /Account Manager/i }).first().click({ force: true });
      await this.page.waitForTimeout(2000);
    }
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }

  async searchOrganizations(query: string) {
    await this.orgSearchInput.scrollIntoViewIfNeeded();
    await this.orgSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async searchUsers(query: string) {
    await this.userSearchInput.scrollIntoViewIfNeeded();
    await this.userSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async searchAdmins(query: string) {
    await this.adminSearchInput.scrollIntoViewIfNeeded();
    await this.adminSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async clickCreateOrg() {
    await this.createOrgBtn.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  async clickCreateUser() {
    await this.createUserBtn.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  async clickExpandOrgs() {
    await this.expandOrgsBtn.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  async clickExpandUsers() {
    await this.expandUsersBtn.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  async clickExpandRoleMapping() {
    await this.expandRoleMappingBtn.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  async isOrgRowVisible(orgName: string): Promise<boolean> {
    return await this.page.locator('div.dwtbl-row').filter({ hasText: orgName }).first()
      .isVisible({ timeout: 3000 }).catch(() => false);
  }

  async isUserRowVisible(userId: string): Promise<boolean> {
    return await this.page.locator('div.dwtbl-row').filter({ hasText: userId }).first()
      .isVisible({ timeout: 3000 }).catch(() => false);
  }
}
