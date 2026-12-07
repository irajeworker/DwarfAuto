import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('BCP Discovery @superadmin', () => {
  const outputPath = path.join(__dirname, '../../test-results/bcp-discovery.json');

  test('Dump BCP page structure to JSON', async ({ page }) => {
    const debugData: any = {};

    try {
      await page.goto('/config/bcp', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2000);

      console.log('\n========== BCP DISCOVERY ==========');
      console.log('[DISCOVERY] Current URL:', page.url());

      // 1. Title / heading
      debugData.title = await page.locator('h1, h2').first().innerText().catch(() => 'NOT FOUND');
      console.log('[DISCOVERY] Title:', debugData.title);

      // 2. All headings
      debugData.headings = await page.evaluate(() =>
        Array.from(document.querySelectorAll('h1, h2, h3, h4')).map(el => ({
          tag: el.tagName, text: el.textContent?.trim().slice(0, 120), className: el.className
        }))
      );
      console.log('[DISCOVERY] Headings:', JSON.stringify(debugData.headings, null, 2));

      // 3. All inputs  🛡️ FIX: <HTMLInputElement> generic kills the TS errors
      debugData.inputs = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLInputElement>('input, select, textarea')).map(el => ({
          tag: el.tagName,
          type: el.type,
          name: el.name, id: el.id,
          placeholder: el.placeholder,
          className: el.className,
          value: el.value?.slice(0, 80),
          disabled: el.disabled,
          readOnly: el.readOnly,
          parentText: el.parentElement?.textContent?.trim().slice(0, 120)
        }))
      );
      console.log('[DISCOVERY] Inputs:', JSON.stringify(debugData.inputs, null, 2));

      // 4. All buttons
      debugData.buttons = await page.evaluate(() =>
        Array.from(document.querySelectorAll('button, [role="button"]')).map(el => ({
          tag: el.tagName,
          text: el.textContent?.trim().slice(0, 80),
          className: el.className,
          type: el.getAttribute('type'),
          disabled: (el as HTMLButtonElement).disabled,
          ariaLabel: el.getAttribute('aria-label')
        }))
      );
      console.log('[DISCOVERY] Buttons:', JSON.stringify(debugData.buttons, null, 2));

      // 5. All toggles/switches
      debugData.toggles = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="toggle"], [class*="switch"], [role="switch"], [class*="pill-toggle"]');
        return Array.from(els).map(el => ({
          tag: el.tagName,
          className: el.className,
          role: el.getAttribute('role'),
          ariaChecked: el.getAttribute('aria-checked'),
          text: el.textContent?.trim().slice(0, 80),
          parentText: el.parentElement?.textContent?.trim().slice(0, 120)
        }));
      });
      console.log('[DISCOVERY] Toggles:', JSON.stringify(debugData.toggles, null, 2));

      // 6. All sections/cards
      debugData.sections = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[class*="card"], [class*="section"], [class*="panel"], [class*="bcp"], [class*="backup"]'))
          .slice(0, 20).map(el => ({
            tag: el.tagName, className: el.className,
            text: el.textContent?.trim().slice(0, 200),
            childCount: el.children.length
          }))
      );
      console.log('[DISCOVERY] Sections:', JSON.stringify(debugData.sections, null, 2));

      // 7. Warning banners / alerts
      debugData.banners = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="banner"], [class*="warning"], [class*="alert"], [role="alert"], [class*="info"], [class*="note"]');
        return Array.from(els).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 200)
        }));
      });
      console.log('[DISCOVERY] Banners:', JSON.stringify(debugData.banners, null, 2));

      // 8. Expand/collapse arrows
      debugData.expandArrows = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="expand"], [class*="arrow"], [aria-expanded], [class*="open"]');
        return Array.from(els).slice(0, 20).map(el => ({
          tag: el.tagName, className: el.className,
          ariaExpanded: el.getAttribute('aria-expanded'),
          text: el.textContent?.trim().slice(0, 60)
        }));
      });
      console.log('[DISCOVERY] Expand arrows:', JSON.stringify(debugData.expandArrows, null, 2));

      // 9. Full page text (first 4000 chars)
      debugData.pageText = (await page.locator('body').innerText()).slice(0, 4000);
      console.log('[DISCOVERY] Page text:\n', debugData.pageText);

      // 10. Screenshot
      await page.screenshot({ path: 'test-results/bcp-discovery.png', fullPage: true });
      console.log('[DISCOVERY] Screenshot saved: test-results/bcp-discovery.png');

      console.log('========== End Discovery ==========\n');
    } catch (e: any) {
      debugData.error = e.message;
      console.log('[DISCOVERY] ERROR:', e.message);
    } finally {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, JSON.stringify(debugData, null, 2));
      console.log(`✅ Saved: ${outputPath}`);
    }
  });
});