import { Page, Locator, expect } from '@playwright/test';
import { AdminConfigBasePage } from './admin-config-base.page';

export class BcpPage extends AdminConfigBasePage {
  readonly openBtn: Locator;
  readonly backupsHeading: Locator;
  readonly nightlyToggle: Locator;
  readonly downloadBtn: Locator;
  readonly sendBtn: Locator;
  readonly emailHeading: Locator;
  readonly emailToggle: Locator;
  readonly driveHeading: Locator;
  readonly driveToggle: Locator;
  readonly recipientInput: Locator;
  readonly folderPathInput: Locator;
  readonly shareUsernameInput: Locator;
  readonly sharePasswordInput: Locator;

  constructor(page: Page) {
    super(page);

    // Hub gate: "Open" is a div/link, not a button role → use getByText
    this.openBtn = page.getByText(/^open/i).first();
    this.backupsHeading = page.getByText('Database backups', { exact: true }).first();

    // 🛡️ FIX (from dump): toggles are aria-pressed buttons, NOT role=switch
    // Order: nightly (1st), email (2nd), drive (3rd)
    this.nightlyToggle = page.locator('button[aria-pressed]').first();
    this.emailHeading = page.getByText('Email', { exact: true }).first();
    this.emailToggle = this.emailHeading.locator('xpath=following::button[1]');
    this.driveHeading = page.getByText('Drive', { exact: true }).first();
    this.driveToggle = this.driveHeading.locator('xpath=following::button[1]');

    // Action buttons (exact text from dump)
    this.downloadBtn = page.getByRole('button', { name: 'Download backup now' });
    this.sendBtn = page.getByRole('button', { name: 'Send now (to enabled channels)' });

    // Inputs (exact placeholders from dump)
    this.recipientInput = page.getByPlaceholder(/Enter or comma to add/i);
    this.folderPathInput = page.getByPlaceholder(/dwarf-backups/i);
    this.shareUsernameInput = page.getByText('Share username', { exact: false }).first().locator('xpath=following::input[1]');
    this.sharePasswordInput = page.getByPlaceholder('Enter password');
  }

  async goto() {
    await this.gotoSubModule('BCP');

    // Click "Open" if we're on the hub card (lenient: getByText matches div/a)
    const hasOpen = await this.openBtn.isVisible().catch(() => false);
    if (hasOpen) {
      await this.openBtn.click({ timeout: 5000 }).catch(() => {});
      await this.page.waitForTimeout(800);
    }

    // Wait for the real settings page
    await expect(this.nightlyToggle).toBeVisible({ timeout: 10000 });
  }

  async toggleNightly() {
    await this.nightlyToggle.click();
    await this.page.waitForTimeout(400);
  }

  async clickDownload() {
    await this.downloadBtn.click();
    await this.page.waitForTimeout(1000);
  }

  async clickSend() {
    await this.sendBtn.click();
    await this.page.waitForTimeout(1000);
  }

  async toggleEmail() {
    await this.emailToggle.click();
    await this.page.waitForTimeout(400);
  }

  async toggleDrive() {
    await this.driveToggle.click();
    await this.page.waitForTimeout(400);
  }

  async addRecipient(email: string) {
    await this.recipientInput.fill(email);
    await this.recipientInput.press('Enter');
    await this.page.waitForTimeout(500);
  }

  async fillDrivePath(path: string) {
    await this.folderPathInput.click();
    await this.folderPathInput.fill(path);
    await this.folderPathInput.press('Tab');
    await this.page.waitForTimeout(300);
  }
}