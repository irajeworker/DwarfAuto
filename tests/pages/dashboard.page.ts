import { Page, Locator, expect } from '@playwright/test';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export class DashboardPage {
  readonly page: Page;
  readonly userChip: Locator;
  readonly roleBadge: Locator;

  constructor(page: Page) {
    this.page = page;
    this.userChip = page.getByText(/dwarfsusr|yoo|sahil/i).first();
    this.roleBadge = page.getByText(/SUPER ADMIN|ORG ADMIN/i).first();
  }

  async goto() {
    await this.page.goto('/dashboard');
    await this.page.waitForLoadState('domcontentloaded');
  }

  // Each stat card is a BUTTON named e.g. "Sign-ins — open details"
  private cardButton(cardName: string): Locator {
    return this.page
      .getByRole('button', { name: new RegExp(`^${esc(cardName)}`) })
      .first();
  }

  async verifyStatCardVisible(cardName: string) {
    await expect(this.cardButton(cardName)).toBeVisible({ timeout: 10000 });
  }

  async getStatCardValue(cardName: string): Promise<string> {
    const raw = (await this.cardButton(cardName).innerText()).replace(/\s+/g, ' ');
    // 1) "X/Y" format (Enrolled endpoints)
    const slash = raw.match(/(\d+)\s*\/\s*(\d+)/);
    if (slash) return `${slash[1]}/${slash[2]}`;
    // 2) the big number that follows "7 days" / "7 months"
    const m = raw.match(/(?:days|months)\s*(\d+)/);
    if (m) return m[1];
    // 3) fallback: first standalone integer
    return raw.match(/\b\d+\b/)?.[0] ?? '';
  }
}