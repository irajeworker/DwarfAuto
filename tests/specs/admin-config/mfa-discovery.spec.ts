import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('MFA Configure Discovery @superadmin', () => {
  const outputPath = path.join(process.cwd(), 'tests/test-results/mfa-discovery.json');

  test('Dump MFA Configure page structure to JSON', async ({ browser }) => {
    const debugData: any = {};

    try {
      const authPath = path.join(process.cwd(), '.auth', 'user.json');
      console.log(`[DEBUG] Auth file exists: ${fs.existsSync(authPath)}`);

      const context = await browser.newContext({ storageState: authPath });
      const page = await context.newPage();

      // Try the most likely URL based on Admin Config card pattern
      await page.goto('/config/mfa-configure', { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(2000);

      console.log('\n========== MFA DISCOVERY ==========');
      console.log('[DISCOVERY] Current URL:', page.url());

      // 1. All headings
      debugData.headings = await page.evaluate(() =>
        Array.from(document.querySelectorAll('h1, h2, h3, h4')).map(el => ({
          tag: el.tagName, text: el.textContent?.trim().slice(0, 120), className: el.className
        }))
      );
      console.log('[DISCOVERY] Headings:', JSON.stringify(debugData.headings, null, 2));

      // 2. All inputs
      debugData.inputs = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLInputElement>('input, select, textarea')).map(el => ({
          tag: el.tagName, type: el.type, name: el.name, id: el.id,
          placeholder: el.placeholder, className: el.className,
          value: el.value?.slice(0, 80), disabled: el.disabled, readOnly: el.readOnly,
          parentText: el.parentElement?.textContent?.trim().slice(0, 120)
        }))
      );
      console.log('[DISCOVERY] Inputs:', JSON.stringify(debugData.inputs, null, 2));

      // 3. All buttons
      debugData.buttons = await page.evaluate(() =>
        Array.from(document.querySelectorAll('button, [role="button"]')).map(el => ({
          tag: el.tagName, text: el.textContent?.trim().slice(0, 80),
          className: el.className, type: el.getAttribute('type'),
          disabled: (el as HTMLButtonElement).disabled, ariaLabel: el.getAttribute('aria-label')
        }))
      );
      console.log('[DISCOVERY] Buttons:', JSON.stringify(debugData.buttons, null, 2));

      // 4. All toggles/switches/checkboxes
      debugData.toggles = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="toggle"], [class*="switch"], [role="switch"], [class*="pill-toggle"], input[type="checkbox"]');
        return Array.from(els).map(el => ({
          tag: el.tagName, className: el.className, role: el.getAttribute('role'),
          ariaChecked: el.getAttribute('aria-checked'), checked: (el as HTMLInputElement).checked,
          text: el.textContent?.trim().slice(0, 80),
          parentText: el.parentElement?.textContent?.trim().slice(0, 120)
        }));
      });
      console.log('[DISCOVERY] Toggles/Checkboxes:', JSON.stringify(debugData.toggles, null, 2));

      // 5. All sections/cards
      debugData.sections = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[class*="card"], [class*="section"], [class*="panel"], [class*="mfa"], [class*="config"]'))
          .slice(0, 30).map(el => ({
            tag: el.tagName, className: el.className,
            text: el.textContent?.trim().slice(0, 200), childCount: el.children.length
          }))
      );
      console.log('[DISCOVERY] Sections:', JSON.stringify(debugData.sections, null, 2));

      // 6. Warning banners / notes
      debugData.banners = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="banner"], [class*="warning"], [class*="alert"], [role="alert"], [class*="info"], [class*="note"], [class*="hint"]');
        return Array.from(els).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 300)
        }));
      });
      console.log('[DISCOVERY] Banners/Notes:', JSON.stringify(debugData.banners, null, 2));

      // 7. Full page text (first 5000 chars)
      debugData.pageText = (await page.locator('body').innerText()).slice(0, 5000);
      console.log('[DISCOVERY] Page text:\n', debugData.pageText);

      // 8. Screenshot
      await page.screenshot({ path: 'test-results/mfa-discovery.png', fullPage: true });
      console.log('[DISCOVERY] Screenshot saved');

      console.log('========== End Discovery ==========\n');

      await context.close();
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