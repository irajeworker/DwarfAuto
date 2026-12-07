import { test, expect } from '@playwright/test';

test.describe('Role Mapping Discovery @superadmin', () => {
  test('Dump Role Mapping section DOM structure', async ({ page }) => {
    await page.goto('/accounts', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    // Scroll down to Role Mapping section
    await page.evaluate(() => {
      const rm = Array.from(document.querySelectorAll('h3, h2, div')).find(el => 
        el.textContent?.includes('Role Mapping')
      );
      if (rm) rm.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else window.scrollTo(0, document.body.scrollHeight);
    });
    await page.waitForTimeout(1500);

    console.log('\n========== ROLE MAPPING DISCOVERY ==========');

    // 1. Dump the HTML of the Role Mapping container
    const rmHTML = await page.evaluate(() => {
      const container = Array.from(document.querySelectorAll('div, section')).find(el => 
        el.textContent?.includes('Which organizations each org admin manages')
      );
      return container ? container.outerHTML.slice(0, 3000) : 'CONTAINER NOT FOUND';
    });
    console.log('[DISCOVERY] Role Mapping Container HTML:\n', rmHTML);

    // 2. Find all inputs (Search admins)
    const inputs = await page.locator('input').evaluateAll(els => 
      els.filter(el => el.closest('div')?.textContent?.includes('Role Mapping') || el.placeholder?.includes('admin'))
        .map(el => ({
          placeholder: el.placeholder,
          className: el.className,
          type: el.type
        }))
    );
    console.log('[DISCOVERY] Role Mapping Inputs:', JSON.stringify(inputs, null, 2));

    // 3. Find all checkboxes
    const checkboxes = await page.locator('input[type="checkbox"]').count();
    console.log('[DISCOVERY] Total checkboxes on page:', checkboxes);

    const checkboxDetails = await page.locator('input[type="checkbox"]').evaluateAll(els =>
      els.slice(0, 10).map(el => ({
        name: el.name,
        id: el.id,
        className: el.className,
        checked: el.checked,
        parentText: el.parentElement?.textContent?.trim().slice(0, 50)
      }))
    );
    console.log('[DISCOVERY] Checkbox details (first 10):', JSON.stringify(checkboxDetails, null, 2));

    // 4. Find all buttons in the Role Mapping section
    const buttons = await page.locator('button').evaluateAll(els =>
      els.filter(el => el.closest('div')?.textContent?.includes('Role Mapping') || el.textContent?.includes('Assign') || el.textContent?.includes('Save'))
        .map(el => ({
          text: el.textContent?.trim(),
          className: el.className,
          disabled: el.disabled
        }))
    );
    console.log('[DISCOVERY] Role Mapping Buttons:', JSON.stringify(buttons, null, 2));

    // 5. Find list items (Org Admins or Organizations)
    const listItems = await page.locator('[class*="rmap"], [class*="role-mapping"], [class*="admin-item"], [class*="org-item"]').count();
    console.log('[DISCOVERY] Role mapping specific list items:', listItems);

    if (listItems > 0) {
      const itemDetails = await page.locator('[class*="rmap"], [class*="role-mapping"], [class*="admin-item"], [class*="org-item"]').evaluateAll(els =>
        els.slice(0, 5).map(el => ({
          text: el.textContent?.trim().slice(0, 100),
          className: el.className
        }))
      );
      console.log('[DISCOVERY] List item details:', JSON.stringify(itemDetails, null, 2));
    }

    // Screenshot
    await page.screenshot({ path: 'test-results/role-mapping-discovery.png', fullPage: true });
    console.log('========== End Discovery ==========\n');
  });
});