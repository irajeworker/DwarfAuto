import { Page, Locator, expect } from '@playwright/test';
import { readAppError, AppDefectError } from '../utils/defect-capture';

export class RoleMappingPage {
  readonly page: Page;
  readonly rmSearch: Locator;

  // 🛡️ EVIDENCE-BASED locators from discovery
  readonly rmapCard: Locator;
  readonly rmapTitle: Locator;
  readonly rmapBadge: Locator;
  readonly rmapModifyBtns: Locator;
  readonly rmapExpandBtn: Locator;
  readonly rmmModal: Locator;
  readonly rmmTitle: Locator;
  readonly rmmSub: Locator;
  readonly rmmOrgButtons: Locator;
  readonly rmmSaveBtn: Locator;
  readonly rmmCancelBtn: Locator;
  readonly dwtblRows: Locator;
  readonly dwtblHeaders: Locator;
  readonly dwtblMoreBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    this.rmSearch = page.getByRole('textbox', { name: /search admins/i });

    // Role Mapping section
    this.rmapCard = page.locator('section.rmap-card');
    this.rmapTitle = page.locator('.rmap-title');
    this.rmapBadge = page.locator('.rmap-badge');
    this.rmapModifyBtns = page.locator('button.rmap-modify');
    this.rmapExpandBtn = page.locator('button.rmap-expand');

    // Modal (rmm = Role Mapping Modal)
    this.rmmModal = page.locator('form.rmm-modal');
    this.rmmTitle = page.locator('.rmm-title');
    this.rmmSub = page.locator('.rmm-sub');
    this.rmmOrgButtons = page.locator('button.rmm-org');
    this.rmmSaveBtn = page.locator('button.rmm-save');
    this.rmmCancelBtn = page.locator('button.rmm-cancel');

