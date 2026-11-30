import { test, expect } from '@playwright/test';

test.describe('Org Admin @orgadmin', () => {
  test('TC-ORGADMIN-001: Dashboard loads with org-specific stats', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });

    // 🛡️ FIX (from screenshots): "Users" and "in your organizations" are SEPARATE
    // nodes in the stat card. Assert them individually.
    await expect(page.getByText('Users', { exact: true })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('in your organizations', { exact: false })).toBeVisible();
    await expect(page.getByText('Enrolled endpoints', { exact: false })).toBeVisible();
    await expect(page.getByText('Online now', { exact: false })).toBeVisible();
    await expect(page.getByText('Recordings', { exact: false }).first()).toBeVisible();

    // Body-level fallback proves the org-scoped data rendered
    const body = await page.locator('body').innerText();
    expect(body).toContain('in your organizations');
  });

  test('TC-ORGADMIN-002: Sidebar does not show Admin Config (security check)', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    const sidebar = page.locator('nav a, .sidebar a, [class*="nav"] a');
    const texts = await sidebar.allInnerTexts();
    const hasAdminConfig = texts.some(t => t.toLowerCase().includes('admin config'));
    expect(hasAdminConfig).toBe(false);
  });

  test('TC-ORGADMIN-003: Can navigate to Account Manager', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Account Manager' }).click();
    await page.waitForLoadState('domcontentloaded');
    expect(page.url()).not.toContain('/login');
  });

  test('TC-ORGADMIN-004: Can navigate to Organizations', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Organizations' }).click();
    await page.waitForLoadState('domcontentloaded');
    expect(page.url()).not.toContain('/login');
  });

  test('TC-ORGADMIN-005: Can navigate to Video On Demand', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Video On Demand' }).click();
    await page.waitForLoadState('domcontentloaded');
    expect(page.url()).not.toContain('/login');
  });

  test('TC-ORGADMIN-006: Can navigate to Recording Policy', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Recording Policy' }).click();
    await page.waitForLoadState('domcontentloaded');
    expect(page.url()).not.toContain('/login');
  });

  test('TC-ORGADMIN-007: Can navigate to Endpoint Health', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Endpoint Health' }).click();
    await page.waitForLoadState('domcontentloaded');
    expect(page.url()).not.toContain('/login');
  });

  test('TC-ORGADMIN-008: Can navigate to Reports', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Reports' }).click();
    await page.waitForLoadState('domcontentloaded');
    expect(page.url()).not.toContain('/login');
  });

  test('TC-ORGADMIN-009: Can navigate to Notifications', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Notifications' }).click();
    await page.waitForLoadState('domcontentloaded');
    expect(page.url()).not.toContain('/login');
  });

  test('TC-ORGADMIN-010: Dashboard shows "View endpoints" button', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button').filter({ hasText: /View endpoints/i })).toBeVisible({ timeout: 10000 });
  });

  test('TC-ORGADMIN-011: Dashboard shows "Open VOD settings" button', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button').filter({ hasText: /Open VOD settings/i })).toBeVisible();
  });

  test('TC-ORGADMIN-012: Dashboard shows "Open gallery" button', async ({ page }) => {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button').filter({ hasText: /Open gallery/i })).toBeVisible();
  });
});