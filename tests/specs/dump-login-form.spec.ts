import { test } from '@playwright/test';

test.describe('Dump Login Form Structure', () => {
  test('Get login form HTML', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(3000);

    console.log('\n========== LOGIN FORM STRUCTURE ==========');

    // Dump all inputs
    const inputs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('input, select, button')).map(el => ({
        tag: el.tagName,
        type: (el as HTMLInputElement).type,
        name: el.name,
        id: el.id,
        placeholder: el.placeholder,
        className: el.className,
        text: el.textContent?.trim().slice(0, 50),
        value: (el as HTMLInputElement).value?.slice(0, 50),
        parentText: el.parentElement?.textContent?.trim().slice(0, 80)
      }))
    );

    console.log('All form elements:');
    inputs.forEach((el, i) => {
      console.log(`  [${i}] <${el.tag}> type="${el.type}" name="${el.name}" placeholder="${el.placeholder}" class="${el.className}" text="${el.text}"`);
    });

    // Dump the login form/container HTML
    const formHTML = await page.evaluate(() => {
      const form = document.querySelector('form') || 
                   document.querySelector('[class*="login"]') ||
                   document.querySelector('[class*="auth"]');
      return form ? form.outerHTML.slice(0, 2000) : 'No form found';
    });

    console.log('\nLogin form HTML:');
    console.log(formHTML);

    await page.screenshot({ path: 'test-results/login-form-dump.png', fullPage: true });
    console.log('\n✅ Screenshot saved');
  });
});