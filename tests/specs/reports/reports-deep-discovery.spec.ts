import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Reports Deep Discovery @superadmin', () => {
  const outputPath = path.join(process.cwd(), 'tests/test-results/reports-deep-discovery.json');

  // All 15 working sub-reports
  const WORKING_REPORTS = [
    { category: 'Security', name: 'Login attempts', url: '/reports/security/logins' },
    { category: 'Security', name: 'Failed logins', url: '/reports/security/failed-logins' },
    { category: 'Security', name: 'MFA usage', url: '/reports/security/mfa-usage' },
    { category: 'Security', name: 'Sessions', url: '/reports/security/sessions' },
    { category: 'Users', name: 'User summary', url: '/reports/users/summary' },
    { category: 'Users', name: 'User changes', url: '/reports/users/changes' },
    { category: 'Users', name: 'Mapping changes', url: '/reports/users/mapping-changes' },
    { category: 'Organizations', name: 'Organization summary', url: '/reports/organizations/summary' },
    { category: 'Organizations', name: 'Organization changes', url: '/reports/organizations/changes' },
    { category: 'Organizations', name: 'Group changes', url: '/reports/organizations/group-changes' },
    { category: 'Fleet', name: 'Uninstalls', url: '/reports/fleet/uninstalls' },
    { category: 'VOD', name: 'Downloads', url: '/reports/vod/downloads' },
    { category: 'System', name: 'Config changes', url: '/reports/system/config-changes' },
    { category: 'License', name: 'License summary', url: '/reports/license/summary' },
    { category: 'License', name: 'License history', url: '/reports/license/history' },
  ];

  async function waitForReportLoad(page: any): Promise<void> {
    await page.locator('text=Loading...').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(2000);
  }

  async function deepDiscoverReport(page: any, report: any): Promise<any> {
    console.log(`\n[DEEP] === ${report.category} > ${report.name} ===`);
    const data: any = { ...report };

    await page.goto(report.url, { waitUntil: 'networkidle', timeout: 30000 });
    await waitForReportLoad(page);

    const bodyText: string = await page.locator('body').innerText();

    // 1. Record count
    const recordMatch = bodyText.match(/(\d[\d,]*)\s+records?/i);
    data.recordCount = recordMatch ? recordMatch[0] : 'Not found';

    // 2. Summary cards (metrics)
    data.summaryCards = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[class*="card"], [class*="stat"], [class*="metric"]'));
      return cards.slice(0, 10).map(el => el.textContent?.trim().slice(0, 200)).filter(t => t && t.length > 3);
    });

    // 3. Chart details
    data.chartDetails = await page.evaluate(() => {
      const canvases = Array.from(document.querySelectorAll('canvas'));
      const svgs = Array.from(document.querySelectorAll('svg'));
      
      // Find chart-sized elements (not icons)
      const chartCanvases = canvases.filter(c => {
        const r = c.getBoundingClientRect();
        return r.width > 100 && r.height > 50;
      });
      const chartSvgs = svgs.filter(s => {
        const r = s.getBoundingClientRect();
        return r.width > 100 && r.height > 50;
      });

      // Get chart labels/titles (h4, h5, or elements with "BY" text)
      const chartLabels = Array.from(document.querySelectorAll('h4, h5, [class*="chart-title"], [class*="label"]'))
        .map(el => el.textContent?.trim())
        .filter(t => t && t.length < 50);

      // Get legend items (often in [class*="legend"])
      const legendItems = Array.from(document.querySelectorAll('[class*="legend"] *'))
        .map(el => el.textContent?.trim())
        .filter(t => t && t.length < 50);

      return {
        canvasCount: chartCanvases.length,
        svgCount: chartSvgs.length,
        canvasSizes: chartCanvases.map(c => {
          const r = c.getBoundingClientRect();
          return `${Math.round(r.width)}x${Math.round(r.height)}`;
        }),
        svgSizes: chartSvgs.map(s => {
          const r = s.getBoundingClientRect();
          return `${Math.round(r.width)}x${Math.round(r.height)}`;
        }),
        chartLabels,
        legendItems: [...new Set(legendItems)].slice(0, 10)
      };
    });

    // 4. Click Table view and capture columns + sample rows
    const tableBtn = page.getByRole('button', { name: 'Table' });
    if (await tableBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await tableBtn.click();
      await page.waitForTimeout(1500);

      data.tableDetails = await page.evaluate(() => {
        const headers = Array.from(document.querySelectorAll('th'));
        const rows = Array.from(document.querySelectorAll('tr, [class*="row"]')).slice(0, 5);
        
        return {
          columns: headers.map(el => el.textContent?.trim()).filter(t => t && t.length < 50),
          sampleRows: rows.map(row => {
            const cells = Array.from(row.querySelectorAll('td, [class*="cell"]'));
            return cells.map(cell => cell.textContent?.trim().slice(0, 50)).filter(t => t);
          }).filter(r => r.length > 0)
        };
      });

      console.log(`[DEEP] Table columns:`, data.tableDetails?.columns);
      console.log(`[DEEP] Sample rows:`, data.tableDetails?.sampleRows?.slice(0, 2));

      // Switch back to Chart
      const chartBtn = page.getByRole('button', { name: 'Chart' });
      if (await chartBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await chartBtn.click();
        await page.waitForTimeout(1000);
      }
    } else {
      data.tableDetails = { columns: [], sampleRows: [], note: 'No Table button' };
    }

    // 5. Test search with known value "dwarfsusr"
    const searchInput = page.locator('input[placeholder="Search..."]').first();
    if (await searchInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      await searchInput.fill('dwarfsusr');
      await page.waitForTimeout(2000);
      
      const filteredBodyText = await page.locator('body').innerText();
      const filteredMatch = filteredBodyText.match(/(\d[\d,]*)\s+records?/i);
      data.searchTest = {
        query: 'dwarfsusr',
        filteredRecordCount: filteredMatch ? filteredMatch[0] : 'Not found',
        containsDwarfsusr: /dwarfsusr/i.test(filteredBodyText)
      };
      
      // Clear search
      await searchInput.fill('');
      await page.waitForTimeout(1000);
    } else {
      data.searchTest = { note: 'No search input' };
    }

    // 6. Test date range narrowing (full range → 7 days)
    const fromDateInput = page.locator('input[type="date"]').first();
    const toDateInput = page.locator('input[type="date"]').nth(1);
    
    if (await fromDateInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      const originalCount = data.recordCount;
      
      // Set last 7 days
      const today = new Date();
      const sevenDaysAgo = new Date(today);
      sevenDaysAgo.setDate(today.getDate() - 7);
      
      const formatDate = (d: Date) => d.toISOString().split('T')[0];
      
      await fromDateInput.fill(formatDate(sevenDaysAgo));
      await page.waitForTimeout(1500);
      
      const narrowedBodyText = await page.locator('body').innerText();
      const narrowedMatch = narrowedBodyText.match(/(\d[\d,]*)\s+records?/i);
      
      data.dateFilterTest = {
        originalRange: `${await fromDateInput.inputValue()} to ${await toDateInput.inputValue()}`,
        narrowedRange: `${formatDate(sevenDaysAgo)} to ${formatDate(today)}`,
        originalCount,
        narrowedCount: narrowedMatch ? narrowedMatch[0] : 'Not found'
      };
      
      // Reset to original date
      await fromDateInput.fill('2026-11-09');
      await page.waitForTimeout(1000);
    } else {
      data.dateFilterTest = { note: 'No date filters' };
    }

    // 7. Export options
    const exportBtn = page.getByRole('button', { name: /Export/i });
    if (await exportBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await exportBtn.click();
      await page.waitForTimeout(500);
      data.exportOptions = await page.evaluate(() => {
        const items = document.querySelectorAll('[class*="menu"] button, [class*="dropdown"] button, [role="menuitem"]');
        return Array.from(items).map(el => el.textContent?.trim()).filter(t => t);
      });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    } else {
      data.exportOptions = [];
    }

    console.log(`[DEEP] Records: ${data.recordCount}`);
    console.log(`[DEEP] Charts: ${data.chartDetails.canvasCount} canvas, ${data.chartDetails.svgCount} svg`);
    console.log(`[DEEP] Chart labels:`, data.chartDetails.chartLabels);
    console.log(`[DEEP] Search test: ${data.searchTest.filteredRecordCount}`);
    console.log(`[DEEP] Date filter: ${data.dateFilterTest.narrowedCount || 'N/A'}`);
    console.log(`[DEEP] Export:`, data.exportOptions);

    return data;
  }

  test('Deep discover all working reports', async ({ browser }) => {
    test.setTimeout(600000);
    const debugData: any = { reports: [] };

    try {
      const authPath = path.join(process.cwd(), '.auth', 'user.json');
      const context = await browser.newContext({ storageState: authPath });
      const page = await context.newPage();

      for (const report of WORKING_REPORTS) {
        const details = await deepDiscoverReport(page, report);
        debugData.reports.push(details);
      }

      await context.close();
      console.log('\n========== End Deep Discovery ==========\n');

    } catch (e: any) {
      debugData.error = e.message;
      console.log('[DEEP] ERROR:', e.message);
    } finally {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, JSON.stringify(debugData, null, 2));
      console.log(`✅ Saved: ${outputPath}`);
    }
  });
});