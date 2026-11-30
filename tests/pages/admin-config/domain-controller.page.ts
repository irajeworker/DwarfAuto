import { Page, Locator, expect } from '@playwright/test';
import { AdminConfigBasePage } from './admin-config-base.page';

export class DomainControllerPage extends AdminConfigBasePage {
  readonly domainInput: Locator;
  readonly addDomainBtn: Locator;
  readonly existingDomainDeleteBtn: Locator;

  constructor(page: Page) {
    super(page);
    this.domainInput = page.getByPlaceholder('yourcompany.com');
    this.addDomainBtn = page.getByRole('button', { name: 'Add domain', exact: true });
    // We use this only to VERIFY it exists, NEVER to click it in our tests
    this.existingDomainDeleteBtn = page.getByLabel('Delete dwarf.local');
  }

  async goto() {
    await this.gotoSubModule('Domain Controller');
    await expect(this.domainInput).toBeVisible({ timeout: 10000 });
  }

  async fillNewDomain(domain: string) {
    await this.domainInput.fill(domain);
    await this.page.waitForTimeout(300);
  }

  async clickAddDomain() {
    await this.addDomainBtn.click();
    await this.page.waitForTimeout(500);
  }

  async isNewDomainVisible(domain: string) {
    // After adding, it should appear as a chip or in the trusted domains list
    await expect(this.page.getByText(domain, { exact: true })).toBeVisible({ timeout: 5000 });
  }

  async verifyExistingDomainIntact() {
    // STRICT CONSTRAINT: Verify dwarf.local is still there and untouched
    await expect(this.existingDomainDeleteBtn).toBeVisible();
  }
}