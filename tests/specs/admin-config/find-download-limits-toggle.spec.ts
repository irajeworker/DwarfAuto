import { test, expect } from '@playwright/test';

test.describe('Find Download Limits Toggle @superadmin', () => {
  test('Dump all elements containing "download" or "limit" text', async ({ page }) => {
    await page.goto('/config/vod-config', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    console.log('\n========== FIND DOWNLOAD LIMITS TOGGLE ==========');

    // Find ALL elements containing "download" or "limit" (case-insensitive)
    const matches = await page.evaluate(() => {
      const results: Array<{
        tag: string;
        className: string;
        id: string;
        role: string | null;
        text: string;
        parentTag: string;
        parentClass: string;
        ariaChecked: string | null;
        disabled: boolean;
        type: string;
        html: string;
      }> = [];

      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_ELEMENT,
        {
          acceptNode(node) {
            const el = node as Element;
            const text = el.textContent || '';
            if (/download|limit/i.test(text)) {
              return NodeFilter.FILTER_ACCEPT;
            }
            return NodeFilter.FILTER_SKIP;
          }
        }
      );

      let current: Node | null;
      while ((current = walker.nextNode())) {
        const el = current as Element;
        const text = (el.textContent || '').trim().slice(0, 100);

        // ✅ FIX: Convert NodeList to Array before using .filter()
        const directText = Array.from(el.childNodes)
          .filter(n => n.nodeType === Node.TEXT_NODE)
          .map(n => n.textContent?.trim())
          .filter(Boolean)
          .join(' ');

        if (/download|limit/i.test(directText) || /download|limit/i.test(text)) {
          results.push({
            tag: el.tagName.toLowerCase(),
            className: el.className || '',
            id: el.id || '',
            role: el.getAttribute('role'),
            text: text,
            parentTag: el.parentElement?.tagName.toLowerCase() || '',
            parentClass: el.parentElement?.className || '',
            ariaChecked: el.getAttribute('aria-checked'),
            disabled: (el as HTMLButtonElement).disabled || false,
            type: (el as HTMLInputElement).type || '',
            html: el.outerHTML.slice(0, 400)
          });
        }
      }

      return results;
    });

    console.log(`Found ${matches.length} elements matching "download" or "limit":\n`);
    matches.forEach((m, i) => {
      console.log(`--- Match #${i + 1} ---`);
      console.log(`  Tag:       <${m.tag}>`);
      console.log(`  Class:     "${m.className}"`);
      console.log(`  ID:        "${m.id}"`);
      console.log(`  Role:      ${m.role}`);
      console.log(`  Text:      "${m.text}"`);
      console.log(`  Parent:    <${m.parentTag}> class="${m.parentClass}"`);
      console.log(`  AriaCheck: ${m.ariaChecked}`);
      console.log(`  Disabled:  ${m.disabled}`);
      console.log(`  Type:      ${m.type}`);
      console.log(`  HTML:      ${m.html}`);
      console.log('');
    });

    // Also dump all buttons on the page for reference
    const allButtons = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button')).map(el => ({
        tag: el.tagName,
        text: el.textContent?.trim().slice(0, 80),
        className: el.className,
        ariaLabel: el.getAttribute('aria-label'),
        disabled: el.disabled
      }))
    );

    console.log('\n========== ALL BUTTONS ON PAGE ==========');
    allButtons.forEach((b, i) => {
      console.log(`  [${i}] <${b.tag}> "${b.text}" class="${b.className}" aria="${b.ariaLabel}" disabled=${b.disabled}`);
    });

    // Screenshot
    await page.screenshot({ path: 'test-results/download-limits-debug.png', fullPage: true });
    console.log('\n✅ Screenshot saved: test-results/download-limits-debug.png');
    console.log('========== End Discovery ==========\n');
  });
});