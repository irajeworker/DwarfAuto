import { Page, Browser, BrowserContext } from '@playwright/test';

// 🛡️ FIX: Added suggestedSelector to the interface
export interface ElementData {
  tag: string;
  text: string;
  ariaRole: string;
  ariaLabel: string;
  placeholder: string;
  type: string;
  id: string;
  dataTestId: string;
  href: string;
  classes: string;
  isDisabled: boolean;
  suggestedSelector?: string;
}

export interface CrawlResult {
  url: string;
  route: string;
  title: string;
  elements: ElementData[];
  timestamp: string;
}

interface CrawlOptions {
  maxPages?: number;
  timeout?: number;
  includeQueryParams?: boolean;
}

function generateSmartSelector(data: ElementData): string {
  if (data.dataTestId) return `[data-testid="${data.dataTestId}"]`;
  if (data.id) return `#${data.id}`;
  if (data.ariaLabel) return `[aria-label="${data.ariaLabel}"]`;
  if (data.placeholder) return `[placeholder="${data.placeholder}"]`;
  if (data.text && data.text.length < 50) return `text="${data.text}"`;
  return `${data.tag}${data.classes ? '.' + data.classes.split(' ').filter(Boolean).join('.') : ''}`;
}

export class MasterCrawler {
  private browser: Browser;
  private context: BrowserContext;
  private page: Page;
  private discoveredUrls: Set<string>;
  private visited: Set<string>;
  private results: CrawlResult[];
  private maxPages: number;
  private timeout: number;
  private includeQueryParams: boolean;

  constructor(browser: Browser, options: CrawlOptions = {}) {
    this.browser = browser;
    this.context = browser.contexts()[0] || browser.newContext();
    this.page = this.context.pages()[0] || this.context.newPage();
    this.discoveredUrls = new Set();
    this.visited = new Set();
    this.results = [];
    this.maxPages = options.maxPages ?? 50;
    this.timeout = options.timeout ?? 30000;
    this.includeQueryParams = options.includeQueryParams ?? false;
  }

  async crawl(baseUrl: string): Promise<CrawlResult[]> {
    const BASE_URL = baseUrl.replace(/\/$/, '');

    // Seed with the base URL
    this.discoveredUrls.add(BASE_URL);

    while (this.discoveredUrls.size > 0 && this.results.length < this.maxPages) {
      const url = this.discoveredUrls.values().next().value;
      if (!url) break;

      this.discoveredUrls.delete(url);

      if (this.visited.has(url)) continue;
      if (!url.startsWith(BASE_URL)) continue; // skip external

      this.visited.add(url);
      const route = url.replace(BASE_URL, '') || '/';

      try {
        const result = await this.crawlPage(url, route);
        this.results.push(result);
      } catch (err) {
        console.warn(`[Crawler] Failed to crawl ${url}: ${err}`);
      }
    }

    return this.results;
  }

  private async crawlPage(url: string, route: string): Promise<CrawlResult> {
    await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: this.timeout });
    await this.page.waitForTimeout(1000);

    const title = await this.page.title();
    const elements = await this.extractElements();

    // Discover new links
    const links = await this.page.$$eval('a[href]', (anchors) =>
      anchors.map((a) => a.href).filter(Boolean)
    );

    for (const link of links) {
      const normalized = this.includeQueryParams ? link : link.split('?')[0];
      if (normalized.startsWith(url.split('/')[0])) {
        this.discoveredUrls.add(normalized);
      }
    }

    return {
      url,
      route,
      title,
      elements,
      timestamp: new Date().toISOString(),
    };
  }

  private async extractElements(): Promise<ElementData[]> {
    return this.page.$$eval('*', (nodes) => {
      return nodes.map((node) => {
        const el = node as HTMLElement;
        return {
          tag: el.tagName.toLowerCase(),
          text: (el.innerText || '').slice(0, 100),
          ariaRole: el.getAttribute('role') || '',
          ariaLabel: el.getAttribute('aria-label') || '',
          placeholder: (el as HTMLInputElement).placeholder || '',
          type: (el as HTMLInputElement).type || '',
          id: el.id || '',
          dataTestId: el.getAttribute('data-testid') || '',
          href: (el as HTMLAnchorElement).href || '',
          classes: el.className || '',
          isDisabled: (el as HTMLButtonElement).disabled || false,
        };
      }).filter((e) => e.tag !== 'script' && e.tag !== 'style' && e.tag !== 'head');
    });
  }

  async generateUIReport(): Promise<string> {
    let report = '# UI Map Report\n\n';
    report += `Generated: ${new Date().toISOString()}\n`;
    report += `Pages crawled: ${this.results.length}\n\n`;

    for (const result of this.results) {
      report += `## ${result.route}\n`;
      report += `- URL: ${result.url}\n`;
      report += `- Title: ${result.title}\n`;
      report += `- Elements: ${result.elements.length}\n\n`;

      for (const el of result.elements) {
        // 🛡️ FIX: use the optional suggestedSelector
        (el as any).suggestedSelector = generateSmartSelector(el);
        report += `### ${el.tag}\n`;
        report += `  - Text: ${el.text}\n`;
        report += `  - Role: ${el.ariaRole}\n`;
        report += `  - Label: ${el.ariaLabel}\n`;
        report += `  - Selector: ${(el as any).suggestedSelector}\n\n`;
      }
    }

    return report;
  }

  async close() {
    await this.page.close();
  }
}