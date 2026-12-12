import { Page, Locator, expect } from '@playwright/test';

export class AlertsPage {
  readonly page: Page;

  // ---- Generic locators (matrix / channels / recipients) ----
  readonly matrixCard: Locator;
  readonly rows: Locator;
  readonly banner: Locator;
  readonly saveChangesBtn: Locator;
  readonly bell: Locator;

  // ---- Named locators your original spec expects ----
  readonly endpointOfflineEmailToggle: Locator;
  readonly detailsForEndpointOfflineBtn: Locator;
  readonly extraEmailInput: Locator;
  readonly addEmailBtn: Locator;
  readonly resetToDefaultsBtn: Locator;

  // ---- Aliases used by the extended tests ----
  readonly resetBtn: Locator;
  readonly emailInput: Locator;
  readonly addBtn: Locator;
  readonly chips: Locator;

  constructor(page: Page) {
    this.page = page;

    // Matrix card is the FIRST .al-card (Delivery channels + Recipients are siblings)
    this.matrixCard = page.locator('.al-card').first();
    this.rows = page.locator('.al-row');
    this.banner = page.getByText(/Email is on for \d+ events/i).first();
    this.saveChangesBtn = page.getByRole('button', { name: 'Save Changes' });
    this.bell = page.getByRole('button', { name: 'Notifications' });

    // Named helpers (exact accessible names from discovery)
    this.endpointOfflineEmailToggle = page.getByRole('button', { name: 'Endpoint offline: email', exact: true });
    this.detailsForEndpointOfflineBtn = page.getByRole('button', { name: 'Details for Endpoint offline', exact: true });
    this.extraEmailInput = page.locator('input[placeholder="name@company.com"]');
    this.addEmailBtn = page.locator('button.al-add-btn');
    this.resetToDefaultsBtn = page.getByRole('button', { name: 'Reset to defaults', exact: true });

    // Aliases
    this.resetBtn = this.resetToDefaultsBtn;
    this.emailInput = this.extraEmailInput;
    this.addBtn = this.addEmailBtn;
    this.chips = page.locator('.al-chip');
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

    await this.page.goto('/config/alerts', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.matrixCard).toBeVisible({ timeout: 10000 });
    await this.page.waitForTimeout(1000);
  }

  // ============================================================
  // GENERIC tick / chevron helpers (aria-label = "<Event>: <channel>" / "Details for <Event>")
  // ============================================================
  tick(event: string, channel: 'in-app' | 'email'): Locator {
    return this.page.getByRole('button', { name: `${event}: ${channel}` });
  }

  async isTickOn(event: string, channel: 'in-app' | 'email'): Promise<boolean> {
    const cls = await this.tick(event, channel).evaluate(el => el.className);
    return cls.includes('on');
  }

  async toggleTick(event: string, channel: 'in-app' | 'email') {
    await this.tick(event, channel).click({ force: true });
    await this.page.waitForTimeout(300);
  }

  async emailOnCount(): Promise<number> {
    return await this.matrixCard.locator('button.al-tick.on[aria-label*=": email"]').count();
  }

  chev(event: string): Locator {
    return this.page.getByRole('button', { name: `Details for ${event}` });
  }

  async expandEvent(event: string) {
    await this.chev(event).click({ force: true });
    await this.page.waitForTimeout(600);
  }

  async collapseEvent(event: string) {
    await this.chev(event).click({ force: true });
    await this.page.waitForTimeout(400);
  }

  async isExpanded(event: string): Promise<boolean> {
    return (await this.chev(event).getAttribute('aria-expanded')) === 'true';
  }

  // Threshold number inputs live ONLY inside the matrix card
  getThresholdInputs(): Locator {
    return this.matrixCard.locator('input[type="number"]');
  }

  // ============================================================
  // NAMED helpers your original spec calls
  // ============================================================
  async toggleEndpointOfflineEmail() {
    await this.endpointOfflineEmailToggle.click({ force: true });
    await this.page.waitForTimeout(300);
  }

  async expandEndpointOfflineDetails() {
    await this.detailsForEndpointOfflineBtn.click({ force: true });
    await this.page.waitForTimeout(600);
  }

  /** Returns false if no threshold input exists (feature gap) so callers can soft-skip. */
  async fillOfflineMinutes(val: string): Promise<boolean> {
    const inputs = this.getThresholdInputs();
    if ((await inputs.count()) === 0) return false;
    await inputs.first().fill(val);
    await this.page.waitForTimeout(300);
    return true;
  }

  async addExtraEmail(email: string) {
    await this.extraEmailInput.fill(email);
    await this.addEmailBtn.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async clickResetToDefaults() {
    await this.resetToDefaultsBtn.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async saveChanges(): Promise<{ success: boolean }> {
    const enabled = await this.saveChangesBtn.isEnabled().catch(() => false);
    if (!enabled) return { success: false };
    await this.saveChangesBtn.click({ force: true });
    await this.page.waitForTimeout(1500);
    const disabled = await this.saveChangesBtn.isDisabled().catch(() => false);
    return { success: disabled };
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }
}