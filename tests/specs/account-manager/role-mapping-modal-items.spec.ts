import { test, expect } from '@playwright/test';

test.describe('Role Mapping Modal Items @superadmin', () => {
  test('Dump org list items inside the rmm-modal', async ({ page }) => {
    await page.goto('/accounts', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    // Scroll to Role Mapping
    await page.evaluate(() => {
      const rm = document.querySelector('.rmap-card');
      if (rm) rm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    await page.waitForTimeout(1500);

    console.log('\n========== RMM-MODAL ITEMS DISCOVERY ==========');

    // Click first Modify button
    const modifyBtn = page.locator('.rmap-modify').first();
    await modifyBtn.click({ force: true });
    await page.waitForTimeout(1500);

    // 1. Verify rmm-modal exists
    const modal = page.locator('.rmm-modal, .rmm-overlay').first();
    const modalVisible = await modal.isVisible({ timeout: 3000 });
    console.log('[DISCOVERY] rmm-modal visible:', modalVisible);

    if (!modalVisible) {
      console.log('[DISCOVERY] Modal not found');
      return;
    }

    // 2. Dump full HTML of rmm-modal (first 5000 chars)
    const modalHTML = await page.evaluate(() => {
      const m = document.querySelector('.rmm-modal');
      return m ? m.outerHTML.slice(0, 5000) : 'NOT FOUND';
    });
    console.log('[DISCOVERY] .rmm-modal HTML (first 5000 chars):\n', modalHTML);

    // 3. Find all rmm-* classes
    const rmmClasses = await page.evaluate(() => {
      const els = document.querySelectorAll('[class]');
      const classes = new Set<string>();
      els.forEach(el => {
        const c = typeof el.className === 'string' ? el.className : el.className?.baseVal || '';
        c.split(/\s+/).forEach(x => {
          if (x.startsWith('rmm-')) classes.add(x);
        });
      });
      return Array.from(classes).sort();
    });
    console.log('[DISCOVERY] All rmm-* classes:', JSON.stringify(rmmClasses, null, 2));

    // 4. Find all clickable/selectable items inside the modal
    // Look for elements that look like org list items
    const orgItems = await page.evaluate(() => {
      const modal = document.querySelector('.rmm-modal');
      if (!modal) return [];
      // Try multiple selectors for list items
      const selectors = [
        '[class*="item"]', '[class*="row"]', '[class*="option"]',
        '[class*="org"]', '[class*="select"]', '[class*="chip"]',
        'li', 'button:not([class*="rmap"])', '[role="option"]', '[role="listitem"]'
      ];
      const found = new Map<string, Element>();
      for (const sel of selectors) {
        modal.querySelectorAll(sel).forEach(el => {
          const key = el.className + '|' + el.textContent?.trim().slice(0, 30);
          if (!found.has(key)) found.set(key, el);
        });
      }
      return Array.from(found.values()).slice(0, 15).map(el => ({
        tag: el.tagName,
        className: el.className,
        text: el.textContent?.trim().slice(0, 60),
        role: el.getAttribute('role'),
        ariaSelected: el.getAttribute('aria-selected'),
        ariaChecked: el.getAttribute('aria-checked'),
        dataSelected: el.getAttribute('data-selected'),
        style: (el.getAttribute('style') || '').slice(0, 80)
      }));
    });
    console.log('[DISCOVERY] Potential org list items:', JSON.stringify(orgItems, null, 2));

    // 5. Check "Search organizations..." input inside modal
    const searchInput = page.locator('.rmm-modal input[placeholder*="Search organizations"], .rmm-overlay input[placeholder*="Search organizations"]').first();
    const searchVisible = await searchInput.isVisible({ timeout: 2000 }).catch(() => false);
    console.log('[DISCOVERY] Search orgs input visible:', searchVisible);

    // 6. Check Save/Cancel buttons inside modal
    const saveBtn = page.locator('.rmm-modal button, .rmm-overlay button').filter({ hasText: /save mappings/i }).first();
    const cancelBtn = page.locator('.rmm-modal button, .rmm-overlay button').filter({ hasText: /^cancel$/i }).first();
    
    const saveVisible = await saveBtn.isVisible({ timeout: 2000 }).catch(() => false);
    const cancelVisible = await cancelBtn.isVisible({ timeout: 2000 }).catch(() => false);
    console.log('[DISCOVERY] Save mappings button visible:', saveVisible);
    console.log('[DISCOVERY] Cancel button visible:', cancelVisible);

    // 7. Dump text of all direct children of rmm-modal
    const modalText = await page.locator('.rmm-modal').innerText().catch(() => 'NOT FOUND');
    console.log('[DISCOVERY] rmm-modal text (first 1500 chars):\n', modalText.slice(0, 1500));

    // Screenshot
    await page.screenshot({ path: 'test-results/rmm-modal-items.png', fullPage: true });
    console.log('========== End Items Discovery ==========\n');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  });
});