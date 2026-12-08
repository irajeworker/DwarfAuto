import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('RBAC Discovery @superadmin', () => {
  // ✅ process.cwd() is ALWAYS the project root when running `npx playwright`
  const PROJECT_ROOT = process.cwd();
  const SUPER_ADMIN_AUTH = path.join(PROJECT_ROOT, '.auth', 'user.json');
  const ORG_ADMIN_AUTH = path.join(PROJECT_ROOT, '.auth', 'org-user.json');
  const outputPath = path.join(PROJECT_ROOT, 'tests', 'test-results', 'rbac-discovery.json');

  const ALL_MODULES = [
    'SMS Gateway', 'Email Gateway', 'MFA Configure', 'Alerts',
    'Domain Controller', 'License', 'VOD Configuration', 'BCP'
  ];

  async function getVisibleModules(page: any): Promise<string[]> {
    const bodyText = await page.locator('body').innerText();
    console.log(`[DEBUG] Body text length: ${bodyText.length} chars`);
    console.log(`[DEBUG] First 500 chars:\n${bodyText.slice(0, 500)}`);

    const visible: string[] = [];
    for (const moduleName of ALL_MODULES) {
      if (bodyText.toLowerCase().includes(moduleName.toLowerCase())) {
        visible.push(moduleName);
      }
    }
    return visible;
  }

  test('Compare module visibility: Super Admin vs Org Admin', async ({ browser }) => {
    const debugData: any = {};

    try {
      console.log(`\n[DEBUG] PROJECT_ROOT: ${PROJECT_ROOT}`);
      console.log(`[DEBUG] SUPER_ADMIN_AUTH: ${SUPER_ADMIN_AUTH} (exists: ${fs.existsSync(SUPER_ADMIN_AUTH)})`);
      console.log(`[DEBUG] ORG_ADMIN_AUTH: ${ORG_ADMIN_AUTH} (exists: ${fs.existsSync(ORG_ADMIN_AUTH)})`);

      // ==========================================
      // 1. SUPER ADMIN SESSION
      // ==========================================
      console.log('\n========== SUPER ADMIN MODULE VISIBILITY ==========');
      let saModules: string[] = [];

      if (fs.existsSync(SUPER_ADMIN_AUTH)) {
        const ctx = await browser.newContext({ storageState: SUPER_ADMIN_AUTH });
        const page = await ctx.newPage();
        await page.goto('/config', { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(3000);
        console.log(`[DEBUG] URL: ${page.url()}`);
        saModules = await getVisibleModules(page);
        console.log('[SUPER ADMIN] Visible modules:', saModules);
        await ctx.close();
      } else {
        console.log('[SUPER ADMIN] ❌ Auth file not found');
      }
      debugData.superAdminVisible = saModules;

      // ==========================================
      // 2. ORG ADMIN SESSION
      // ==========================================
      console.log('\n========== ORG ADMIN MODULE VISIBILITY ==========');
      let oaModules: string[] = [];

      if (fs.existsSync(ORG_ADMIN_AUTH)) {
        const ctx = await browser.newContext({ storageState: ORG_ADMIN_AUTH });
        const page = await ctx.newPage();
        await page.goto('/config', { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(3000);
        console.log(`[DEBUG] URL: ${page.url()}`);
        oaModules = await getVisibleModules(page);
        console.log('[ORG ADMIN] Visible modules:', oaModules);
        await ctx.close();
      } else {
        console.log('[ORG ADMIN] ❌ Auth file not found');
      }
      debugData.orgAdminVisible = oaModules;

      // ==========================================
      // 3. COMPARISON
      // ==========================================
      console.log('\n========== RBAC ACCESS COMPARISON ==========');

      const superOnly = saModules.filter(m => !oaModules.includes(m));
      const shared = saModules.filter(m => oaModules.includes(m));
      const orgOnly = oaModules.filter(m => !saModules.includes(m));

      console.log(`\n🔒 SUPER ADMIN ONLY (${superOnly.length}):`);
      superOnly.forEach(m => console.log(`  - ${m}`));

      console.log(`\n✅ SHARED ACCESS (${shared.length}):`);
      shared.forEach(m => console.log(`  - ${m}`));

      console.log(`\n🟢 ORG ADMIN ONLY (${orgOnly.length}):`);
      orgOnly.forEach(m => console.log(`  - ${m}`));

      debugData.comparison = { superAdminOnly: superOnly, shared, orgAdminOnly: orgOnly };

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