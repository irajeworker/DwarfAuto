import { test, expect } from '@playwright/test';

test.describe('Role Mapping Discovery 2 @superadmin', () => {
  test('Dump admin rows and org toggles', async ({ page }) => {
    await page.goto('/accounts', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    // Scroll to Role Mapping
    await page.evaluate(() => {
      const rm = document.querySelector('.rmap-card');
      if (rm) rm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    await page.waitForTimeout(1500);

    console.log('\n========== ROLE MAPPING DEEP DISCOVERY ==========');

    // 1. Dump ALL rmap-* classes
    const rmapClasses = await page.evaluate(() => {
      const els = document.querySelectorAll('[class]');
      const classes = new Set<string>();
      els.forEach(el => {
        const c = typeof el.className === 'string' ? el.className : el.className?.baseVal || '';
        c.split(/\s+/).forEach(x => {
          if (x.startsWith('rmap-')) classes.add(x);
        });
      });
      return Array.from(classes).sort();
    });
    console.log('[DISCOVERY] All rmap-* classes:', JSON.stringify(rmapClasses, null, 2));

    // 2. Dump HTML of the Role Mapping card (first 5000 chars)
    const rmapCardHTML = await page.evaluate(() => {
      const card = document.querySelector('.rmap-card');
      return card ? card.outerHTML.slice(0, 5000) : 'NOT FOUND';
    });
    console.log('[DISCOVERY] .rmap-card HTML (first 5000 chars):\n', rmapCardHTML);

    // 3. Find all admin rows (look for elements containing user IDs)
    const adminRows = await page.evaluate(() => {
      // Look for elements that contain "dwarfsusr" or similar user IDs in the rmap section
      const rmapSection = document.querySelector('.rmap-card');
      if (!rmapSection) return [];
      
      // Find all direct child rows
      const rows = rmapSection.querySelectorAll('[class*="row"], [class*="item"], [class*="admin"], [class*="user"]');
      return Array.from(rows).slice(0, 10).map(el => ({
        tag: el.tagName,
        className: el.className,
        text: el.textContent?.trim().slice(0, 100)
      }));
    });
    console.log('[DISCOVERY] Admin rows:', JSON.stringify(adminRows, null, 2));

    // 4. Find all toggle/switch elements (since no checkboxes)
    const toggles = await page.evaluate(() => {
      const els = document.querySelectorAll('[class*="toggle"], [class*="switch"], [class*="checkbox"], [role="switch"], [role="checkbox"]');
      return Array.from(els).slice(0, 10).map(el => ({
        tag: el.tagName,
        className: el.className,
        role: el.getAttribute('role'),
        ariaChecked: el.getAttribute('aria-checked'),
        text: el.textContent?.trim().slice(0, 50),
        parentText: el.parentElement?.textContent?.trim().slice(0, 50)
      }));
    });
    console.log('[DISCOVERY] Toggle/switch elements:', JSON.stringify(toggles, null, 2));

    // 5. Find all clickable elements in Role Mapping
    const clickables = await page.evaluate(() => {
      const rmapSection = document.querySelector('.rmap-card');
      if (!rmapSection) return [];
      
      const els = rmapSection.querySelectorAll('button, [role="button"], a, [onclick], [class*="clickable"], [class*="btn"]');
      return Array.from(els).slice(0, 10).map(el => ({
        tag: el.tagName,
        className: el.className,
        text: el.textContent?.trim().slice(0, 50),
        role: el.getAttribute('role')
      }));
    });
    console.log('[DISCOVERY] Clickable elements in Role Mapping:', JSON.stringify(clickables, null, 2));

    // 6. Count total elements in rmap-card
    const totalElements = await page.locator('.rmap-card *').count();
    console.log('[DISCOVERY] Total elements inside .rmap-card:', totalElements);

    // 7. Dump all text content of rmap-card (first 2000 chars)
    const rmapText = await page.locator('.rmap-card').innerText();
    console.log('[DISCOVERY] .rmap-card text content (first 2000 chars):\n', rmapText.slice(0, 2000));

    // Screenshot
    await page.screenshot({ path: 'test-results/role-mapping-deep-discovery.png', fullPage: true });
    console.log('========== End Deep Discovery ==========\n');
  });
});