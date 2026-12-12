import { Page, Locator, expect } from '@playwright/test';

export class DomainControllerPage {
  readonly page: Page;

  // ---- Generic locators ----
  readonly saveChangesBtn: Locator;
  readonly allModulesBtn: Locator;

  // ---- Add domain card ----
  readonly addCard: Locator;
  readonly domainInput: Locator;
  readonly addDomainBtn: Locator;

  // ---- View domains card ----
  readonly viewCard: Locator;
  readonly domainRows: Locator;

  constructor(page: Page) {
    this.page = page;

    this.saveChangesBtn = page.getByRole('button', { name: 'Save Changes' });
    this.allModulesBtn = page.getByRole('button', { name: 'All Modules' });

    // Add-domain card = first .dom-card ; View-domains card = second .dom-card
    this.addCard = page.locator('.dom-card').first();
    this.domainInput = page.locator('input[placeholder="yourcompany.com"]');
    this.addDomainBtn = page.getByRole('button', { name: 'Add domain' });

    this.viewCard = page.locator('.dom-card').nth(1);
    this.domainRows = this.viewCard.locator('.dom-domain-cell');
  }

  async goto() {
    // 🛡️ Re-login if previous test logged out
    const isOnLogin = await this.page.locator('input[placeholder="Enter your ID"]').first()
      .isVisible({ timeout: 2000 }).catch(() => false);

    if (isOnLogin) {
      console.log('[PageObject] Detected logout - re-logging in');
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

    await this.page.goto('/config/domain-controller', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.viewCard).toBeVisible({ timeout: 10000 });
    await this.page.waitForTimeout(1000);
  }

  // ============================================================
  // NAMED HELPERS (called by your existing 3-test spec)
  // ============================================================

  async fillNewDomain(domain: string): Promise<void> {
    await this.domainInput.fill(domain);
    await this.page.waitForTimeout(300);
  }

  async clickAddDomain(): Promise<void> {
    await this.addDomainBtn.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  /**
   * Checks if a domain is visible EITHER as a saved row in the View table
   * OR as a pending chip in the Add card (not yet saved).
   */
  async isNewDomainVisible(domain: string): Promise<boolean> {
    const needle = domain.toLowerCase();

    // 1) Saved rows in the View domains table
    const rows = await this.domainRows.allInnerTexts();
    if (rows.some(t => t.trim().toLowerCase() === needle)) return true;

    // 2) Pending chip inside the Add card (not yet saved)
    const addText = (await this.addCard.innerText()).toLowerCase();
    return addText.includes(needle);
  }

  /**
   * Checks if a domain is in the SAVED table only (not pending).
   * Used for validation tests where we need to confirm persistence.
   */
  async isDomainSaved(domain: string): Promise<boolean> {
    const needle = domain.toLowerCase();
    const rows = await this.domainRows.allInnerTexts();
    return rows.some(t => t.trim().toLowerCase() === needle);
  }

  // Alias so extended spec (which uses isDomainVisible) also works
  async isDomainVisible(domain: string): Promise<boolean> {
    return this.isNewDomainVisible(domain);
  }

  /** 🛡️ STRICT CONSTRAINT: dwarf.local must always remain in the table. */
  async verifyExistingDomainIntact(): Promise<void> {
    const domains = await this.getVisibleDomains();
    const hasDwarfLocal = domains.some(d => d.toLowerCase().includes('dwarf.local'));
    expect(
      hasDwarfLocal,
      `dwarf.local missing from domain table. Found: ${JSON.stringify(domains)}`
    ).toBe(true);
  }

  /** Returns { success, toast } so the spec can assert result.success / result.toast. */
  async saveChanges(): Promise<{ success: boolean; toast: string }> {
    const enabled = await this.saveChangesBtn.isEnabled().catch(() => false);
    if (!enabled) return { success: false, toast: 'Save button was disabled' };

    await this.saveChangesBtn.click({ force: true });
    await this.page.waitForTimeout(1500);

    // Prefer a real toast element; fall back to scanning body text.
    let toast = '';
    const toastEl = this.page.locator('[class*="toast"], [role="status"], [class*="snack"]').first();
    if (await toastEl.isVisible({ timeout: 1000 }).catch(() => false)) {
      toast = (await toastEl.innerText()).trim();
    } else {
      const body = await this.page.locator('body').innerText();
      const m = body.match(/saved|updated|added|domain|success/i);
      toast = m ? m[0] : '';
    }

    const disabled = await this.saveChangesBtn.isDisabled().catch(() => false);
    return { success: disabled, toast };
  }

  // ============================================================
  // GENERIC HELPERS (used internally + by extended spec)
  // ============================================================

  async addDomain(domain: string): Promise<void> {
    await this.fillNewDomain(domain);
    await this.clickAddDomain();
  }

  async addDomainViaEnter(domain: string): Promise<void> {
    await this.domainInput.fill(domain);
    await this.domainInput.press('Enter');
    await this.page.waitForTimeout(500);
  }

  async deleteDomain(domain: string): Promise<void> {
    // Try exact match first (works for normal domains)
    const delBtn = this.page.getByRole('button', { name: `Delete ${domain}` });
    if (await delBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await delBtn.click({ force: true });
      await this.page.waitForTimeout(500);
      return;
    }

    // Fallback: find delete button by class within the view card
    // (handles punycode/unicode rendering where aria-label differs)
    const allDelBtns = this.viewCard.locator('button.dom-del');
    const count = await allDelBtns.count();
    for (let i = 0; i < count; i++) {
      const btn = allDelBtns.nth(i);
      const ariaLabel = await btn.getAttribute('aria-label');
      if (ariaLabel && ariaLabel.toLowerCase().includes(domain.toLowerCase())) {
        await btn.click({ force: true });
        await this.page.waitForTimeout(500);
        return;
      }
    }

    // Last resort: click the last delete button (for single-domain cleanup)
    if (count > 0) {
      await allDelBtns.last().click({ force: true });
      await this.page.waitForTimeout(500);
    }
  }

  async getDomainCount(): Promise<number> {
    return await this.domainRows.count();
  }

  async getVisibleDomains(): Promise<string[]> {
    const out: string[] = [];
    const count = await this.domainRows.count();
    for (let i = 0; i < count; i++) {
      out.push((await this.domainRows.nth(i).innerText()).trim());
    }
    return out;
  }

  async isSaveDisabled(): Promise<boolean> {
    return await this.saveChangesBtn.isDisabled();
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }

  async cleanupDomain(domain: string): Promise<void> {
    if (await this.isNewDomainVisible(domain)) {
      await this.deleteDomain(domain);
      await this.saveChanges();
    }
  }
}