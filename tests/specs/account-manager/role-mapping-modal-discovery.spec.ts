import { test, expect } from '@playwright/test';

test.describe('Role Mapping Modal Discovery @superadmin', () => {
  test('Click Modify button and dump modal structure', async ({ page }) => {
    await page.goto('/accounts', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    // Scroll to Role Mapping
    await page.evaluate(() => {
      const rm = document.querySelector('.rmap-card');
      if (rm) rm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    await page.waitForTimeout(1500);

    console.log('\n========== ROLE MAPPING MODAL DISCOVERY ==========');

    // Find a user row that has "—" (no orgs) to modify
    const modifyBtn = page.locator('.rmap-modify').first();
    const modifyVisible = await modifyBtn.isVisible({ timeout: 3000 });
    console.log('[DISCOVERY] Modify button visible:', modifyVisible);

    if (!modifyVisible) {
      console.log('[DISCOVERY] No modify button found');
      return;
    }

    // Get the aria-label to know which user
    const ariaLabel = await modifyBtn.getAttribute('aria-label');
    console.log('[DISCOVERY] Modify button aria-label:', ariaLabel);

    // Click the modify button
    await modifyBtn.click({ force: true });
    await page.waitForTimeout(1500);

    // 1. Check if any modal/overlay appeared
    const overlays = await page.locator('[class*="overlay"], [class*="modal"], [class*="dialog"], [role="dialog"]').count();
    console.log('[DISCOVERY] Overlay/modal elements after click:', overlays);

    const modalClasses = await page.evaluate(() => {
      const els = document.querySelectorAll('[class*="overlay"], [class*="modal"], [class*="dialog"]');
      return Array.from(els).map(el => el.className);
    });
    console.log('[DISCOVERY] Modal class names:', JSON.stringify(modalClasses));

    // 2. Dump all inputs in the modal (checkboxes, search, etc.)
    const allInputs = await page.locator('input').count();
    console.log('[DISCOVERY] Total inputs on page:', allInputs);

    const inputDetails = await page.locator('input').evaluateAll(els =>
      els.map(el => ({
        type: el.type,
        placeholder: el.placeholder,
        name: el.name,
        id: el.id,
        className: el.className,
        checked: el.checked,
        parentText: el.parentElement?.textContent?.trim().slice(0, 50)
      }))
    );
    console.log('[DISCOVERY] Input details:', JSON.stringify(inputDetails, null, 2));

    // 3. Find all checkboxes specifically
    const checkboxes = await page.locator('input[type="checkbox"]').count();
    console.log('[DISCOVERY] Total checkboxes:', checkboxes);

    if (checkboxes > 0) {
      const checkboxDetails = await page.locator('input[type="checkbox"]').evaluateAll(els =>
        els.map(el => ({
          name: el.name,
          id: el.id,
          className: el.className,
          checked: el.checked,
          parentText: el.parentElement?.textContent?.trim().slice(0, 80)
        }))
      );
      console.log('[DISCOVERY] Checkbox details:', JSON.stringify(checkboxDetails, null, 2));
    }

    // 4. Find all buttons in the modal
    const buttons = await page.getByRole('button').allInnerTexts();
    console.log('[DISCOVERY] All buttons:', JSON.stringify(buttons));

    // 5. Find all text containing "organization" or org names
    const orgTexts = await page.getByText(/organization|japan|india|usa|test/i, { exact: false }).allInnerTexts();
    console.log('[DISCOVERY] Organization-related texts:', JSON.stringify(orgTexts.slice(0, 20)));

    // 6. Dump HTML of any new modal/container that appeared
    const modalHTML = await page.evaluate(() => {
      // Look for elements that appeared after clicking modify
      const candidates = document.querySelectorAll('[class*="rmap"], [class*="modal"], [class*="overlay"], [class*="dialog"]');
      for (const el of candidates) {
        if (el.textContent?.includes('Organization') || el.textContent?.includes('Save') || el.textContent?.includes('Cancel')) {
          return el.outerHTML.slice(0, 3000);
        }
      }
      return 'NO MODAL FOUND';
    });
    console.log('[DISCOVERY] Modal HTML (first 3000 chars):\n', modalHTML);

    // 7. Check for any new rmap-* classes that appeared
    const newRmapClasses = await page.evaluate(() => {
      const els = document.querySelectorAll('[class]');
      const classes = new Set<string>();
      els.forEach(el => {
        const c = typeof el.className === 'string' ? el.className : el.className?.baseVal || '';
        c.split(/\s+/).forEach(x => {
          if (x.startsWith('rmap-') || x.startsWith('ufm-') || x.startsWith('ofm-')) classes.add(x);
        });
      });
      return Array.from(classes).sort();
    });
    console.log('[DISCOVERY] All rmap/ufm/ofm classes:', JSON.stringify(newRmapClasses));

    // Screenshot
    await page.screenshot({ path: 'test-results/role-mapping-modal-discovery.png', fullPage: true });
    console.log('========== End Modal Discovery ==========\n');

    // Close modal
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  });
});