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
    // ✅ FIX: Click sidebar link instead of direct URL (which redirects to Dashboard)
    await this.page.goto('/', { waitUntil: 'networkidle', timeout: 30000 });
    await this.page.waitForTimeout(2000);

    const amLink = this.page.getByRole('link', { name: /Account Manager/i }).first();
    await amLink.click();
    await this.page.waitForTimeout(2000);

    // Verify we're on Account Manager page
    await expect(this.pageTitle).toBeVisible({ timeout: 5000 });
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