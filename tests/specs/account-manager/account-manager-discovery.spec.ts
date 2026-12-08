import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Account Manager Discovery @superadmin', () => {
  const outputPath = path.join(process.cwd(), 'tests/test-results/account-manager-discovery.json');

  test('Dump Account Manager page structure to JSON', async ({ browser }) => {
    const debugData: any = {};

    try {
      const authPath = path.join(process.cwd(), '.auth', 'user.json');
      console.log(`[DEBUG] Auth file exists: ${fs.existsSync(authPath)}`);

      const context = await browser.newContext({ storageState: authPath });
      const page = await context.newPage();

      // Try clicking the sidebar link first
      await page.goto('/', { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(2000);
      
      const amLink = page.getByRole('link', { name: /Account Manager/i }).first();
      if (await amLink.isVisible({ timeout: 3000 }).catch(() => false)) {
        await amLink.click();
        await page.waitForTimeout(2000);
        console.log('[DISCOVERY] Clicked Account Manager sidebar link');
      } else {
        // Fallback URLs
        await page.goto('/account-manager', { waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
      }

      console.log('\n========== ACCOUNT MANAGER DISCOVERY ==========');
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

      // 4. Tables/Rows (for user lists)
      debugData.tables = await page.evaluate(() => {
        const rows = document.querySelectorAll('tr, [class*="row"], [class*="user"], [class*="account"]');
        return Array.from(rows).slice(0, 15).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 150), childCount: el.children.length
        }));
      });
      console.log('[DISCOVERY] Tables/Rows:', JSON.stringify(debugData.tables, null, 2));

      // 5. Full page text (first 4000 chars)
      debugData.pageText = (await page.locator('body').innerText()).slice(0, 4000);
      console.log('[DISCOVERY] Page text:\n', debugData.pageText);

      // 6. Screenshot
      await page.screenshot({ path: 'test-results/account-manager-discovery.png', fullPage: true });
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