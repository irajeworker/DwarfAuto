import { Page, Locator, expect } from '@playwright/test';
import { readAppError, AppDefectError } from '../utils/defect-capture';

export class UsersPage {
  readonly page: Page;
  readonly userCreateBtn: Locator;
  readonly userSearch: Locator;
  readonly rmSearch: Locator;

  constructor(page: Page) {
    this.page = page;
    this.userCreateBtn = page.getByRole('button', { name: 'Create' }).nth(1);
    this.userSearch = page.getByRole('textbox', { name: /search users/i });
    this.rmSearch = page.getByRole('textbox', { name: /search admins/i });
  }

  async goto() {
    await this.page.goto('/accounts');
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.userSearch).toBeVisible({ timeout: 5000 });
  }

  private async selectDropdown(triggerText: string, optionText: string) {
    const trigger = this.page.locator('form').getByText(new RegExp(triggerText, 'i')).first();
    await trigger.click({ force: true });
    await this.page.waitForTimeout(200);
    const option = this.page.locator('form').getByText(optionText, { exact: true }).first()
      .or(this.page.getByRole('option', { name: optionText }).first());
    await option.click({ force: true });
    await this.page.waitForTimeout(100);
  }

  async createUser(userId: string, alias: string, email: string, contact: string, role: string, timezone: string) {
    await this.userCreateBtn.click();
    await expect(this.page.getByRole('heading', { name: /create user/i })).toBeVisible({ timeout: 5000 });

    await this.page.getByRole('textbox', { name: /jdoe/i }).first().fill(userId);
    await this.page.getByRole('textbox', { name: /john doe/i }).first().fill(alias);
    await this.page.getByRole('textbox', { name: /jdoe@iraje.com/i }).first().fill(email);
    await this.page.getByRole('textbox', { name: /9876543210/i }).first().fill(contact);

    await this.selectDropdown('Org Admin|Super Admin', role);
    await this.selectDropdown('UTC', timezone);

    await this.page.locator('form').getByRole('button', { name: 'Create' }).click();

    await this.userSearch.fill(userId);
    await this.page.waitForTimeout(300);
    const row = this.page.getByRole('button', { name: `Actions for ${userId}`, exact: true });
    
    try {
      await row.waitFor({ state: 'visible', timeout: 5000 });
    } catch (e) {
      const err = await readAppError(this.page);
      if (err) throw new AppDefectError(err.ref, `Create User failed: ${err.text}`);
      throw new Error(`Create User "${userId}" not found after filtering.`);
    }
    await this.userSearch.clear();
    // ❌ REMOVED: await this.dismissToasts(); - This was causing the 1.8s hang
  }

  async deleteUser(userId: string) {
    await this.userSearch.fill(userId);
    await this.page.waitForTimeout(300);
    
    const actionsBtn = this.page.getByRole('button', { name: `Actions for ${userId}`, exact: true });
    await expect(actionsBtn).toBeVisible({ timeout: 5000 });

    await actionsBtn.click({ force: true });
    await this.page.waitForTimeout(300);

    const menuDelete = this.page.getByRole('button', { name: 'Delete', exact: true }).filter({ visible: true }).first();
    await menuDelete.click({ force: true });
    await this.page.waitForTimeout(300);

    const modalDelete = this.page.getByRole('button', { name: 'Delete', exact: true }).filter({ visible: true }).first();
    await modalDelete.click({ force: true });

    const successToast = this.page.getByText(/deleted successfully/i);
    const outcome = await Promise.race([
      actionsBtn.waitFor({ state: 'hidden', timeout: 5000 }).then(() => 'ok'),
      successToast.waitFor({ state: 'visible', timeout: 5000 }).then(() => 'ok'),
    ]).catch(() => 'timeout');

    if (outcome !== 'ok') {
      throw new Error(`Delete User "${userId}" did not remove the row.`);
    }

    await this.userSearch.clear();
  }

  async assertRemovedFromRoleMapping(userId: string) {
    await this.rmSearch.fill(userId);
    await this.page.waitForTimeout(300);
    await expect(this.page.getByText(userId, { exact: true }).first()).not.toBeVisible({ timeout: 5000 });
    await this.rmSearch.clear();
  }
}