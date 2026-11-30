import { Page, Locator, expect } from '@playwright/test';
import { readAppError } from '../../utils/defect-capture';

export class AdminConfigBasePage {
  readonly page: Page;
  readonly saveChangesBtn: Locator;
  readonly allModulesBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    this.saveChangesBtn = page.getByRole('button', { name: 'Save Changes', exact: true });
    this.allModulesBtn = page.getByRole('button', { name: /All Modules/i });
  }

  async gotoConfigHub() {
    await this.page.goto('/config', { waitUntil: 'domcontentloaded' });
    await expect(this.page.getByPlaceholder('Search a module...')).toBeVisible({ timeout: 15000 });
  }

  async gotoSubModule(tabName: string) {
    const routeMap: Record<string, string> = {
      'SMS Gateway': '/config/sms-gateway',
      'Email Gateway': '/config/email-gateway',
      'MFA Configure': '/config/mfa-configure',
      'Alerts': '/config/alerts',
      'Domain Controller': '/config/domain-controller',
      'License': '/config/license',
      'VOD Configuration': '/config/vod-config',
      'BCP': '/config/bcp',
    };
    const route = routeMap[tabName];
    if (!route) throw new Error(`Unknown sub-module: ${tabName}`);

    await this.page.goto(route, { waitUntil: 'domcontentloaded' });

    const outcome = await Promise.race([
      this.allModulesBtn.waitFor({ state: 'visible', timeout: 15000 }).then(() => 'content'),
      this.page.waitForURL('**/login', { timeout: 15000 }).then(() => 'login'),
    ]).catch(() => 'timeout');

    if (outcome === 'login') {
      throw new Error(
        `SESSION REJECTED: "${tabName}" redirected to /login. ` +
        `The saved auth token is invalid on ${this.page.url().split('/').slice(0, 3).join('/')}.`
      );
    }
    if (outcome !== 'content') {
      throw new Error(`"${tabName}" did not render (URL: ${this.page.url()}).`);
    }
  }

  async isSaveEnabled(): Promise<boolean> {
    return this.saveChangesBtn.isEnabled();
  }

  async saveChanges(): Promise<{ success: boolean; toast?: string; defectRef?: string }> {
    await this.saveChangesBtn.click();
    
    // 🛡️ FIX: Use expect().toBeDisabled() instead of waitFor({ state: 'disabled' })
    await expect(this.saveChangesBtn).toBeDisabled({ timeout: 10000 }).catch(() => {});
    await this.page.waitForTimeout(1000);

    if (await this.saveChangesBtn.isDisabled()) {
      return { success: true, toast: 'Success (button disabled)' };
    }

    const errorToast = this.page
      .locator('.toast-container, [role="alert"], div[class*="toast"]')
      .filter({ hasText: /error|unexpected/i });
    if (await errorToast.isVisible({ timeout: 2000 }).catch(() => false)) {
      const err = await readAppError(this.page);
      const text = await errorToast.textContent().catch(() => '') || '';
      return { success: false, defectRef: err?.ref, toast: text };
    }
    return { success: false, toast: 'timeout' };
  }

  async waitForSaveDisabled(timeout = 5000) {
    // 🛡️ FIX: Use expect().toBeDisabled() instead of waitFor({ state: 'disabled' })
    await expect(this.saveChangesBtn).toBeDisabled({ timeout });
  }

  async backToHub() {
    await this.allModulesBtn.click();
    await this.page.waitForLoadState('domcontentloaded');
  }
}