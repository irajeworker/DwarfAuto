import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Reports Full Discovery @superadmin', () => {
  const outputPath = path.join(process.cwd(), 'tests/test-results/reports-full-discovery.json');

  // Direct URLs for each sub-report (based on screenshots + URL patterns)
  const SUB_REPORTS = [
    // Security (4)
    { category: 'Security', name: 'Login attempts', url: '/reports/security/logins' },
    { category: 'Security', name: 'Failed logins', url: '/reports/security/failed-logins' },
    { category: 'Security', name: 'MFA usage', url: '/reports/security/mfa' },
    { category: 'Security', name: 'Sessions', url: '/reports/security/sessions' },
    // Users (5)
    { category: 'Users', name: 'User summary', url: '/reports/users/summary' },
    { category: 'Users', name: 'User changes', url: '/reports/users/changes' },
    { category: 'Users', name: 'TOTP audit', url: '/reports/users/totp-audit' },
    { category: 'Users', name: 'Org mappings', url: '/reports/users/org-mappings' },
    { category: 'Users', name: 'Mapping changes', url: '/reports/users/mapping-changes' },
    // Organizations (4) — guessed URLs
    { category: 'Organizations', name: 'Org summary', url: '/reports/organizations/summary' },
    { category: 'Organizations', name: 'Org changes', url: '/reports/organizations/changes' },
    { category: 'Organizations', name: 'Group mappings', url: '/reports/organizations/group-mappings' },
    { category: 'Organizations', name: 'Mapping changes', url: '/reports/organizations/mapping-changes' },
    // Fleet (4) — guessed URLs
    { category: 'Fleet', name: 'Endpoint summary', url: '/reports/fleet/summary' },
    { category: 'Fleet', name: 'Enrollments', url: '/reports/fleet/enrollments' },
    { category: 'Fleet', name: 'Uninstalls', url: '/reports/fleet/uninstalls' },
    { category: 'Fleet', name: 'Endpoint changes', url: '/reports/fleet/changes' },
    // VOD (2) — guessed URLs
    { category: 'VOD', name: 'Viewers', url: '/reports/vod/viewers' },
    { category: 'VOD', name: 'Downloads', url: '/reports/vod/downloads' },
    // System (3) — guessed URLs
    { category: 'System', name: 'Config changes', url: '/reports/system/config-changes' },
    { category: 'System', name: 'Trusted domains', url: '/reports/system/trusted-domains' },
    { category: 'System', name: 'Domain changes', url: '/reports/system/domain-changes' },
    // License (3) — guessed URLs
    { category: 'License', name: 'Seat usage', url: '/reports/license/seats' },
    { category: 'License', name: 'History', url: '/reports/license/history' },
    { category: 'License', name: 'Usage', url: '/reports/license/usage' },
  ];

  test('Discover all report sub-reports', async ({ browser }) => {
    test.setTimeout(300000); // 5 minutes for full discovery
    const debugData: any = { categories: {} };

    try {
      const authPath = path.join(process.cwd(), '.auth', 'user.json');
      const context = await browser.newContext({ storageState: authPath });
      const page = await context.newPage();

      for (const report of SUB_REPORTS) {
        console.log(`\n[DISCOVERY] ${report.category} > ${report.name}`);
        console.log(`[DISCOVERY] URL: ${report.url}`);

        if (!debugData.categories[report.category]) {
          debugData.categories[report.category] = [];
        }

        try {
          await page.goto(report.url, { waitUntil: 'networkidle', timeout: 20000 });
          await page.waitForTimeout(2000);

          // Wait for "Loading..." to disappear
          await page.locator('text=Loading...').waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
          await page.waitForTimeout(1000);

          // Check if page loaded correctly (not 404)
          const bodyText = await page.locator('body').innerText();
          const is404 = /not found|404|page doesn't exist/i.test(bodyText);

          if (is404) {
            console.log(`[DISCOVERY] ❌ 404 — URL may be wrong`);
            debugData.categories[report.category].push({
              name: report.name, url: report.url, status: '404', error: 'Page not found'
            });
            continue;
          }

          // Extract data using page.evaluate (always works)
          const reportData = await page.evaluate(() => {
            const bodyText = document.body.innerText;

            // Get all button texts
            const buttons = Array.from(document.querySelectorAll('button')).map(el => el.textContent?.trim()).filter(t => t && t.length < 50);

            // Get summary cards (elements with numbers)
            const cards = Array.from(document.querySelectorAll('[class*="card"], [class*="stat"], [class*="metric"]'))
              .slice(0, 10).map(el => el.textContent?.trim().slice(0, 100));

            // Get chart presence
            const chartCount = document.querySelectorAll('canvas, svg').length;

            // Get table headers
            const headers = Array.from(document.querySelectorAll('th')).map(el => el.textContent?.trim()).filter(t => t);

            // Get record count
            const recordMatch = bodyText.match(/(\d[\d,]*)\s+records?/i);

            // Get FROM/TO date values
            const dateInputs = Array.from(document.querySelectorAll('input[type="date"]')).map(el => el.value);

            return {
              buttons: buttons.slice(0, 20),
              cards: cards,
              chartCount,
              headers,
              recordCount: recordMatch ? recordMatch[0] : 'Not found',
              dates: dateInputs,
              bodyPreview: bodyText.slice(0, 500)
            };
          });

          console.log(`[DISCOVERY] ✅ Loaded`);
          console.log(`[DISCOVERY] Buttons:`, reportData.buttons);
          console.log(`[DISCOVERY] Cards:`, reportData.cards);
          console.log(`[DISCOVERY] Charts: ${reportData.chartCount}`);
          console.log(`[DISCOVERY] Headers:`, reportData.headers);
          console.log(`[DISCOVERY] Records: ${reportData.recordCount}`);
          console.log(`[DISCOVERY] Dates:`, reportData.dates);

          debugData.categories[report.category].push({
            name: report.name,
            url: report.url,
            status: 'OK',
            buttons: reportData.buttons,
            cards: reportData.cards,
            chartCount: reportData.chartCount,
            headers: reportData.headers,
            recordCount: reportData.recordCount,
            dates: reportData.dates
          });

        } catch (e: any) {
          console.log(`[DISCOVERY] ⚠️ Error: ${e.message.slice(0, 100)}`);
          debugData.categories[report.category].push({
            name: report.name, url: report.url, status: 'ERROR', error: e.message.slice(0, 100)
          });
        }
      }

      console.log('\n========== End Discovery ==========\n');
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