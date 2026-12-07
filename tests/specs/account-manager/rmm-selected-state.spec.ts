import { test } from '@playwright/test';

test.describe('RMM Selected State @superadmin', () => {
  test('Click one org and dump class changes', async ({ page }) => {
    await page.goto('/accounts', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    await page.evaluate(() => {
      const rm = document.querySelector('.rmap-card');
      if (rm) rm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    await page.waitForTimeout(1500);

    // Open modal
    await page.locator('.rmap-modify').first().click({ force: true });
    await page.waitForTimeout(1500);

    console.log('\n========== RMM SELECTED STATE ==========');

    // Find a "clean" org (not a security test payload) - look for AutoTestOrg or similar
    const targetOrg = page.locator('button.rmm-org').filter({ hasText: /^AutoTestOrg-/ }).first();
    const targetExists = await targetOrg.count();
    console.log('[DISCOVERY] AutoTestOrg button found:', targetExists > 0);

    if (targetExists === 0) {
      // Fallback: use the 8th button (EditTest)
      const fallback = page.locator('button.rmm-org').nth(7);
      console.log('[DISCOVERY] Using fallback button at index 7');
      
      // Dump state BEFORE click
      const beforeHTML = await fallback.evaluate(el => el.outerHTML.slice(0, 300));
      console.log('[DISCOVERY] BEFORE click:', beforeHTML);
      
      const beforeCheck = await fallback.locator('.rmm-check').first().evaluate(el => el.className);
      console.log('[DISCOVERY] rmm-check class BEFORE:', JSON.stringify(beforeCheck));
      
      // Click
      await fallback.click({ force: true });
      await page.waitForTimeout(500);
      
      // Dump state AFTER click
      const afterHTML = await fallback.evaluate(el => el.outerHTML.slice(0, 300));
      console.log('[DISCOVERY] AFTER click:', afterHTML);
      
      const afterCheck = await fallback.locator('.rmm-check').first().evaluate(el => el.className);
      console.log('[DISCOVERY] rmm-check class AFTER:', JSON.stringify(afterCheck));
      
      const afterButton = await fallback.evaluate(el => el.className);
      console.log('[DISCOVERY] button class AFTER:', JSON.stringify(afterButton));
    } else {
      // Dump state BEFORE click
      const beforeHTML = await targetOrg.evaluate(el => el.outerHTML.slice(0, 300));
      console.log('[DISCOVERY] BEFORE click:', beforeHTML);
      
      const beforeCheck = await targetOrg.locator('.rmm-check').first().evaluate(el => el.className);
      console.log('[DISCOVERY] rmm-check class BEFORE:', JSON.stringify(beforeCheck));
      
      // Click
      await targetOrg.click({ force: true });
      await page.waitForTimeout(500);
      
      // Dump state AFTER click
      const afterHTML = await targetOrg.evaluate(el => el.outerHTML.slice(0, 300));
      console.log('[DISCOVERY] AFTER click:', afterHTML);
      
      const afterCheck = await targetOrg.locator('.rmm-check').first().evaluate(el => el.className);
      console.log('[DISCOVERY] rmm-check class AFTER:', JSON.stringify(afterCheck));
      
      const afterButton = await targetOrg.evaluate(el => el.className);
      console.log('[DISCOVERY] button class AFTER:', JSON.stringify(afterButton));
    }

    // Also check: does clicking again deselect?
    console.log('\n[DISCOVERY] Clicking again to toggle off...');
    const anySelected = page.locator('button.rmm-org').filter({ has: page.locator('.rmm-check').first() }).first();
    await anySelected.click({ force: true });
    await page.waitForTimeout(500);
    
    const afterToggleCheck = await anySelected.locator('.rmm-check').first().evaluate(el => el.className);
    console.log('[DISCOVERY] rmm-check class after 2nd click:', JSON.stringify(afterToggleCheck));

    // Check Save button state
    const saveBtn = page.locator('button.rmm-save').first();
    const saveDisabled = await saveBtn.isDisabled();
    console.log('[DISCOVERY] Save button disabled:', saveDisabled);

    await page.keyboard.press('Escape');
    console.log('========== End Selected State ==========\n');
  });
});