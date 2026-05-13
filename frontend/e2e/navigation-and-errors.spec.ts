import { expect, test } from '@playwright/test';
import { setupMockApi } from './helpers/apiMock';
import { createOrderThroughUi, goToSection, loginAsOps } from './helpers/ui';

test.describe('navigation and error scenarios', () => {
  test('navigates to critical operations surfaces', async ({ page }) => {
    await setupMockApi(page);
    await loginAsOps(page);

    await goToSection(page, /orders/i, '/orders');
    await expect(page.getByText(/orders|FC-ORD-001|Green Harvest Bistro/i).first()).toBeVisible();

    await goToSection(page, /matching/i, '/matching');
    await expect(page.getByText(/matching|recommendation|score|listing-limpopo-001/i).first()).toBeVisible();

    await goToSection(page, /logistics|routes/i, '/logistics');
    await expect(page.getByText(/logistics|route|Limpopo to Gauteng|cost per kg/i).first()).toBeVisible();

    await goToSection(page, /whatsapp|conversations/i, '/whatsapp');
    await expect(page.getByText(/whatsapp|conversation|farmer|\+27820000001/i).first()).toBeVisible();
  });

  test('shows a recoverable error when orders cannot be loaded', async ({ page }) => {
    await setupMockApi(page, { forceOrdersFailure: true });
    await loginAsOps(page);
    await goToSection(page, /orders/i, '/orders');

    await expect(
      page.getByText(/orders service temporarily unavailable|failed to load|try again|error/i).first()
    ).toBeVisible();
  });

  test('shows validation feedback when order creation fails', async ({ page }) => {
    await setupMockApi(page, { forceCreateOrderFailure: true });
    await loginAsOps(page);
    await goToSection(page, /orders/i, '/orders');

    const responsePromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/orders') && response.request().method() === 'POST'
    );

    await createOrderThroughUi(page);

    const response = await responsePromise;
    expect(response.status()).toBe(422);

    await expect(
      page.getByText(/quantity must be available|validation|could not create|failed to create|error/i).first()
    ).toBeVisible();
  });
});
