import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Recording Policy Discovery @superadmin', () => {
  const outputPath = path.join(process.cwd(), 'tests/test-results/recording-policy-discovery.json');

  test('Dump Recording Policy page structure to JSON', async ({ browser }) => {
    const debugData: any = {};

    try {
      const authPath = path.join(process.cwd(), '.auth', 'user.json');
      console.log(`[DEBUG] Auth file exists: ${fs.existsSync(authPath)}`);

      const context = await browser.newContext({ storageState: authPath });
      const page = await context.newPage();

      // Navigate via sidebar link
      await page.goto('/', { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(2000);

      const rpLink = page.getByRole('link', { name: /Recording Policy/i }).first();
      if (await rpLink.isVisible({ timeout: 3000 }).catch(() => false)) {
        await rpLink.click();
        await page.waitForTimeout(2000);
        console.log('[DISCOVERY] ✅ Clicked Recording Policy sidebar link');
      } else {
        await page.goto('/recording-policy', { waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
      }

      console.log('\n========== RECORDING POLICY DISCOVERY ==========');
      console.log('[DISCOVERY] Current URL:', page.url());

      // 1. Headings
      debugData.headings = await page.evaluate(() =>
        Array.from(document.querySelectorAll('h1, h2, h3, h4')).map(el => ({
          tag: el.tagName, text: el.textContent?.trim().slice(0, 120), className: el.className
        }))
      );
      console.log('[DISCOVERY] Headings:', JSON.stringify(debugData.headings, null, 2));

      // 2. Inputs
      debugData.inputs = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLInputElement>('input, select, textarea')).map(el => ({
          tag: el.tagName, type: el.type, name: el.name, id: el.id,
          placeholder: el.placeholder, className: el.className,
          value: el.value?.slice(0, 80), disabled: el.disabled, readOnly: el.readOnly,
          parentText: el.parentElement?.textContent?.trim().slice(0, 120)
        }))
      );
      console.log('[DISCOVERY] Inputs:', JSON.stringify(debugData.inputs, null, 2));

      // 3. Buttons
      debugData.buttons = await page.evaluate(() =>
        Array.from(document.querySelectorAll('button, [role="button"]')).map(el => ({
          tag: el.tagName, text: el.textContent?.trim().slice(0, 80),
          className: el.className, type: el.getAttribute('type'),
          disabled: (el as HTMLButtonElement).disabled, ariaLabel: el.getAttribute('aria-label')
        }))
      );
      console.log('[DISCOVERY] Buttons:', JSON.stringify(debugData.buttons, null, 2));

      // 4. Toggles/Checkboxes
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

      // 5. Tables/Rows (for policy list)
      debugData.tables = await page.evaluate(() => {
        const rows = document.querySelectorAll('tr, [class*="row"], [class*="policy"], [class*="rule"]');
        return Array.from(rows).slice(0, 20).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 200), childCount: el.children.length
        }));
      });
      console.log('[DISCOVERY] Tables/Rows:', JSON.stringify(debugData.tables, null, 2));

      // 6. Sections/Cards
      debugData.sections = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[class*="card"], [class*="section"], [class*="panel"], [class*="policy"], [class*="rule"]'))
          .slice(0, 20).map(el => ({
            tag: el.tagName, className: el.className,
            text: el.textContent?.trim().slice(0, 200), childCount: el.children.length
          }))
      );
      console.log('[DISCOVERY] Sections:', JSON.stringify(debugData.sections, null, 2));

      // 7. Full page text (first 4000 chars)
      debugData.pageText = (await page.locator('body').innerText()).slice(0, 4000);
      console.log('[DISCOVERY] Page text:\n', debugData.pageText);

      // 8. Screenshot
      await page.screenshot({ path: 'test-results/recording-policy-discovery.png', fullPage: true });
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