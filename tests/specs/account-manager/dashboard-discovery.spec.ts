import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Dashboard Discovery @superadmin', () => {
  test('Dump complete Dashboard structure to JSON', async ({ page }) => {
    const outputPath = path.join(__dirname, '../../test-results/dashboard-discovery.json');
    const debugData: any = { widgets: [], statCards: [], charts: [], buttons: [], links: [] };

    try {
      // Navigate to Dashboard
      await page.goto('/dashboard', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2000);

      console.log('\n========== DASHBOARD DISCOVERY ==========');
      console.log('[DISCOVERY] Current URL:', page.url());

      // 1. Page title and main heading
      const pageTitle = await page.title();
      debugData.pageTitle = pageTitle;
      console.log('[DISCOVERY] Page title:', pageTitle);

      // 2. Find all stat cards (top row)
      const statCards = await page.evaluate(() => {
        // Look for cards with large numbers
        const cards = document.querySelectorAll('[class*="stat"], [class*="card"], [class*="metric"]');
        return Array.from(cards).slice(0, 10).map(el => ({
          tag: el.tagName,
          className: el.className,
          text: el.textContent?.trim().slice(0, 200),
          childCount: el.children.length
        }));
      });
      debugData.statCards = statCards;
      console.log('[DISCOVERY] Stat cards (first 10):', JSON.stringify(statCards, null, 2));

      // 3. Find all widgets/sections
      const widgets = await page.evaluate(() => {
        const sections = document.querySelectorAll('section, [class*="widget"], [class*="panel"], [class*="chart"], [class*="map"], [class*="donut"], [class*="gauge"]');
        return Array.from(sections).slice(0, 20).map(el => ({
          tag: el.tagName,
          className: el.className,
          text: el.textContent?.trim().slice(0, 150),
          id: el.id
        }));
      });
      debugData.widgets = widgets;
      console.log('[DISCOVERY] Widgets (first 20):', JSON.stringify(widgets, null, 2));

      // 4. Find all headings (widget titles)
      const headings = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('h1, h2, h3, h4')).map(el => ({
          tag: el.tagName,
          text: el.textContent?.trim().slice(0, 100),
          className: el.className
        }));
      });
      debugData.headings = headings;
      console.log('[DISCOVERY] Headings:', JSON.stringify(headings, null, 2));

      // 5. Find all buttons (Zoom, View endpoints, Open VOD settings, etc.)
      const buttons = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('button, [role="button"]')).map(el => ({
          tag: el.tagName,
          text: el.textContent?.trim().slice(0, 80),
          className: el.className,
          ariaLabel: el.getAttribute('aria-label')
        }));
      });
      debugData.buttons = buttons;
      console.log('[DISCOVERY] Buttons:', JSON.stringify(buttons, null, 2));

      // 6. Find all links (View endpoints →, Open VOD settings →, Open gallery →, etc.)
      const links = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a')).map(el => ({
          text: el.textContent?.trim().slice(0, 80),
          href: el.getAttribute('href'),
          className: el.className
        }));
      });
      debugData.links = links;
      console.log('[DISCOVERY] Links:', JSON.stringify(links, null, 2));

      // 7. Find all inputs (Search bar)
      const inputs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('input, textarea')).map(el => ({
          tag: el.tagName,
          type: (el as HTMLInputElement).type,
          placeholder: el.placeholder,
          className: el.className
        }));
      });
      debugData.inputs = inputs;
      console.log('[DISCOVERY] Inputs:', JSON.stringify(inputs, null, 2));

      // 8. Find map-specific elements
      const mapElements = await page.evaluate(() => {
        const mapContainer = document.querySelector('[class*="map"], [class*="leaflet"], [class*="globe"]');
        if (!mapContainer) return { found: false };
        
        const zoomControls = mapContainer.querySelectorAll('[class*="zoom"], [class*="control"]');
        const markers = mapContainer.querySelectorAll('[class*="marker"], [class*="pin"], svg circle');
        
        return {
          found: true,
          containerClass: mapContainer.className,
          zoomControlCount: zoomControls.length,
          markerCount: markers.length,
          zoomButtons: Array.from(zoomControls).map(el => ({
            text: el.textContent?.trim(),
            className: el.className
          }))
        };
      });
      debugData.mapElements = mapElements;
      console.log('[DISCOVERY] Map elements:', JSON.stringify(mapElements, null, 2));

      // 9. Find donut/gauge chart elements
      const chartElements = await page.evaluate(() => {
        const donuts = document.querySelectorAll('[class*="donut"], [class*="pie"], svg circle, svg path');
        const gauges = document.querySelectorAll('[class*="gauge"], [class*="speedometer"]');
        
        return {
          donutCount: donuts.length,
          gaugeCount: gauges.length,
          donutClasses: Array.from(donuts).slice(0, 5).map(el => el.className),
          gaugeClasses: Array.from(gauges).slice(0, 5).map(el => el.className)
        };
      });
      debugData.chartElements = chartElements;
      console.log('[DISCOVERY] Chart elements:', JSON.stringify(chartElements, null, 2));

      // 10. Find avatar menu and notification bell
      const topbarElements = await page.evaluate(() => {
        const avatar = document.querySelector('[class*="avatar"], [class*="profile"]');
        const bell = document.querySelector('[class*="bell"], [class*="notification"]');
        const search = document.querySelector('input[placeholder*="Search"]');
        
        return {
          avatar: avatar ? { className: avatar.className, text: avatar.textContent?.trim() } : null,
          bell: bell ? { className: bell.className, text: bell.textContent?.trim() } : null,
          search: search ? { placeholder: search.placeholder, className: search.className } : null
        };
      });
      debugData.topbarElements = topbarElements;
      console.log('[DISCOVERY] Topbar elements:', JSON.stringify(topbarElements, null, 2));

      // 11. Full page text (first 3000 chars)
      const pageText = await page.locator('body').innerText();
      debugData.pageText = pageText.slice(0, 3000);
      console.log('[DISCOVERY] Page text (first 3000 chars):\n', pageText.slice(0, 3000));

      // 12. Screenshot
      await page.screenshot({ path: 'test-results/dashboard-discovery.png', fullPage: true });
      console.log('[DISCOVERY] Screenshot saved: test-results/dashboard-discovery.png');

      console.log('========== End Discovery ==========\n');

    } catch (error: any) {
      debugData.error = error.message;
      console.log('[DISCOVERY] ERROR:', error.message);
    } finally {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, JSON.stringify(debugData, null, 2));
      console.log(`✅ Debug output saved to: ${outputPath}`);
    }
  });
});