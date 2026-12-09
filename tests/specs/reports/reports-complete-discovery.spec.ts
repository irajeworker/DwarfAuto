import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Reports Complete Discovery @superadmin', () => {
  const outputPath = path.join(process.cwd(), 'tests/test-results/reports-complete-discovery.json');

  // ✅ CORRECT URL MAP (extracted from actual .rpl-tab hrefs)
  const SUB_REPORT_URLS: Record<string, Record<string, string>> = {
    'Security': {
      'Login attempts': '/reports/security/logins',
      'Failed logins': '/reports/security/failed-logins',
      'MFA usage': '/reports/security/mfa-usage',
      'Sessions': '/reports/security/sessions'
    },
    'Users': {
      'User summary': '/reports/users/summary',
      'User changes': '/reports/users/changes',
      'TOTP audit': '/reports/users/totp-audit',
      'Org mappings': '/reports/users/org-mappings',
      'Mapping changes': '/reports/users/mapping-changes'
    },
    'Organizations': {
      'Organization summary': '/reports/organizations/summary',
      'Organization changes': '/reports/organizations/changes',
      'Group summary': '/reports/organizations/group-summary',
      'Group changes': '/reports/organizations/group-changes'
    },
    'Fleet': {
      'Endpoint inventory': '/reports/fleet/inventory',
      'Uninstalls': '/reports/fleet/uninstalls'
    },
    'VOD': {
      'Downloads': '/reports/vod/downloads'
    },
    'System': {
      'Configuration': '/reports/system/config',
      'Config changes': '/reports/system/config-changes',
      'Trusted domains': '/reports/system/trusted-domains'
    },
    'License': {
      'License': '/reports/license/license',
      'License summary': '/reports/license/summary',
      'License history': '/reports/license/history'
    }
  };

  // Org Admin visible categories (from RBAC discovery)
  const ORG_ADMIN_CATEGORIES = ['Users', 'Organizations', 'Fleet', 'VOD'];
  // Org Admin missing TOTP audit (from RBAC discovery)
  const ORG_ADMIN_HIDDEN_TABS: Record<string, string[]> = {
    'Users': ['TOTP audit']
  };

  async function waitForReportLoad(page: any): Promise<void> {
    await page.locator('text=Loading...').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(2000);
  }

  async function captureSubReportDetails(page: any, tabName: string): Promise<any> {
    await waitForReportLoad(page);
    const data: any = { name: tabName, url: page.url() };

    const bodyText: string = await page.locator('body').innerText();
    data.isDashboardRedirect = /Global Endpoint Distribution|View endpoints →/i.test(bodyText);

    // Filters (date inputs, search, selects)
    data.filters = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input, select'));
      return inputs.map(el => ({
        tag: el.tagName,
        type: (el as HTMLInputElement).type,
        placeholder: (el as HTMLInputElement).placeholder,
        value: (el as HTMLInputElement).value,
        parentLabel: el.parentElement?.textContent?.trim().slice(0, 30)
      })).filter((f: any) => f.type === 'date' || f.placeholder?.toLowerCase().includes('search') || f.tag === 'SELECT');
    });

    // Summary cards (metrics)
    data.summaryCards = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[class*="card"], [class*="stat"], [class*="metric"]'));
      return cards.slice(0, 10).map(el => el.textContent?.trim().slice(0, 150)).filter(t => t && t.length > 3);
    });

    // Record count
    const recordMatch = bodyText.match(/(\d[\d,]*)\s+records?/i);
    data.recordCount = recordMatch ? recordMatch[0] : 'Not found';

    // Charts
    data.chartCount = await page.evaluate(() => document.querySelectorAll('canvas, svg').length);

    // Table columns (click Table view)
    const tableBtn = page.getByRole('button', { name: 'Table' });
    if (await tableBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await tableBtn.click();
      await page.waitForTimeout(1000);
    }
    data.tableColumns = await page.evaluate(() => {
      const headers = Array.from(document.querySelectorAll('th'));
      return headers.map(el => el.textContent?.trim()).filter(t => t && t.length < 50);
    });

    // Export options
    const exportBtn = page.getByRole('button', { name: /Export/i });
    if (await exportBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await exportBtn.click();
      await page.waitForTimeout(500);
      data.exportOptions = await page.evaluate(() => {
        const items = document.querySelectorAll('[class*="menu"] button, [class*="dropdown"] button, a[class*="export"], [role="menuitem"]');
        return Array.from(items).map(el => el.textContent?.trim()).filter(t => t);
      });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    } else {
      data.exportOptions = [];
    }

    return data;
  }

  async function discoverCategory(page: any, categoryName: string, urls: Record<string, string>): Promise<any> {
    console.log(`\n[DISCOVERY] === Category: ${categoryName} ===`);
    const categoryData: any = { name: categoryName, subReports: [] };

    for (const [tabName, url] of Object.entries(urls)) {
      console.log(`\n[DISCOVERY] --- Tab: ${tabName} ---`);
      console.log(`[DISCOVERY] URL: ${url}`);

      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      const details = await captureSubReportDetails(page, tabName);
      categoryData.subReports.push(details);

      console.log(`[DISCOVERY] Dashboard redirect: ${details.isDashboardRedirect}`);
      console.log(`[DISCOVERY] Filters: ${details.filters.length}`);
      console.log(`[DISCOVERY] Record count: ${details.recordCount}`);
      console.log(`[DISCOVERY] Charts: ${details.chartCount}`);
      console.log(`[DISCOVERY] Columns:`, details.tableColumns);
      console.log(`[DISCOVERY] Export:`, details.exportOptions);
    }

    return categoryData;
  }

  test('Discover all reports for Super Admin and Org Admin', async ({ browser }) => {
    test.setTimeout(600000);
    const debugData: any = { superAdmin: {}, orgAdmin: {} };

    try {
      // ==========================================
      // SUPER ADMIN
      // ==========================================
      console.log('\n========== SUPER ADMIN DISCOVERY ==========');
      const saAuth = path.join(process.cwd(), '.auth', 'user.json');
      const saContext = await browser.newContext({ storageState: saAuth });
      const saPage = await saContext.newPage();

      debugData.superAdmin.categories = {};
      for (const [catName, urls] of Object.entries(SUB_REPORT_URLS)) {
        debugData.superAdmin.categories[catName] = await discoverCategory(saPage, catName, urls);
      }

      await saContext.close();

      // ==========================================
      // ORG ADMIN (RBAC)
      // ==========================================
      console.log('\n========== ORG ADMIN DISCOVERY (RBAC) ==========');
      const oaAuth = path.join(process.cwd(), '.auth', 'org-user.json');

      if (!fs.existsSync(oaAuth)) {
        debugData.orgAdmin.error = 'Auth file not found';
      } else {
        const oaContext = await browser.newContext({ storageState: oaAuth });
        const oaPage = await oaContext.newPage();

        await oaPage.goto('/reports', { waitUntil: 'networkidle', timeout: 30000 });
        await oaPage.waitForTimeout(3000);

        const oaUrl = oaPage.url();
        debugData.orgAdmin.url = oaUrl;
        debugData.orgAdmin.isRedirected = oaUrl.includes('/login') || oaUrl.includes('/dashboard');

        if (oaUrl.includes('/reports')) {
          // Get visible categories
          const oaCategories: any[] = await oaPage.evaluate((validNames: string[]) => {
            const cards = Array.from(document.querySelectorAll('[class*="card"]'));
            return cards.map(card => {
              const title = card.querySelector('h3, h4, [class*="title"]')?.textContent?.trim();
              const reportCount = card.textContent?.match(/(\d+)\s+reports?/i)?.[1];
              return { title, reportCount };
            }).filter(c => c.title && validNames.includes(c.title));
          }, ORG_ADMIN_CATEGORIES);

          console.log('[DISCOVERY] Org Admin categories:', oaCategories);
          debugData.orgAdmin.categories = oaCategories;

          // Discover each visible category (minus hidden tabs)
          debugData.orgAdmin.subReports = {};
          for (const cat of oaCategories) {
            const urls = { ...SUB_REPORT_URLS[cat.title] };
            const hiddenTabs = ORG_ADMIN_HIDDEN_TABS[cat.title] || [];
            for (const hidden of hiddenTabs) {
              delete urls[hidden];
            }
            debugData.orgAdmin.subReports[cat.title] = await discoverCategory(oaPage, cat.title, urls);
          }

          // RBAC comparison
          const saCats = Object.keys(debugData.superAdmin.categories);
          const oaCats = oaCategories.map((c: any) => c.title);
          const hiddenCats = saCats.filter(c => !oaCats.includes(c));
          console.log(`\n[RBAC] 🔒 Categories hidden from Org Admin:`, hiddenCats);
          console.log(`[RBAC] 🔒 Tabs hidden from Org Admin:`, ORG_ADMIN_HIDDEN_TABS);
          debugData.rbac = {
            superAdminCategories: saCats,
            orgAdminCategories: oaCats,
            hiddenCategories: hiddenCats,
            hiddenTabs: ORG_ADMIN_HIDDEN_TABS
          };
        }

        await oaContext.close();
      }

      console.log('\n========== End Discovery ==========\n');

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