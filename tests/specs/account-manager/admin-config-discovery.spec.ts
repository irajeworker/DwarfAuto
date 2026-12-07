import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Admin Config Discovery @superadmin', () => {
  test('Dump Admin Config page structure to JSON', async ({ page }) => {
    const outputPath = path.join(__dirname, '../../test-results/admin-config-discovery.json');
    const debugData: any = { sections: [], inputs: [], buttons: [], forms: [], screenshots: [] };

    try {
      // Navigate to Admin Config
      await page.goto('/config', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2000);

      console.log('\n========== ADMIN CONFIG DISCOVERY ==========');
      console.log('[DISCOVERY] Current URL:', page.url());

      // 1. Page title / heading
      const pageTitle = await page.title();
      const mainHeading = await page.locator('h1, h2').first().innerText().catch(() => 'NOT FOUND');
      debugData.pageTitle = pageTitle;
      debugData.mainHeading = mainHeading;
      console.log('[DISCOVERY] Page title:', pageTitle);
      console.log('[DISCOVERY] Main heading:', mainHeading);

      // 2. Find all section headings (h2, h3, h4)
      const headings = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('h1, h2, h3, h4')).map(el => ({
          tag: el.tagName,
          text: el.textContent?.trim().slice(0, 100),
          className: el.className
        }));
      });
      debugData.headings = headings;
      console.log('[DISCOVERY] Headings:', JSON.stringify(headings, null, 2));

      // 3. Find all form sections (look for card-like containers)
      const sections = await page.evaluate(() => {
        const cards = document.querySelectorAll('[class*="card"], [class*="section"], [class*="panel"], [class*="block"], [class*="config"]');
        return Array.from(cards).slice(0, 20).map(el => ({
          tag: el.tagName,
          className: el.className,
          text: el.textContent?.trim().slice(0, 150),
          childCount: el.children.length
        }));
      });
      debugData.sections = sections;
      console.log('[DISCOVERY] Sections (first 20):', JSON.stringify(sections, null, 2));

      // 4. Find all inputs (text, password, email, number, checkbox, radio, select)
      const inputs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('input, select, textarea')).map(el => ({
          tag: el.tagName,
          type: (el as HTMLInputElement).type,
          name: el.name,
          id: el.id,
          placeholder: el.placeholder,
          className: el.className,
          value: (el as HTMLInputElement).value?.slice(0, 50),
          disabled: el.disabled,
          readOnly: (el as HTMLInputElement).readOnly,
          labelText: (() => {
            const label = document.querySelector(`label[for="${el.id}"]`);
            return label ? label.textContent?.trim() : null;
          })(),
          parentText: el.parentElement?.textContent?.trim().slice(0, 80)
        }));
      });
      debugData.inputs = inputs;
      console.log('[DISCOVERY] Inputs:', JSON.stringify(inputs, null, 2));

      // 5. Find all buttons
      const buttons = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('button, [role="button"]')).map(el => ({
          tag: el.tagName,
          text: el.textContent?.trim().slice(0, 80),
          className: el.className,
          type: el.getAttribute('type'),
          disabled: el.disabled,
          ariaLabel: el.getAttribute('aria-label')
        }));
      });
      debugData.buttons = buttons;
      console.log('[DISCOVERY] Buttons:', JSON.stringify(buttons, null, 2));

      // 6. Find all tabs / nav items (Admin Config often has tabs)
      const tabs = await page.evaluate(() => {
        const tabLike = document.querySelectorAll('[role="tab"], [class*="tab"], [class*="nav-item"], [class*="menu-item"]');
        return Array.from(tabLike).map(el => ({
          tag: el.tagName,
          text: el.textContent?.trim().slice(0, 80),
          className: el.className,
          isActive: el.classList.contains('active') || el.getAttribute('aria-selected') === 'true'
        }));
      });
      debugData.tabs = tabs;
      console.log('[DISCOVERY] Tabs/Nav items:', JSON.stringify(tabs, null, 2));

      // 7. Find all toggles/switches
      const toggles = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="toggle"], [class*="switch"], [role="switch"], [role="checkbox"]');
        return Array.from(els).map(el => ({
          tag: el.tagName,
          className: el.className,
          role: el.getAttribute('role'),
          ariaChecked: el.getAttribute('aria-checked'),
          text: el.textContent?.trim().slice(0, 50)
        }));
      });
      debugData.toggles = toggles;
      console.log('[DISCOVERY] Toggles:', JSON.stringify(toggles, null, 2));

      // 8. Find all links
      const links = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a')).map(el => ({
          text: el.textContent?.trim().slice(0, 80),
          href: el.getAttribute('href'),
          className: el.className
        }));
      });
      debugData.links = links;
      console.log('[DISCOVERY] Links:', JSON.stringify(links, null, 2));

      // 9. Full page text (first 3000 chars)
      const pageText = await page.locator('body').innerText();
      debugData.pageText = pageText.slice(0, 3000);
      console.log('[DISCOVERY] Page text (first 3000 chars):\n', pageText.slice(0, 3000));

      // 10. Screenshot
      await page.screenshot({ path: 'test-results/admin-config-discovery.png', fullPage: true });
      debugData.screenshots.push('test-results/admin-config-discovery.png');
      console.log('[DISCOVERY] Screenshot saved: test-results/admin-config-discovery.png');

      console.log('========== End Discovery ==========\n');

    } catch (error: any) {
      debugData.error = error.message;
      console.log('[DISCOVERY] ERROR:', error.message);
    } finally {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, JSON.stringify(debugData, null, 2));
      console.log(`✅ Debug output saved to: ${outputPath}`);
    }
  });
});