import { Page, Locator, expect } from '@playwright/test';

export class VodConfigurationPage {
  readonly page: Page;

  // ---- Generic locators ----
  readonly saveChangesBtn: Locator;

  // ---- Storage mode tabs (aliases for backward compatibility with existing spec) ----
  readonly localDriveOption: Locator;   // alias for localDriveTab
  readonly networkShareOption: Locator; // alias for networkShareTab
  readonly localDriveTab: Locator;
  readonly networkShareTab: Locator;

  // ---- Inputs ----
  readonly recordingsRootPath: Locator;
  readonly networkUsername: Locator;
  readonly networkPassword: Locator;
  readonly eyeBtn: Locator;

  // ---- Test connection ----
  readonly testConnectionBtn: Locator;

  // ---- Download limits ----
  readonly downloadLimitsHeading: Locator;
  readonly globalCreditsInput: Locator;
  readonly downloadLimitsToggle: Locator;

  // ---- User credits ----
  readonly userCreditsHeading: Locator;
  readonly searchInput: Locator;

  constructor(page: Page) {
    this.page = page;
    this.saveChangesBtn = page.getByRole('button', { name: 'Save Changes' });

    // 🛡️ EVIDENCE-BASED locators from screenshot
    this.localDriveTab = page.getByRole('button', { name: 'Local drive' });
    this.networkShareTab = page.getByRole('button', { name: 'Network share' });

    // Backward-compatible aliases for existing spec
    this.localDriveOption = this.localDriveTab;
    this.networkShareOption = this.networkShareTab;

    // Recordings root path — input after "Recordings root path" label
    this.recordingsRootPath = page.locator('label').filter({ hasText: /Recordings root path/i })
      .locator('+ input, + * input').first();

    // Network username — input after "Network username" label
    this.networkUsername = page.locator('label').filter({ hasText: /Network username/i })
      .locator('+ input, + * input').first();

    // Network password — input with placeholder about saved password
    this.networkPassword = page.locator('input[placeholder*="saved password"], input[placeholder*="leave blank"]');

    // Eye button next to password
    this.eyeBtn = page.locator('button').filter({ has: page.locator('[class*="eye"]') }).first();

    // Test connection button
    this.testConnectionBtn = page.getByRole('button', { name: 'Test connection' });

    // Download limits section
    this.downloadLimitsHeading = page.locator('h4.vodc-dl-title').first();
    this.globalCreditsInput = page.locator('input[type="number"]').first();

    // ✅ FIX: Use EXACT aria-label from discovery — button has NO text, only aria-label
    // Button [11]: <BUTTON> "" class="pill-toggle on" aria="Toggle download limit"
    this.downloadLimitsToggle = page.getByRole('button', { name: 'Toggle download limit' });

    // User credits section
    this.userCreditsHeading = page.locator('h3.dcm-title').first();
    this.searchInput = page.locator('input[placeholder*="Search user"], input[placeholder*="search"]').first();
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

    await this.page.goto('/config/vod-config', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.saveChangesBtn).toBeVisible({ timeout: 10000 });
    await this.page.waitForTimeout(1000);
  }

  async selectLocalDrive() {
    await this.localDriveTab.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async selectNetworkShare() {
    await this.networkShareTab.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async fillRecordingsPath(path: string) {
    await this.recordingsRootPath.fill(path);
    await this.page.waitForTimeout(300);
  }

  // 🛡️ FIX: Add back fillNetworkPath method that spec calls
  async fillNetworkPath(path: string) {
    await this.recordingsRootPath.fill(path);
    await this.page.waitForTimeout(300);
  }

  async fillNetworkCredentials(username: string, password: string) {
    await this.networkUsername.fill(username);
    await this.networkPassword.fill(password);
    await this.page.waitForTimeout(300);
  }

  async clickTestConnection() {
    await this.testConnectionBtn.click({ force: true });
    await this.page.waitForTimeout(2000);
  }

  async getTestConnectionResult(): Promise<string> {
    const bodyText = await this.page.locator('body').innerText();
    const match = bodyText.match(/success|failed|error|connected|not connected/i);
    return match ? match[0] : '';
  }

  async toggleDownloadLimits(): Promise<boolean> {
    // ✅ FIX: Return false if toggle not found instead of throwing
    const isVisible = await this.downloadLimitsToggle.isVisible({ timeout: 3000 }).catch(() => false);
    if (!isVisible) {
      console.log('[VOD] ⚠️ Download Limits toggle not found — may be hidden or use different UI');
      return false;
    }

    try {
      await this.downloadLimitsToggle.click({ force: true });
      await this.page.waitForTimeout(800);
      return true;
    } catch {
      console.log('[VOD] ⚠️ Failed to click Download Limits toggle');
      return false;
    }
  }

  async isDownloadLimitsEnabled(): Promise<boolean> {
    // ✅ FIX: Check className for "on" state (from discovery: class="pill-toggle on")
    const isVisible = await this.downloadLimitsToggle.isVisible({ timeout: 3000 }).catch(() => false);
    if (!isVisible) return false;

    try {
      const cls = await this.downloadLimitsToggle.evaluate(el => el.className);
      return cls.includes('on');
    } catch {
      return false;
    }
  }

  async fillGlobalCredits(credits: string) {
    await this.globalCreditsInput.fill(credits);
    await this.page.waitForTimeout(300);
  }

  async searchUser(name: string) {
    await this.searchInput.fill(name);
    await this.page.waitForTimeout(1000);
  }

  rowExceptionInput(userName: string): Locator {
    return this.page.locator(`tr, [class*="row"]`).filter({ hasText: userName })
      .locator('input[type="number"], input').first();
  }

  rowSetBtn(userName: string): Locator {
    return this.page.locator(`tr, [class*="row"]`).filter({ hasText: userName })
      .locator('button').filter({ hasText: /set/i }).first();
  }

  rowSaveBtn(userName: string): Locator {
    return this.page.locator(`tr, [class*="row"]`).filter({ hasText: userName })
      .locator('button').filter({ hasText: /save/i }).first();
  }

  async saveChanges(): Promise<{ success: boolean; toast: string }> {
    const enabled = await this.saveChangesBtn.isEnabled().catch(() => false);
    if (!enabled) return { success: false, toast: 'Save button was disabled' };

    await this.saveChangesBtn.click({ force: true });
    await this.page.waitForTimeout(1500);

    let toast = '';
    const toastEl = this.page.locator('[class*="toast"], [role="status"]').first();
    if (await toastEl.isVisible({ timeout: 1000 }).catch(() => false)) {
      toast = (await toastEl.innerText()).trim();
    } else {
      const body = await this.page.locator('body').innerText();
      const m = body.match(/saved|success/i);
      toast = m ? m[0] : '';
    }

    const disabled = await this.saveChangesBtn.isDisabled().catch(() => false);
    return { success: disabled, toast };
  }

  async isSaveDisabled(): Promise<boolean> {
    return await this.saveChangesBtn.isDisabled();
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }
}