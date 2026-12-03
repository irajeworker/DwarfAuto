import { test } from '@playwright/test';

test.describe('User Modal Discovery @superadmin', () => {
  test('Dump Create User modal DOM structure', async ({ page }) => {
    // Navigate to Account Manager
    await page.goto('/accounts', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    // Scroll down to Summary of Users section
    await page.evaluate(() => {
      const usersSection = Array.from(document.querySelectorAll('h2, h3')).find(el =>
        el.textContent?.includes('Users')
      );
      if (usersSection) usersSection.scrollIntoView();
    });
    await page.waitForTimeout(500);

    // Click Create button in Summary of Users
    const createBtns = await page.getByRole('button', { name: /\+?\s*create/i }).all();
    console.log('[DISCOVERY] Found Create buttons:', createBtns.length);

    if (createBtns.length < 2) {
      console.log('[DISCOVERY] Not enough Create buttons found');
      const body = await page.locator('body').innerText();
      console.log('[DISCOVERY] Body snippet:', body.slice(0, 500));
      return;
    }

    // Click the second Create button (Users section)
    await createBtns[1].click();
    await page.waitForTimeout(1000);

    console.log('\n========== Create User Modal Structure ==========');

    // Check for overlay/modal containers
    const overlays = await page.locator('[class*="overlay"], [class*="modal"], [class*="dialog"], [role="dialog"]').count();
    console.log('[DISCOVERY] Overlay/modal elements found:', overlays);

    // Dump all class names of parent containers
    const modalClasses = await page.evaluate(() => {
      const elements = document.querySelectorAll('[class*="overlay"], [class*="modal"], [class*="dialog"]');
      return Array.from(elements).map(el => el.className);
    });
    console.log('[DISCOVERY] Modal class names:', JSON.stringify(modalClasses));

    // Dump all inputs in the modal
    const allInputs = await page.locator('input').count();
    console.log('[DISCOVERY] Total inputs on page:', allInputs);

    const inputDetails = await page.locator('input').evaluateAll(els =>
      els.map(el => ({
        type: el.type,
        placeholder: el.placeholder,
        name: el.name,
        id: el.id,
        className: el.className,
        parentClass: el.parentElement?.className || ''
      }))
    );
    console.log('[DISCOVERY] Input details:', JSON.stringify(inputDetails, null, 2));

    // Dump all select elements
    const selects = await page.locator('select').count();
    console.log('[DISCOVERY] Select elements:', selects);

    const selectDetails = await page.locator('select').evaluateAll(els =>
      els.map(el => ({
        name: el.name,
        id: el.id,
        className: el.className,
        options: Array.from(el.options).map(o => o.text)
      }))
    );
    console.log('[DISCOVERY] Select details:', JSON.stringify(selectDetails, null, 2));

    // Dump all buttons in modal
    const buttons = await page.getByRole('button').allInnerTexts();
    console.log('[DISCOVERY] Buttons:', JSON.stringify(buttons));

    // Dump all text containing "role" (case insensitive)
    const roleElements = await page.getByText(/role/i, { exact: false }).allInnerTexts();
    console.log('[DISCOVERY] Elements with "role" text:', JSON.stringify(roleElements));

    // Screenshot
    await page.screenshot({ path: 'test-results/user-modal-discovery.png', fullPage: true });

    console.log('========== End Discovery ==========\n');
  });
});