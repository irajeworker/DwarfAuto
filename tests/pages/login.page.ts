import { Page, expect } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly userIdInput: ReturnType<Page['getByPlaceholder']>;
  readonly passwordInput: ReturnType<Page['getByPlaceholder']>;
  readonly getStartedBtn: ReturnType<Page['getByRole']>;

  constructor(page: Page) {
    this.page = page;
    this.userIdInput = page.getByPlaceholder('Enter your ID');
    this.passwordInput = page.getByPlaceholder('Enter your password');
    this.getStartedBtn = page.getByRole('button', { name: 'Get Started' });
  }

  async goto() {
    await this.page.goto('/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  }

  async login(userId: string, password: string, domain: string = 'dwarf.local') {
    await this.goto();

    await this.userIdInput.fill(userId);
    await this.passwordInput.fill(password);

    const nativeSelect = this.page.locator('select');
    if (await nativeSelect.count() > 0) {
      await nativeSelect.first().selectOption({ label: domain });
    } else {
      const trigger = this.page.locator('text=/^(test-domain|dwarf\\.local)/').first();
      await trigger.click();
      await this.page.getByText(domain, { exact: true }).click();
    }

    await this.getStartedBtn.click();

    try {
      await this.page.waitForURL('**/dashboard', { timeout: 15000 });
    } catch {
      const finalUrl = this.page.url();
      const bodyText = (await this.page.locator('body').innerText().catch(() => ''))
        .replace(/\s+/g, ' ').slice(0, 300);
      throw new Error(
        `LOGIN FAILED for "${userId}" (domain "${domain}").\n` +
        `  Final URL : ${finalUrl}\n` +
        `  Page text : ${bodyText}`
      );
    }
  }

  async expectLoggedIn(expectedUserId: string, expectedRole: string) {
    await expect(this.page.getByText(expectedUserId).first()).toBeVisible({ timeout: 15000 });
    await expect(this.page.getByText(expectedRole, { exact: false }).first()).toBeVisible();
  }
}