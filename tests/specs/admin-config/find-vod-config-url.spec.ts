import { test, expect } from '@playwright/test';

test.describe('Find VOD Config URL @superadmin', () => {
  test('Click "Open VOD settings" from Dashboard and capture URL', async ({ page }) => {
    // Go to Dashboard first
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    // Find and click "Open VOD settings →"
    const vodSettingsLink = page.getByRole('button', { name: /Open VOD settings/i }).first();
    const visible = await vodSettingsLink.isVisible({ timeout: 5000 }).catch(() => false);

    if (visible) {
      await vodSettingsLink.click({ force: true });
      await page.waitForTimeout(2000);

      const url = page.url();
      console.log(`\n✅ VOD Configuration URL found: ${url}`);

      // Dump page text to confirm it's the config page
      const bodyText = await page.locator('body').innerText();
      const hasConfigElements = /Local drive|Network share|Test connection|Download credits/i.test(bodyText);
      console.log(`Has config elements: ${hasConfigElements}`);

      // Also check for "Save Changes" button
      const saveBtn = page.getByRole('button', { name: 'Save Changes' });
      const hasSave = await saveBtn.isVisible({ timeout: 2000 }).catch(() => false);
      console.log(`Has Save Changes button: ${hasSave}`);
    } else {
      console.log('\n❌ "Open VOD settings" button not found on Dashboard');

      // Try navigating to /vod and look for a settings/config link there
      await page.goto('/vod', { waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.waitForTimeout(1500);

      const vodBody = await page.locator('body').innerText();
      console.log('VOD listing page text snippet:', vodBody.slice(0, 500));

      // Look for any config/settings link
      const configLinks = await page.evaluate(() =>
        Array.from(document.querySelectorAll('a[href], button')).map(el => ({
          tag: el.tagName,
          href: el.getAttribute('href'),
          text: el.textContent?.trim().slice(0, 60),
          className: el.className
        })).filter(item => /config|setting|manage/i.test(item.text || item.href || ''))
      );
      console.log('Potential config links:', JSON.stringify(configLinks, null, 2));
    }
  });
});