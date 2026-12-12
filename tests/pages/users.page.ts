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
    // 🛡️ Re-login if previous test logged out
    const isOnLogin = await this.page.locator('input[placeholder="Enter your ID"]').first()
      .isVisible({ timeout: 2000 }).catch(() => false);

    if (isOnLogin) {
      console.log('[UsersPage] Detected logout - re-logging in');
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

    // Navigate to Account Manager and click Users tab
    await this.page.goto('/accounts', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForTimeout(2000);

    // Click Users tab if not already active
    const bodyText = await this.page.locator('body').innerText();
    if (!bodyText.includes('Search users')) {
      console.log('[UsersPage] Clicking Users tab');
      await this.page.getByRole('link', { name: /Account Manager/i }).first().click({ force: true });
      await this.page.waitForTimeout(1000);
      // Look for Users section/tab
      const usersTab = this.page.getByText('Users').first();
      if (await usersTab.isVisible({ timeout: 3000 }).catch(() => false)) {
        await usersTab.click({ force: true });
        await this.page.waitForTimeout(1000);
      }
    }

    await expect(this.userSearch).toBeVisible({ timeout: 10000 });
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