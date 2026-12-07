import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Avatar Dropdown Discovery @superadmin', () => {
  test('Click avatar and dump dropdown structure', async ({ page }) => {
    const outputPath = path.join(__dirname, '../../test-results/avatar-dropdown-discovery.json');
    const data: any = {};

    try {
      await page.goto('/dashboard', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2000);

      console.log('\n========== AVATAR DROPDOWN DISCOVERY ==========');

      const avatar = page.locator('.user-profile');
      await expect(avatar).toBeVisible({ timeout: 5000 });

      // Capture DOM snapshot BEFORE click
      const beforeCount = await page.locator('button, a, [role="menuitem"]').count();
      console.log('[DISCOVERY] Interactive elements BEFORE click:', beforeCount);

      // Strategy A: click
      await avatar.click({ force: true });
      await page.waitForTimeout(800);

      let logoutFound = await page.getByText(/logout|sign out/i).count();
      console.log('[DISCOVERY] Logout text count after CLICK:', logoutFound);

      // Strategy B: if click didn't open it, try hover
      if (logoutFound === 0) {
        await avatar.hover();
        await page.waitForTimeout(800);
        logoutFound = await page.getByText(/logout|sign out/i).count();
        console.log('[DISCOVERY] Logout text count after HOVER:', logoutFound);
      }

      // Dump all buttons/links currently visible
      const visibleItems = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('button, a, [role="menuitem"], [role="button"]'));
        return els
          .filter(el => {
            const r = (el as HTMLElement).getBoundingClientRect();
            return r.width > 0 && r.height > 0; // visible only
          })
          .map(el => ({
            tag: el.tagName,
            text: el.textContent?.trim().slice(0, 60),
            className: typeof el.className === 'string' ? el.className : '',
            href: (el as HTMLAnchorElement).getAttribute('href'),
            ariaLabel: el.getAttribute('aria-label')
          }));
      });
      data.visibleItems = visibleItems;
      console.log('[DISCOVERY] Visible items after open:', JSON.stringify(visibleItems, null, 2));

      // Dump any menu/dropdown/popover container HTML
      const menuHTML = await page.evaluate(() => {
        const menus = document.querySelectorAll('[class*="menu"], [class*="dropdown"], [class*="popover"], [role="menu"], [role="listbox"], [class*="profile-menu"], [class*="user-menu"]');
        return Array.from(menus).map(el => (el as HTMLElement).outerHTML.slice(0, 1500));
      });
      data.menuHTML = menuHTML;
      console.log('[DISCOVERY] Menu containers HTML:', JSON.stringify(menuHTML, null, 2));

      // Dump elements containing "logout" or "save"
      const actionEls = await page.evaluate(() => {
        const all = Array.from(document.querySelectorAll('*'));
        return all
          .filter(el => el.children.length === 0 && /logout|sign out|save changes|profile/i.test(el.textContent || ''))
          .map(el => ({
            tag: el.tagName,
            text: el.textContent?.trim().slice(0, 60),
            className: typeof el.className === 'string' ? el.className : '',
            parentClass: (el.parentElement?.className || '').toString().slice(0, 80)
          }));
      });
      data.actionElements = actionEls;
      console.log('[DISCOVERY] Action elements (logout/save/profile):', JSON.stringify(actionEls, null, 2));

      await page.screenshot({ path: 'test-results/avatar-dropdown-open.png', fullPage: true });
      console.log('[DISCOVERY] Screenshot: test-results/avatar-dropdown-open.png');

      console.log('========== End Discovery ==========\n');
    } catch (e: any) {
      data.error = e.message;
      console.log('[DISCOVERY] ERROR:', e.message);
    } finally {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
      console.log(`✅ Saved: ${outputPath}`);
    }
  });
});