import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('BCP Expanded Discovery @superadmin', () => {
  const outputPath = path.join(__dirname, '../../test-results/bcp-expanded-discovery.json');

  test('Click Open card and dump expanded BCP structure', async ({ page }) => {
    const debugData: any = {};

    try {
      await page.goto('/config/bcp', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2000);

      console.log('\n========== BCP EXPANDED DISCOVERY ==========');

      // 🛡️ FIX: "Open" lives inside the chub-card <a>, not a standalone button
      const bcpCard = page.locator('a.chub-card').filter({ hasText: /Database backups/i }).first();
      await expect(bcpCard).toBeVisible({ timeout: 5000 });
      await bcpCard.click({ force: true });
      await page.waitForTimeout(2000);

      console.log('[DISCOVERY] Current URL:', page.url());

      // 1. All headings
      debugData.headings = await page.evaluate(() =>
        Array.from(document.querySelectorAll('h1, h2, h3, h4')).map(el => ({
          tag: el.tagName, text: el.textContent?.trim().slice(0, 120), className: el.className
        }))
      );
      console.log('[DISCOVERY] Headings:', JSON.stringify(debugData.headings, null, 2));

      // 2. All inputs  🛡️ FIX: <HTMLInputElement> generic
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

      // 3. All buttons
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

      // 4. All toggles/switches (NIGHTLY, Email, Drive)
      debugData.toggles = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="toggle"], [class*="switch"], [role="switch"], [class*="pill-toggle"], [class*="chan"], [class*="channel"], [class*="bcp"]');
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

      // 5. All sections/cards
      debugData.sections = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[class*="card"], [class*="section"], [class*="panel"], [class*="bcp"], [class*="backup"], [class*="chan"]'))
          .slice(0, 25).map(el => ({
            tag: el.tagName, className: el.className,
            text: el.textContent?.trim().slice(0, 200),
            childCount: el.children.length
          }))
      );
      console.log('[DISCOVERY] Sections:', JSON.stringify(debugData.sections, null, 2));

      // 6. Warning banners / notes
      debugData.banners = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="banner"], [class*="warning"], [class*="alert"], [role="alert"], [class*="info"], [class*="note"], [class*="hint"], [class*="bcp-note"]');
        return Array.from(els).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 300)
        }));
      });
      console.log('[DISCOVERY] Banners/Notes:', JSON.stringify(debugData.banners, null, 2));

      // 7. Encryption note text
      debugData.encryptionNote = await page.evaluate(() => {
        const body = document.body.innerText;
        const match = body.match(/encrypt|private key|built-in key|restoring/i);
        return match ? match[0] : null;
      });
      console.log('[DISCOVERY] Encryption note found:', debugData.encryptionNote);

      // 8. Full page text (first 5000 chars)
      debugData.pageText = (await page.locator('body').innerText()).slice(0, 5000);
      console.log('[DISCOVERY] Page text:\n', debugData.pageText);

      // 9. Screenshot
      await page.screenshot({ path: 'test-results/bcp-expanded-discovery.png', fullPage: true });
      console.log('[DISCOVERY] Screenshot saved: test-results/bcp-expanded-discovery.png');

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