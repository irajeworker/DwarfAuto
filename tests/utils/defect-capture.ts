import { Page, TestInfo } from '@playwright/test';
import fs from 'fs';
import path from 'path';

export class AppDefectError extends Error {
  constructor(public ref: string, message: string) {
    super(message);
    this.name = 'AppDefectError';
  }
}

// Reads the DWARF global error toast, e.g. "An unexpected error occurred in the DWARF system. (Ref: DFDD91F6)"
export async function readAppError(page: Page): Promise<{ text: string; ref: string } | null> {
  const toast = page.getByText(/unexpected error occurred/i).first();
  if (!(await toast.isVisible().catch(() => false))) return null;
  const text = ((await toast.textContent()) || '').replace(/\s+/g, ' ').trim();
  const ref = (text.match(/Ref:\s*([A-Z0-9]+)/i) || [])[1] || 'NO-REF';
  return { text, ref };
}

export async function captureDefect(page: Page, testInfo: TestInfo) {
  if (testInfo.status === 'passed' || testInfo.status === 'skipped') return;
  const err = await readAppError(page);
  if (!err) return; // selector issue, not an app defect

  const shot = path.join('screenshots', `DEFECT-${err.ref}-${testInfo.title.replace(/\W+/g, '_')}.png`);
  fs.mkdirSync('screenshots', { recursive: true });
  await page.screenshot({ path: shot, fullPage: true });

  await testInfo.attach(`app-defect-${err.ref}`, { body: err.text, contentType: 'text/plain' });
  testInfo.annotations.push({ type: 'APP DEFECT', description: `${err.text} → ${shot}` });

  const ledger = path.join('test-results', 'defects.json');
  const list = fs.existsSync(ledger) ? JSON.parse(fs.readFileSync(ledger, 'utf-8')) : [];
  list.push({ test: testInfo.title, ref: err.ref, message: err.text, screenshot: shot, url: page.url(), when: new Date().toISOString() });
  fs.writeFileSync(ledger, JSON.stringify(list, null, 2));
}