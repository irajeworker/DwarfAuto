import { chromium } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function deleteVisible(page: any, searchBox: any, prefix: string) {
  await searchBox.fill(prefix);
  await page.waitForTimeout(400);
  let guard = 0;
  while (guard++ < 60) {
    const actions = page.getByRole('button', { name: new RegExp(`Actions for ${prefix}`, 'i') }).first();
    if (!(await actions.count())) break;
    await actions.click({ force: true }).catch(() => {});
    await page.waitForTimeout(400);

    // menu Delete = the VISIBLE one
    const menuDelete = page.getByRole('button', { name: 'Delete', exact: true }).filter({ visible: true }).first();
    if (!(await menuDelete.isVisible().catch(() => false))) break;
    await menuDelete.click({ force: true }).catch(() => {});
    await page.waitForTimeout(400);

    // modal Delete = the VISIBLE one after menu closes
    const modalDelete = page.getByRole('button', { name: 'Delete', exact: true }).filter({ visible: true }).first();
    if (!(await modalDelete.isVisible().catch(() => false))) break;
    await modalDelete.click({ force: true }).catch(() => {});
    await page.waitForTimeout(600);
  }
  await searchBox.clear();
  return page.getByRole('button', { name: new RegExp(`Actions for ${prefix}`, 'i') }).count();
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ storageState: 'playwright/.auth/superadmin.json' });
  page.setDefaultTimeout(6000);
  const baseUrl = process.env.BASE_URL || 'http://192.168.1.27';
  await page.goto(`${baseUrl}/accounts`, { timeout: 30000 });
  await page.waitForLoadState('domcontentloaded');

  const orgSearch  = page.getByRole('textbox', { name: /search organizations/i });
  const userSearch = page.getByRole('textbox', { name: /search users/i });
  const report: string[] = [];

  for (const p of ['AutoTestOrg', 'ToDelete']) {
    const left = await deleteVisible(page, orgSearch, p);
    report.push(`ORG ${p}: ${left} rows remaining`);
  }
  for (const p of ['autouser', 'deluser']) {
    const left = await deleteVisible(page, userSearch, p);
    report.push(`USER ${p}: ${left} rows remaining`);
  }

  await browser.close();
  console.log('🧹 Cleanup pass finished:');
  report.forEach(r => console.log('   ' + r));
  const stuck = report.some(r => !r.endsWith('0 rows remaining'));
  if (stuck) console.log('   ⚠️ Anything remaining = backend delete defect (org) — file with dev.');
  else console.log('   ✅ DB is clean.');
})().catch(e => { console.error('❌ Cleanup crashed:', e.message); process.exit(1); });