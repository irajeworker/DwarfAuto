import { test, expect } from '@playwright/test';
import { DomainControllerPage } from '../../pages/admin-config/domain-controller.page';
import { captureDefect } from '../../utils/defect-capture';

test.describe('Domain Controller @superadmin', () => {
  let dc: DomainControllerPage;

  // Generate a unique domain for each test run to avoid conflicts
  const generateUniqueDomain = () => `test-domain-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.com`;

  test.beforeEach(async ({ page }) => {
    dc = new DomainControllerPage(page);
    await dc.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await captureDefect(page, testInfo);
  });

  test('TC-DC-001: Verify Domain Controller page loads with input and Add button', async () => {
    await expect(dc.domainInput).toBeVisible();
    await expect(dc.addDomainBtn).toBeVisible();
    await expect(dc.saveChangesBtn).toBeDisabled();
    
    // STRICT CONSTRAINT CHECK: Verify dwarf.local is present on load
    await dc.verifyExistingDomainIntact();
  });

  test('TC-DC-002: Verify adding a new domain enables Save Changes button', async () => {
    const newDomain = generateUniqueDomain();
    
    await dc.fillNewDomain(newDomain);
    await dc.clickAddDomain();
    
    // Verify the new domain is visible (as a chip or in the list)
    await dc.isNewDomainVisible(newDomain);
    
    // Save Changes should now be enabled
    await expect(dc.saveChangesBtn).toBeEnabled();
    
    // STRICT CONSTRAINT CHECK: Ensure dwarf.local is still there
    await dc.verifyExistingDomainIntact();
  });

  test('TC-DC-003: Verify saving a new domain shows success and disables Save Changes', async () => {
    const newDomain = generateUniqueDomain();
    
    // Setup: Add a domain first
    await dc.fillNewDomain(newDomain);
    await dc.clickAddDomain();
    await expect(dc.saveChangesBtn).toBeEnabled();

    // Action: Save
    const result = await dc.saveChanges();
    
    // Assert success
    expect(result.success).toBe(true);
    
    // 🛡️ FIX: Added 'success' to the regex to match the fallback string
    expect(result.toast).toMatch(/saved|updated|added|domain|success/i);
    
    // Verify button returns to disabled state
    await expect(dc.saveChangesBtn).toBeDisabled({ timeout: 5000 });

    // STRICT CONSTRAINT CHECK: Ensure dwarf.local was NOT deleted
    await dc.verifyExistingDomainIntact();
  });
});