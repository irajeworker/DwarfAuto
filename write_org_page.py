content = r"""import { Page, Locator, expect } from '@playwright/test';
import { readAppError, AppDefectError } from '../utils/defect-capture';

export class OrganizationsPage {
  readonly page: Page;
  readonly orgCreateBtn: Locator;
  readonly userCreateBtn: Locator;
  readonly orgSearch: Locator;
  readonly userSearch: Locator;

  constructor(page: Page) {
    this.page = page;
    this.orgCreateBtn  = page.getByRole('button', { name: 'Create' }).first();
    this.userCreateBtn = page.getByRole('button', { name: 'Create' }).nth(1);
    this.orgSearch  = page.getByRole('textbox', { name: /search organizations/i });
    this.userSearch = page.getByRole('textbox', { name: /search users/i });
  }

  async goto() {
    await this.page.goto('/', { waitUntil: 'networkidle', timeout: 30000 });
    await this.page.waitForTimeout(1500);

    const isOnLogin = await this.page.locator('input[placeholder="Enter your ID"]').first()
      .isVisible({ timeout: 2000 }).catch(() => false);

    if (isOnLogin) {
      console.log('[OrganizationsPage] Detected logout - re-logging in');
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

    let onPage = await this.orgSearch.isVisible().catch(() => false);
    if (!onPage) {
      await this.page.getByRole('link', { name: 'Account Manager' }).first().click().catch(() => {});
      await this.page.waitForLoadState('domcontentloaded');
    }
    await expect(this.orgSearch).toBeVisible({ timeout: 15000 });
    await this.page.waitForTimeout(400);
  }

  private orgNameField() {
    return this.page.getByRole('textbox', { name: /andheri/i })
      .or(this.page.getByPlaceholder(/andheri/i))
      .or(this.page.getByLabel(/organization name/i)).first();
  }

  private orgDescField() {
    return this.page.getByRole('textbox', { name: /mumbai hq branch/i })
      .or(this.page.getByPlaceholder(/mumbai hq branch/i))
      .or(this.page.getByLabel(/description/i)).first();
  }

  private async selectTimezone(tz: string) {
    await this.page.getByText(/UTC \(UTC\+00:00\)/).first().click();
    await this.page.waitForTimeout(300);
    const key = tz.includes('/') ? tz.split('/')[1].split(' ')[0].toLowerCase() : tz.toLowerCase();
    const search = this.page.getByPlaceholder(/search city or region/i);
    if (await search.count()) { await search.fill(key); await this.page.waitForTimeout(300); }
    await this.page.getByText(tz, { exact: true }).first().click();
    await this.page.waitForTimeout(200);
  }

  async createOrganization(name: string, timezone: string, description: string) {
    await this.orgCreateBtn.click();
    await expect(this.page.getByRole('heading', { name: /create organization/i })).toBeVisible({ timeout: 5000 });
    await this.orgNameField().fill(name);
    await this.selectTimezone(timezone);
    if (description) await this.orgDescField().fill(description);
    await this.page.locator('form').getByRole('button', { name: 'Create' }).click();

    await this.orgSearch.fill(name);
    await this.page.waitForTimeout(500);
    const row = this.page.getByRole('button', { name: `Actions for ${name}`, exact: true });
    try {
      await row.waitFor({ state: 'visible', timeout: 10000 });
    } catch {
      const err = await readAppError(this.page);
      if (err) throw new AppDefectError(err.ref, `Create failed: ${err.text}`);
      throw new Error(`Create org "${name}" not found after filtering.`);
    }
    await this.orgSearch.clear();
    await this.page.waitForTimeout(300);
  }

  async deleteOrganization(name: string) {
    await this.orgSearch.fill(name);
    await this.page.waitForTimeout(500);
    const actionsBtn = this.page.getByRole('button', { name: `Actions for ${name}`, exact: true });
    await actionsBtn.click();
    await this.page.getByRole('button', { name: 'Delete', exact: true }).first().click();
    await this.page.waitForTimeout(400);

    const modal = this.page.locator('div').filter({ hasText: /delete organization\?/i }).last();
    await modal.getByRole('button', { name: 'Delete', exact: true }).click();

    const toast = this.page.getByText(/unexpected error occurred/i);
    const outcome = await Promise.race([
      actionsBtn.waitFor({ state: 'hidden', timeout: 8000 }).then(() => 'ok'),
      toast.waitFor({ state: 'visible', timeout: 8000 }).then(() => 'defect'),
    ]).catch(() => 'timeout');

    if (outcome === 'defect') {
      const err = await readAppError(this.page);
      throw new AppDefectError(err?.ref || 'NO-REF', `Delete failed: ${err?.text || 'app error'}`);
    }
    if (outcome !== 'ok') throw new Error(`Delete of "${name}" did not remove the row.`);
    await this.orgSearch.clear();
    await this.page.waitForTimeout(300);
  }

  async searchOrganizations(query: string) {
    await this.orgSearch.fill(query);
    await this.page.waitForTimeout(500);
  }
}
"""

with open(r'tests\pages\organizations.page.ts', 'w', encoding='utf-8') as f:
    f.write(content)

print('✅ organizations.page.ts written correctly')