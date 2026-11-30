import { Page, Locator, expect } from '@playwright/test';
import { AdminConfigBasePage } from './admin-config-base.page';

export class VodConfigurationPage extends AdminConfigBasePage {
  readonly localDriveOption: Locator;
  readonly networkShareOption: Locator;
  readonly recordingsRootPath: Locator;
  readonly networkUsername: Locator;
  readonly networkPassword: Locator;
  readonly testConnectionBtn: Locator;

  readonly downloadLimitsHeading: Locator;
  readonly downloadLimitsToggle: Locator;
  readonly globalCreditsInput: Locator;
  readonly resetDaysInput: Locator;

  readonly userCreditsHeading: Locator;
  readonly searchUserInput: Locator;

  constructor(page: Page) {
    super(page);

    this.localDriveOption = page.getByRole('button', { name: 'Local drive', exact: true }).or(page.getByText('Local drive', { exact: true }));
    this.networkShareOption = page.getByRole('button', { name: 'Network share', exact: true }).or(page.getByText('Network share', { exact: true }));

    this.recordingsRootPath = page.getByText('Recordings root path', { exact: true }).locator('xpath=following::input[1]');
    this.networkUsername = page.getByText('Network username', { exact: true }).locator('xpath=following::input[1]');
    this.networkPassword = page
      .getByPlaceholder(/Using saved password/i)
      .or(page.getByText('Network password', { exact: true }).locator('xpath=following::input[1]'));

    this.testConnectionBtn = page.getByRole('button', { name: 'Test connection' });

    this.downloadLimitsHeading = page.getByText('Download limits', { exact: true });
    this.downloadLimitsToggle = page.getByLabel('Toggle download limit', { exact: true })
      .or(page.locator('button.pill-toggle'))
      .first();
    this.globalCreditsInput = page.getByText('Global credits (per cycle)', { exact: true }).locator('xpath=following::input[1]');
    this.resetDaysInput = page.getByText('Reset every (days)', { exact: true }).locator('xpath=following::input[1]');

    this.userCreditsHeading = page.getByText('User download credits', { exact: true });
    this.searchUserInput = page.getByPlaceholder(/search user/i);
  }

  async goto() {
    await this.gotoSubModule('VOD Configuration');
    await expect(this.localDriveOption).toBeVisible({ timeout: 10000 });
  }

  async selectNetworkShare() {
    await this.networkShareOption.click();
    await this.page.waitForTimeout(500);
  }

  async selectLocalDrive() {
    await this.localDriveOption.click();
    await this.page.waitForTimeout(500);
  }

  async fillRecordingsPath(path: string) {
    await this.recordingsRootPath.click();
    await this.recordingsRootPath.fill(path);
    await this.recordingsRootPath.press('Tab');
    await this.page.waitForTimeout(300);
  }

  async fillNetworkCredentials(username: string, password: string) {
    await this.networkUsername.click();
    await this.networkUsername.fill(username);
    await this.networkUsername.press('Tab');
    await this.networkPassword.fill(password);
    await this.networkPassword.press('Tab');
    await this.page.waitForTimeout(300);
  }

  async clickTestConnection() {
    await this.testConnectionBtn.click();
    await this.page.waitForTimeout(1500);
  }

  async toggleDownloadLimits() {
    await this.downloadLimitsToggle.click();
    await this.page.waitForTimeout(400);
  }

  async searchUser(username: string) {
    await this.searchUserInput.fill(username);
    await this.page.waitForTimeout(800);
  }

  private rowContainer(username: string): Locator {
    return this.page
      .locator('div.dcm-user')
      .filter({ hasText: username })
      .locator('xpath=..')
      .first();
  }

  rowCurrentInput(username: string): Locator {
    return this.rowContainer(username).locator('input[type="number"]').first();
  }
  rowSetBtn(username: string): Locator {
    return this.rowContainer(username).locator('button.dcm-set')
      .or(this.rowContainer(username).getByRole('button', { name: 'Set', exact: true }))
      .first();
  }
  rowExceptionInput(username: string): Locator {
    return this.rowContainer(username).locator('input[type="number"]').nth(1);
  }
  rowSaveBtn(username: string): Locator {
    return this.rowContainer(username).getByRole('button', { name: 'Save', exact: true });
  }
}