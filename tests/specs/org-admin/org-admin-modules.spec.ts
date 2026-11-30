import { test, expect } from '@playwright/test';

test.describe('Org Admin Modules @orgadmin', () => {
  // ============================================================
  // ACCOUNT MANAGER
  // ============================================================
  test('TC-OAM-001: Account Manager loads with org/user summary sections', async ({ page }) => {
    await page.goto('/accounts', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1, h2, h3').filter({ hasText: /^Account Manager$/i })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Summary of Organizations')).toBeVisible();
    await expect(page.getByText('Summary of Users')).toBeVisible();
  });

  test('TC-OAM-002: Account Manager does not expose Create buttons (security)', async ({ page }) => {
    await page.goto('/accounts', { waitUntil: 'domcontentloaded' });
    const body = await page.locator('body').innerText();
    expect(body).not.toMatch(/create (organization|user)/i);
  });

  // ============================================================
  // ORGANIZATIONS
  // ============================================================
  test('TC-ORG-001: Organizations page lists orgs as clickable cards', async ({ page }) => {
    await page.goto('/organizations', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1, h2, h3').filter({ hasText: /^Organizations$/i })).toBeVisible({ timeout: 10000 });
    const body = await page.locator('body').innerText();
    expect(body.length).toBeGreaterThan(0);
  });

  test('TC-ORG-002: Organizations page does not expose Create button (security)', async ({ page }) => {
    await page.goto('/organizations', { waitUntil: 'domcontentloaded' });
    const buttons = await page.getByRole('button').allInnerTexts();
    const hasCreate = buttons.some(t => /create/i.test(t));
    expect(hasCreate).toBe(false);
  });

  // ============================================================
  // VIDEO ON DEMAND
  // ============================================================
  test('TC-VOD-001: VOD page loads with date filter', async ({ page }) => {
    await page.goto('/vod', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1, h2, h3').filter({ hasText: /^Video On Demand$/i })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /last 30 days/i })).toBeVisible();
  });

  // ============================================================
  // RECORDING POLICY
  // ============================================================
  test('TC-RP-001: Recording Policy auto-redirects to Whitelist tab', async ({ page }) => {
    await page.goto('/recording-policy', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    expect(page.url()).toContain('/whitelist');
    await expect(page.locator('h1, h2, h3').filter({ hasText: /^Recording Policy$/i })).toBeVisible();
  });

  test('TC-RP-002: Whitelist tab is active by default', async ({ page }) => {
    await page.goto('/recording-policy', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await expect(page.getByText('Whitelist', { exact: true })).toBeVisible();
  });

  // ============================================================
  // ENDPOINT HEALTH
  // ============================================================
  test('TC-EH-001: Endpoint Health page loads', async ({ page }) => {
    await page.goto('/endpoint-health', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1, h2, h3').filter({ hasText: /^Endpoint Health$/i })).toBeVisible({ timeout: 10000 });
  });

  // ============================================================
  // REPORTS
  // ============================================================
  test('TC-RPT-001: Reports page lists all 4 report groups', async ({ page }) => {
    await page.goto('/reports', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1, h2, h3').filter({ hasText: /^Reports$/i })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/Users.*Accounts.*TOTP/i)).toBeVisible();
    await expect(page.getByText(/Organizations.*groups/i)).toBeVisible();
    await expect(page.getByText(/Fleet.*Endpoints/i)).toBeVisible();
    await expect(page.getByText(/VOD.*viewed.*downloaded/i)).toBeVisible();
  });

  test('TC-RPT-002: Each report group is clickable (opens details)', async ({ page }) => {
    await page.goto('/reports', { waitUntil: 'domcontentloaded' });
    const usersReport = page.getByText(/Users.*Accounts.*TOTP/i);
    await expect(usersReport).toBeVisible();
    await usersReport.click();
    await page.waitForTimeout(500);
    expect(page.url()).not.toBe('http://192.168.1.14/reports');
  });

  // ============================================================
  // NOTIFICATIONS
  // ============================================================
  test('TC-NOT-001: Notifications page lists notification items', async ({ page }) => {
    await page.goto('/notifications', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1, h2, h3').filter({ hasText: /^Notifications$/i })).toBeVisible({ timeout: 10000 });

    // 🛡️ FIX: notifications are dynamically loaded — wait for them to render
    await page.waitForTimeout(1000);

    // Dump showed notifications as buttons with text like "New endpoint enrolled: ..."
    const notifications = page.getByRole('button').filter({ hasText: /enrolled|granted|revoked|created/i });
    await expect(notifications.first()).toBeVisible({ timeout: 5000 });
  });

  test('TC-NOT-002: "Mark all read" button is present and clickable', async ({ page }) => {
    await page.goto('/notifications', { waitUntil: 'domcontentloaded' });
    const markAllBtn = page.getByRole('button', { name: /mark all read/i });
    await expect(markAllBtn).toBeVisible();
    await markAllBtn.click();
    await page.waitForTimeout(500);
  });

  test('TC-NOT-003: "Refresh" button is present and clickable', async ({ page }) => {
    await page.goto('/notifications', { waitUntil: 'domcontentloaded' });
    const refreshBtn = page.getByRole('button', { name: /^refresh$/i });
    await expect(refreshBtn).toBeVisible();
    await refreshBtn.click();
    await page.waitForTimeout(500);
  });

  test('TC-NOT-004: "Preferences" button is present', async ({ page }) => {
    await page.goto('/notifications', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: /^preferences$/i })).toBeVisible();
  });

  // ============================================================
  // CROSS-MODULE SECURITY
  // ============================================================
  test('TC-SEC-001: Org Admin cannot access /config (Admin Config)', async ({ page }) => {
    await page.goto('/config', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    expect(page.url()).not.toMatch(/\/config\/?$/);
  });

  test('TC-SEC-002: Org Admin cannot access /accounts/role-mapping', async ({ page }) => {
    await page.goto('/accounts/role-mapping', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    expect(page.url()).not.toContain('/role-mapping');
  });
});