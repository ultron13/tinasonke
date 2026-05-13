import { expect, test } from '@playwright/test';
import { setupMockApi } from './helpers/apiMock';
import { fillRequired, loginAsOps } from './helpers/ui';

test.describe('authentication', () => {
  test.beforeEach(async ({ page }) => {
    await setupMockApi(page);
  });

  test('rejects invalid credentials with a visible error', async ({ page }) => {
    await page.goto('/login');

    await fillRequired(page, [
      page.getByLabel(/email/i),
      page.getByPlaceholder(/email/i),
      page.locator('input[name="email"]'),
      page.locator('input[type="email"]')
    ], 'ops@example.com');

    await fillRequired(page, [
      page.getByLabel(/password/i),
      page.getByPlaceholder(/password/i),
      page.locator('input[name="password"]'),
      page.locator('input[type="password"]')
    ], 'wrong-password');

    await Promise.all([
      page.waitForResponse((response) => response.url().includes('/api/v1/auth/login') && response.status() === 401),
      page.getByRole('button', { name: /log in|login|sign in/i }).click()
    ]);

    await expect(page.getByText(/invalid email or password|invalid credentials|unauthori[sz]ed/i)).toBeVisible();
  });

  test('logs in as an operations user', async ({ page }) => {
    await loginAsOps(page);

    await expect(page.getByText(/ops user|dashboard|orders|matching|logistics/i).first()).toBeVisible();
  });

  test('protects authenticated pages from anonymous users', async ({ page }) => {
    await page.goto('/orders');
    await page.waitForLoadState('networkidle');

    await expect(
      page.getByText(/log in|login|sign in|unauthenticated|unauthori[sz]ed/i).first()
    ).toBeVisible();
  });
});
