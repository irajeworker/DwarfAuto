import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('License Discovery @superadmin', () => {
  const outputPath = path.join(__dirname, '../../test-results/license-discovery.json');

  test('Dump License page structure to JSON', async ({ page }) => {
    const debugData: any = {};

    try {
      await page.goto('/config/license', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2000);

      console.log('\n========== LICENSE DISCOVERY ==========');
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

      // 3. All inputs (Apply key textarea/input)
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

      // 4. All buttons (Apply key, etc.)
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

      // 5. Stat cards (Entitled Seats, Active Devices, Remaining)
      debugData.statCards = await page.evaluate(() => {
        const cards = document.querySelectorAll('[class*="stat"], [class*="card"], [class*="lic-"]');
        return Array.from(cards).slice(0, 15).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 150),
          childCount: el.children.length
        }));
      });
      console.log('[DISCOVERY] Stat Cards:', JSON.stringify(debugData.statCards, null, 2));

      // 6. Apply Key section & SUPER ADMIN badge
      debugData.applySection = await page.evaluate(() => {
        const sections = document.querySelectorAll('[class*="apply"], [class*="license"], [class*="badge"], [class*="super"]');
        return Array.from(sections).slice(0, 15).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 150)
        }));
      });
      console.log('[DISCOVERY] Apply Section & Badges:', JSON.stringify(debugData.applySection, null, 2));

      // 7. Warning banners / error toasts
      debugData.banners = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="banner"], [class*="warning"], [class*="alert"], [role="alert"], [class*="info"], [class*="toast"], [class*="error"]');
        return Array.from(els).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 300)
        }));
      });
      console.log('[DISCOVERY] Banners/Toasts:', JSON.stringify(debugData.banners, null, 2));

      // 8. Status badge (ACTIVE/EXPIRED)
      debugData.statusBadge = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="status"], [class*="badge"], [class*="active"], [class*="expired"]');
        return Array.from(els).slice(0, 10).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 60)
        }));
      });
      console.log('[DISCOVERY] Status Badges:', JSON.stringify(debugData.statusBadge, null, 2));

      // 9. Full page text (first 4000 chars)
      debugData.pageText = (await page.locator('body').innerText()).slice(0, 4000);
      console.log('[DISCOVERY] Page text:\n', debugData.pageText);

      // 10. Screenshot
      await page.screenshot({ path: 'test-results/license-discovery.png', fullPage: true });
      console.log('[DISCOVERY] Screenshot saved: test-results/license-discovery.png');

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