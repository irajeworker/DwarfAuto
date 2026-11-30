import { test, expect } from '@playwright/test';
import { DashboardPage } from '../../pages/dashboard.page';

test.describe('Dashboard Stat Cards @superadmin', () => {
  let dashboard: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboard = new DashboardPage(page);
    await dashboard.goto();
  });

  test('TC-DASH-001: Verify Sign-ins card displays correctly', async () => {
    await dashboard.verifyStatCardVisible('Sign-ins');
    const v = await dashboard.getStatCardValue('Sign-ins');
    expect(v).toMatch(/^\d+$/);
    console.log(`Sign-ins = ${v}`);
  });

  test('TC-DASH-002: Verify Failed sign-ins card displays correctly', async () => {
    await dashboard.verifyStatCardVisible('Failed sign-ins');
    const v = await dashboard.getStatCardValue('Failed sign-ins');
    expect(v).toMatch(/^\d+$/);
    console.log(`Failed sign-ins = ${v}`);
  });

  test('TC-DASH-003: Verify Recordings card shows 7 months range', async ({ page }) => {
    await dashboard.verifyStatCardVisible('Recordings');
    await expect(page.getByText('7 months').first()).toBeVisible();
  });

  test('TC-DASH-004: Verify Enrolled endpoints shows X/Y format', async () => {
    await dashboard.verifyStatCardVisible('Enrolled endpoints');
    const v = await dashboard.getStatCardValue('Enrolled endpoints');
    expect(v).toMatch(/^\d+\/\d+$/);
    console.log(`Enrolled endpoints = ${v}`);
  });

  test('TC-DASH-005: Verify user chip shows correct Super Admin details', async () => {
    await expect(dashboard.userChip).toBeVisible();
    await expect(dashboard.roleBadge).toHaveText(/SUPER ADMIN/i);
  });
});