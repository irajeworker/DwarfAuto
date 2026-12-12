import { Page, Locator, expect } from '@playwright/test';

export class ReportsPage {
  readonly page: Page;

  // Landing
  readonly pageTitle: Locator;

  // Sub-report elements
  readonly fromDateInput: Locator;
  readonly toDateInput: Locator;
  readonly searchInput: Locator;
  readonly chartBtn: Locator;
  readonly tableBtn: Locator;
  readonly exportBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.locator('h1').first();
    this.fromDateInput = page.locator('input[type="date"]').first();
    this.toDateInput = page.locator('input[type="date"]').nth(1);
    this.searchInput = page.locator('input[placeholder="Search..."]').first();
    this.chartBtn = page.getByRole('button', { name: 'Chart' });
    this.tableBtn = page.getByRole('button', { name: 'Table' });
    this.exportBtn = page.getByRole('button', { name: /Export/i });
  }

  async gotoLanding() {
    await this.page.goto('/reports', { waitUntil: 'networkidle', timeout: 30000 });
    await this.page.waitForTimeout(2000);
  }

  async gotoSubReport(url: string) {
    await this.page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await this.page.locator('text=Loading...').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    await this.page.waitForTimeout(2000);
  }

    async setFromDate(isoDate: string): Promise<void> {
    await this.fromDateInput.fill(isoDate);
    await this.page.waitForTimeout(1500);
  }

  async search(text: string): Promise<void> {
    await this.searchInput.fill(text);
    await this.page.waitForTimeout(1000);
  }

  async clickChart(): Promise<void> {
    await this.chartBtn.click({ force: true });
    await this.page.waitForTimeout(1500);
  }

  async clickTable(): Promise<void> {
    await this.tableBtn.click({ force: true });
    await this.page.waitForTimeout(1500);
  }

  // True when a large chart SVG (main report chart) is rendered
  async isChartVisible(): Promise<boolean> {
    const { sizes } = await this.getChartSvgDetails();
    return sizes.some(s => {
      const [w, h] = s.split('x').map(Number);
      return w >= 500 && h >= 150;
    });
  }

    // ✅ Switch to Table view so row-level data (usernames, actions, org names) is present
  async switchToTable(): Promise<void> {
    const btn = this.page.getByRole('button', { name: 'Table' });
    if (await btn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await btn.click({ force: true });
      await this.page.waitForTimeout(1500);
    }
  }

  async getBodyText(): Promise<string> {
    return await this.page.locator('body').innerText();
  }

  async isDashboardRedirect(): Promise<boolean> {
    const bodyText = await this.getBodyText();
    return /Global Endpoint Distribution|View endpoints →/i.test(bodyText);
  }

  async getRecordCount(): Promise<string> {
    const bodyText = await this.getBodyText();
    const match = bodyText.match(/(\d[\d,]*)\s+records?/i);
    return match ? match[0] : '0 records';
  }

  async getRecordCountNumber(): Promise<number> {
    const text = await this.getRecordCount();
    return parseInt(text.replace(/[^0-9]/g, '')) || 0;
  }

  // ✅ Deep: Get chart SVG details (size, presence)
  async getChartSvgDetails(): Promise<{ count: number; sizes: string[] }> {
    return await this.page.evaluate(() => {
      const svgs = Array.from(document.querySelectorAll('svg'));
      const chartSvgs = svgs.filter(s => {
        const r = s.getBoundingClientRect();
        return r.width > 100 && r.height > 50;
      });
      return {
        count: chartSvgs.length,
        sizes: chartSvgs.map(s => {
          const r = s.getBoundingClientRect();
          return `${Math.round(r.width)}x${Math.round(r.height)}`;
        })
      };
    });
  }

  // ✅ Deep: Get chart labels (text elements near charts)
  async getChartLabels(): Promise<string[]> {
    return await this.page.evaluate(() => {
      const labels = Array.from(document.querySelectorAll('h4, h5, [class*="chart-title"], [class*="label"]'));
      return labels.map(el => el.textContent?.trim()).filter(t => t && t.length < 50);
    });
  }

  // ✅ Deep: Get summary card texts
  async getSummaryCards(): Promise<string[]> {
    return await this.page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[class*="card"], [class*="stat"], [class*="metric"]'));
      return cards.slice(0, 10).map(el => el.textContent?.trim().slice(0, 200)).filter(t => t && t.length > 3);
    });
  }

  // ✅ Deep: Switch to Table view and get columns + sample rows
  async getTableData(): Promise<{ columns: string[]; sampleRows: string[][] }> {
    await this.tableBtn.click({ force: true });
    await this.page.waitForTimeout(1500);

    const data = await this.page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('tr, [class*="row"]')).slice(0, 5);
      const allCells: string[][] = rows.map(row => {
        const cells = Array.from(row.querySelectorAll('td, [class*="cell"], div'));
        return cells.map(cell => cell.textContent?.trim().slice(0, 60)).filter(t => t);
      }).filter(r => r.length > 1);

      return {
        columns: [], // Tables use div rows, not th headers
        sampleRows: allCells.slice(0, 3)
      };
    });

    // Switch back to Chart
    await this.chartBtn.click({ force: true });
    await this.page.waitForTimeout(1000);

    return data;
  }

  // ✅ Deep: Search and return filtered record count
  async searchAndGetCount(query: string): Promise<{ count: string; countNum: number; containsQuery: boolean }> {
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(2000);
    const countText = await this.getRecordCount();
    const bodyText = await this.getBodyText();
    await this.searchInput.fill('');
    await this.page.waitForTimeout(1000);
    return {
      count: countText,
      countNum: parseInt(countText.replace(/[^0-9]/g, '')) || 0,
      containsQuery: new RegExp(query, 'i').test(bodyText)
    };
  }

  // ✅ Deep: Set date range and return record count
  async setDateRangeAndGetCount(from: string, to: string): Promise<{ count: string; countNum: number }> {
    await this.fromDateInput.fill(from);
    await this.page.waitForTimeout(1500);
    const countText = await this.getRecordCount();
    return {
      count: countText,
      countNum: parseInt(countText.replace(/[^0-9]/g, '')) || 0
    };
  }

  // ✅ Deep: Get export options
  async getExportOptions(): Promise<string[]> {
    await this.exportBtn.click({ force: true });
    await this.page.waitForTimeout(500);
    const options = await this.page.evaluate(() => {
      const items = document.querySelectorAll('[class*="menu"] button, [class*="dropdown"] button, [role="menuitem"]');
      return Array.from(items).map(el => el.textContent?.trim()).filter(t => t);
    });
    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(300);
    return options;
  }

  // ✅ Deep: Download CSV and verify content
  async downloadAndVerifyCsv(expectedHeaders: string[]): Promise<{ success: boolean; headers: string[]; rowCount: number }> {
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.exportBtn.click({ force: true }),
      this.page.waitForTimeout(500),
      this.page.locator('text=CSV').click({ force: true })
    ]);

    const filePath = await download.path();
    if (!filePath) return { success: false, headers: [], rowCount: 0 };

    const fs = await import('fs');
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());
    const headers = lines[0]?.split(',').map(h => h.trim().replace(/"/g, '')) || [];
    const rowCount = lines.length - 1;

    const headerMatch = expectedHeaders.some(h => headers.some(fh => fh.toLowerCase().includes(h.toLowerCase())));

    return { success: headerMatch, headers, rowCount };
  }

  async getVisibleCategories(): Promise<string[]> {
    return await this.page.evaluate((validNames: string[]) => {
      const cards = Array.from(document.querySelectorAll('[class*="card"]'));
      return cards.map(card => card.querySelector('h3, h4, [class*="title"]')?.textContent?.trim())
        .filter(t => t && validNames.includes(t));
    }, ['Security', 'Users', 'Organizations', 'Fleet', 'VOD', 'System', 'License']);
  }

  async getVisibleTabs(): Promise<string[]> {
    return await this.page.evaluate(() => {
      const tabs = document.querySelectorAll('a.rpl-tab');
      return Array.from(tabs).map(el => el.textContent?.trim()).filter(t => t);
    });
  }
}