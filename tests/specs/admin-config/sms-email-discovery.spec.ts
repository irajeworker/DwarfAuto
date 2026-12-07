import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('SMS & Email Gateway Discovery @superadmin', () => {
  const outputPath = path.join(__dirname, '../../test-results/sms-email-discovery.json');
  const debugData: any = { sms: {}, email: {} };

  async function dumpSubModule(page: any, url: string, label: string) {
    console.log(`\n========== ${label} DISCOVERY ==========`);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    const data: any = { url, title: '', headings: [], inputs: [], buttons: [], toggles: [], sections: [], pageText: '' };

    // Title / heading
    data.title = await page.locator('h1, h2').first().innerText().catch(() => 'NOT FOUND');
    console.log(`[${label}] Title:`, data.title);

    // Headings
    data.headings = await page.evaluate(() =>
      Array.from(document.querySelectorAll('h1, h2, h3, h4')).map(el => ({
        tag: el.tagName, text: el.textContent?.trim().slice(0, 100), className: el.className
      }))
    );

    // Inputs (text, password, number, etc.)
    data.inputs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('input, select, textarea')).map(el => ({
        tag: el.tagName,
        type: (el as HTMLInputElement).type,
        name: el.name, id: el.id,
        placeholder: el.placeholder,
        className: el.className,
        value: (el as HTMLInputElement).value?.slice(0, 80),
        disabled: el.disabled,
        readOnly: (el as HTMLInputElement).readOnly,
        labelText: (() => {
          const label = document.querySelector(`label[for="${el.id}"]`);
          return label ? label.textContent?.trim() : null;
        })(),
        parentText: el.parentElement?.textContent?.trim().slice(0, 100)
      }))
    );
    console.log(`[${label}] Inputs:`, JSON.stringify(data.inputs, null, 2));

    // Buttons
    data.buttons = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button, [role="button"]')).map(el => ({
        tag: el.tagName,
        text: el.textContent?.trim().slice(0, 80),
        className: el.className,
        type: el.getAttribute('type'),
        disabled: el.disabled,
        ariaLabel: el.getAttribute('aria-label')
      }))
    );
    console.log(`[${label}] Buttons:`, JSON.stringify(data.buttons, null, 2));

    // Toggles / switches
    data.toggles = await page.evaluate(() => {
      const els = document.querySelectorAll('[class*="toggle"], [class*="switch"], [role="switch"], [class*="pill-toggle"]');
      return Array.from(els).map(el => ({
        tag: el.tagName,
        className: el.className,
        role: el.getAttribute('role'),
        ariaChecked: el.getAttribute('aria-checked'),
        text: el.textContent?.trim().slice(0, 80),
        parentText: el.parentElement?.textContent?.trim().slice(0, 100)
      }));
    });
    console.log(`[${label}] Toggles:`, JSON.stringify(data.toggles, null, 2));

    // Sections / cards
    data.sections = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[class*="card"], [class*="section"], [class*="panel"], [class*="block"], [class*="config"]'))
        .slice(0, 15).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 200),
          childCount: el.children.length
        }))
    );

    // Page text (first 3000 chars)
    data.pageText = (await page.locator('body').innerText()).slice(0, 3000);
    console.log(`[${label}] Page text:\n`, data.pageText);

    // Screenshot
    await page.screenshot({ path: `test-results/${label.toLowerCase().replace(/\s/g, '-')}-discovery.png`, fullPage: true });

    return data;
  }

  test('Dump SMS Gateway and Email Gateway structure', async ({ page }) => {
    try {
      debugData.sms = await dumpSubModule(page, '/config/sms-gateway', 'SMS Gateway');
      debugData.email = await dumpSubModule(page, '/config/email-gateway', 'Email Gateway');
    } catch (e: any) {
      debugData.error = e.message;
      console.log('[DISCOVERY] ERROR:', e.message);
    } finally {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, JSON.stringify(debugData, null, 2));
      console.log(`\n✅ Saved: ${outputPath}`);
    }
  });
});