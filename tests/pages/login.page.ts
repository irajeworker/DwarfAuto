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
      // 🛡️ FIX: Find the dropdown trigger (the visible element that shows current domain)
      // The trigger is usually a button or div that displays the current domain name
      const trigger = this.page.locator('.dwarf-select-trigger, [class*="select-trigger"], [class*="dropdown-trigger"]').first();
      const triggerVisible = await trigger.isVisible({ timeout: 3000 }).catch(() => false);
      
      if (triggerVisible) {
        // Click the trigger to open dropdown
        await trigger.click();
        await this.page.waitForTimeout(500);
      } else {
        // Fallback: try clicking any element that shows the domain name
        const domainDisplay = this.page.getByText(domain, { exact: true }).first();
        await domainDisplay.click();
        await this.page.waitForTimeout(500);
      }

      // Now wait for the dropdown option to become visible
      const domainOption = this.page.getByText(domain, { exact: true }).first();
      await expect(domainOption).toBeVisible({ timeout: 5000 });
      await domainOption.click();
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