    // Table (dwtbl = DWARF Table)
    this.dwtblRows = page.locator('.dwtbl-row');
    this.dwtblHeaders = page.locator('.dwtbl-th');
    this.dwtblMoreBtn = page.locator('button.dwtbl-more');
  }

  async goto() {
    await this.page.goto('/accounts', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.rmSearch).toBeVisible({ timeout: 15000 });
    await this.page.waitForTimeout(400);

    // 🛡️ Scroll to Role Mapping section
    await this.page.evaluate(() => {
      const rm = document.querySelector('.rmap-card');
      if (rm) rm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    await this.page.waitForTimeout(800);
  }

  // ============================================================
  // MODAL HELPERS
  // ============================================================

  async openModifyModal(userId: string) {
    await this.rmSearch.fill(userId);
    await this.page.waitForTimeout(500);

    const pencil = this.page.getByRole('button', { name: `Modify organizations for ${userId}` });
    await pencil.waitFor({ state: 'visible', timeout: 5000 });
    await pencil.click({ force: true });
    await this.page.waitForTimeout(800);

    await expect(this.rmmModal).toBeVisible({ timeout: 5000 });
  }

  async closeModifyModal() {
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(500);
    await expect(this.rmmModal).not.toBeVisible({ timeout: 3000 }).catch(() => {});
  }

  async saveMappings() {
    await this.rmmSaveBtn.click({ force: true });
    // Wait for modal to close
    await this.rmmSaveBtn.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    await this.page.waitForTimeout(1000);
  }

  async cancelModal() {
    await this.rmmCancelBtn.click({ force: true });
    await this.page.waitForTimeout(800);
    await expect(this.rmmModal).not.toBeVisible({ timeout: 3000 }).catch(() => {});
  }

  // ============================================================
  // ORG SELECTION HELPERS
  // ============================================================

  /**
   * Get the org button by name (searches within the modal).
   * Uses rmm-org-name span to find the correct button.
   */
  getOrgButton(orgName: string): Locator {
    return this.rmmModal.locator('button.rmm-org').filter({ hasText: orgName }).first();
  }

  /**
   * Check if an org is currently selected (has rmm-on class).
   */
  async isOrgSelected(orgName: string): Promise<boolean> {
    const btn = this.getOrgButton(orgName);
    const className = await btn.evaluate(el => el.className);
    return className.includes('rmm-on');
  }

  /**
   * Select an org in the modal (clicks if not already selected).
   */
  async selectOrg(orgName: string) {
    const btn = this.getOrgButton(orgName);
    await btn.waitFor({ state: 'visible', timeout: 5000 });
    await btn.scrollIntoViewIfNeeded();

    const isSelected = await this.isOrgSelected(orgName);
    if (!isSelected) {
      await btn.click({ force: true });
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * Deselect an org in the modal (clicks if currently selected).
   */
  async deselectOrg(orgName: string) {
    const btn = this.getOrgButton(orgName);
    await btn.waitFor({ state: 'visible', timeout: 5000 });
    await btn.scrollIntoViewIfNeeded();

    const isSelected = await this.isOrgSelected(orgName);
    if (isSelected) {
      await btn.click({ force: true });
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * Count visible org buttons in the modal.
   */
  async getVisibleOrgCount(): Promise<number> {
    return await this.rmmOrgButtons.count();
  }

  // ============================================================
  // TABLE HELPERS
  // ============================================================

  /**
   * Get the number of visible admin rows in the Role Mapping table.
   */
  async getVisibleRowCount(): Promise<number> {
    return await this.dwtblRows.count();
  }

  /**
   * Click "Show more" to load additional rows.
   */
  async showMore() {
    await this.dwtblMoreBtn.click({ force: true });
    await this.page.waitForTimeout(1000);
  }

  /**
   * Get all table header texts.
   */
  async getTableHeaders(): Promise<string[]> {
    return await this.dwtblHeaders.allInnerTexts();
  }

  /**
   * Get the alias for a specific user row.
   */
  async getAdminAlias(userId: string): Promise<string> {
    const row = this.dwtblRows.filter({ hasText: userId }).first();
    const aliasCell = row.locator('.dwtbl-cell').nth(1);
    return await aliasCell.innerText();
  }

  /**
   * Get the org chips for a specific user row.
   */
  async getOrgChipsForUser(userId: string): Promise<string[]> {
    const row = this.dwtblRows.filter({ hasText: userId }).first();
    const chips = row.locator('span.rmap-chip');
    return await chips.allInnerTexts();
  }

  /**
   * Check if a user has the "—" (no orgs) indicator.
   */
  async hasNoOrgsIndicator(userId: string): Promise<boolean> {
    const row = this.dwtblRows.filter({ hasText: userId }).first();
    return await row.locator('.rmap-none').isVisible().catch(() => false);
  }

  // ============================================================
  // EXISTING HIGH-LEVEL HELPERS (preserved)
  // ============================================================

  private async toggleOrgInModal(orgName: string) {
    const row = this.page.locator('form').getByRole('button', { name: new RegExp(orgName, 'i') }).first();
    await row.waitFor({ state: 'visible', timeout: 5000 });
    await row.scrollIntoViewIfNeeded();
    await row.click();
    await this.page.waitForTimeout(300);
  }

  private chipFor(orgName: string): Locator {
    return this.page.locator('span.rmap-chip').filter({ hasText: orgName }).first();
  }

  async assignOrgToUser(userId: string, orgName: string) {
    await this.rmSearch.fill(userId);
    await this.page.waitForTimeout(500);

    const pencil = this.page.getByRole('button', { name: `Modify organizations for ${userId}` });
    await pencil.waitFor({ state: 'visible', timeout: 5000 });
    await pencil.click();
    await this.page.waitForTimeout(500);

    await this.toggleOrgInModal(orgName);

    await this.page.getByRole('button', { name: 'Save mappings' }).click();
    await this.page.getByRole('button', { name: 'Save mappings' })
      .waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    await this.page.waitForTimeout(1500);

    try {
      await this.chipFor(orgName).waitFor({ state: 'visible', timeout: 15000 });
    } catch (e) {
      const err = await readAppError(this.page);
      if (err) throw new AppDefectError(err.ref, `Assign Org failed: ${err.text}`);
      throw new Error(`Org "${orgName}" did not appear as a tag for user "${userId}".`);
    }

    await this.rmSearch.clear();
    await this.page.waitForTimeout(300);
  }

  async removeOrgFromUser(userId: string, orgName: string) {
    await this.rmSearch.fill(userId);
    await this.page.waitForTimeout(500);

    const pencil = this.page.getByRole('button', { name: `Modify organizations for ${userId}` });
    await pencil.waitFor({ state: 'visible', timeout: 5000 });
    await pencil.click();
    await this.page.waitForTimeout(500);

    await this.toggleOrgInModal(orgName);

    await this.page.getByRole('button', { name: 'Save mappings' }).click();
    await this.page.getByRole('button', { name: 'Save mappings' })
      .waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    await this.page.waitForTimeout(1500);

    await expect(this.chipFor(orgName)).not.toBeVisible({ timeout: 15000 });

    await this.rmSearch.clear();
    await this.page.waitForTimeout(300);
  }
}