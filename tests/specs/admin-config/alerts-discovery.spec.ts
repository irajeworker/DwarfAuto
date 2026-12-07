import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Alerts Discovery @superadmin', () => {
  const outputPath = path.join(__dirname, '../../test-results/alerts-discovery.json');

  test('Dump Alerts page structure to JSON', async ({ page }) => {
    const debugData: any = {};

    try {
      await page.goto('/config/alerts', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2000);

      console.log('\n========== ALERTS DISCOVERY ==========');
      console.log('[DISCOVERY] Current URL:', page.url());

      // 1. Page title / heading
      const title = await page.locator('h1, h2').first().innerText().catch(() => 'NOT FOUND');
      debugData.title = title;
      console.log('[DISCOVERY] Title:', title);

      // 2. All headings
      debugData.headings = await page.evaluate(() =>
        Array.from(document.querySelectorAll('h1, h2, h3, h4')).map(el => ({
          tag: el.tagName, text: el.textContent?.trim().slice(0, 120), className: el.className
        }))
      );
      console.log('[DISCOVERY] Headings:', JSON.stringify(debugData.headings, null, 2));

      // 3. All inputs (search, email, thresholds)
      debugData.inputs = await page.evaluate(() =>
        Array.from(document.querySelectorAll('input, select, textarea')).map(el => ({
          tag: el.tagName,
          type: (el as HTMLInputElement).type,
          name: el.name, id: el.id,
          placeholder: el.placeholder,
          className: el.className,
          value: (el as HTMLInputElement).value?.slice(0, 80),
          disabled: el.disabled,
          readOnly: (el as HTMLInputElement).readOnly,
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
          disabled: el.disabled,
          ariaLabel: el.getAttribute('aria-label'),
          ariaExpanded: el.getAttribute('aria-expanded')
        }))
      );
      console.log('[DISCOVERY] Buttons:', JSON.stringify(debugData.buttons, null, 2));

      // 5. All toggles/switches
      debugData.toggles = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="toggle"], [class*="switch"], [role="switch"], [class*="pill-toggle"], [class*="checkbox"]');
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

      // 6. All sections/cards (alert events, categories)
      debugData.sections = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[class*="card"], [class*="section"], [class*="panel"], [class*="alert"], [class*="event"], [class*="matrix"], [class*="row"]'))
          .slice(0, 30).map(el => ({
            tag: el.tagName, className: el.className,
            text: el.textContent?.trim().slice(0, 200),
            childCount: el.children.length
          }))
      );
      console.log('[DISCOVERY] Sections (first 30):', JSON.stringify(debugData.sections, null, 2));

      // 7. Warning banners
      debugData.banners = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="banner"], [class*="warning"], [class*="alert-banner"], [role="alert"]');
        return Array.from(els).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 200)
        }));
      });
      console.log('[DISCOVERY] Banners:', JSON.stringify(debugData.banners, null, 2));

      // 8. Expand/collapse arrows
      debugData.expandArrows = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="expand"], [class*="arrow"], [aria-expanded]');
        return Array.from(els).slice(0, 20).map(el => ({
          tag: el.tagName, className: el.className,
          ariaExpanded: el.getAttribute('aria-expanded'),
          text: el.textContent?.trim().slice(0, 60)
        }));
      });
      console.log('[DISCOVERY] Expand arrows:', JSON.stringify(debugData.expandArrows, null, 2));

      // 9. Severity badges
      debugData.severityBadges = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="severity"], [class*="badge"], [class*="critical"], [class*="warning"], [class*="info"]');
        return Array.from(els).slice(0, 30).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 40)
        }));
      });
      console.log('[DISCOVERY] Severity badges:', JSON.stringify(debugData.severityBadges, null, 2));

      // 10. Recipients section
      debugData.recipients = await page.evaluate(() => {
        const els = document.querySelectorAll('[class*="recipient"], [class*="email-tag"], [class*="chip"]');
        return Array.from(els).map(el => ({
          tag: el.tagName, className: el.className,
          text: el.textContent?.trim().slice(0, 80)
        }));
      });
      console.log('[DISCOVERY] Recipients:', JSON.stringify(debugData.recipients, null, 2));

      // 11. Full page text (first 4000 chars)
      debugData.pageText = (await page.locator('body').innerText()).slice(0, 4000);
      console.log('[DISCOVERY] Page text:\n', debugData.pageText);

      // 12. Screenshot
      await page.screenshot({ path: 'test-results/alerts-discovery.png', fullPage: true });
      console.log('[DISCOVERY] Screenshot saved: test-results/alerts-discovery.png');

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