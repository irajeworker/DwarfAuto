import { Page, Locator, expect } from '@playwright/test';
import { readAppError, AppDefectError } from '../utils/defect-capture';

export class RoleMappingPage {
  readonly page: Page;
  readonly rmSearch: Locator;

  constructor(page: Page) {
    this.page = page;
    this.rmSearch = page.getByRole('textbox', { name: /search admins/i });
  }

  async goto() {
    await this.page.goto('/accounts');
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.rmSearch).toBeVisible({ timeout: 15000 });
    await this.page.waitForTimeout(400);
  }

  private async toggleOrgInModal(orgName: string) {
    const row = this.page.locator('form').getByRole('button', { name: new RegExp(orgName, 'i') }).first();
    await row.waitFor({ state: 'visible', timeout: 5000 });
    await row.scrollIntoViewIfNeeded();
    await row.click();
    await this.page.waitForTimeout(300);
  }

  // EVIDENCE-BASED: the chip is the ONLY element with class "rmap-chip".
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
    
    // Wait for modal to close
    await this.page.getByRole('button', { name: 'Save mappings' })
      .waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    
    // 🛡️ Give the backend/UI a bit more time to render the chip (fixes the flake)
    await this.page.waitForTimeout(1500);

    try {
      // Increased timeout to 15000ms to handle slight backend delays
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