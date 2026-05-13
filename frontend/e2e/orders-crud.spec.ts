import { expect, test } from '@playwright/test';
import { setupMockApi } from './helpers/apiMock';
import {
  cancelVisibleOrder,
  createOrderThroughUi,
  goToSection,
  loginAsOps,
  updateVisibleOrderQuantity
} from './helpers/ui';

test.describe('orders CRUD operations', () => {
  test.beforeEach(async ({ page }) => {
    await setupMockApi(page);
    await loginAsOps(page);
    await goToSection(page, /orders/i, '/orders');
  });

  test('lists existing orders', async ({ page }) => {
    await expect(page.getByText(/Green Harvest Bistro|FC-ORD-001/i).first()).toBeVisible();
    await expect(page.getByText(/Tomatoes/i).first()).toBeVisible();
  });

  test('creates, updates, and cancels an order', async ({ page }) => {
    const createResponsePromise = page.waitForResponse(
      (response) => response.url().includes('/api/v1/orders') && response.request().method() === 'POST'
    );

    await createOrderThroughUi(page);

    const createResponse = await createResponsePromise;
    expect(createResponse.status()).toBe(201);

    await expect(page.getByText(/E2E Tomato Kitchen|FC-ORD-003/i).first()).toBeVisible();

    const updateResponsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/api/v1/orders/') &&
        ['PATCH', 'PUT'].includes(response.request().method())
    );

    await updateVisibleOrderQuantity(page, '320');

    const updateResponse = await updateResponsePromise;
    expect(updateResponse.ok()).toBeTruthy();

    await expect(page.getByText(/320/).first()).toBeVisible();

    const cancelResponsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/api/v1/orders/') &&
        ['DELETE', 'PATCH', 'PUT'].includes(response.request().method())
    );

    await cancelVisibleOrder(page);

    const cancelResponse = await cancelResponsePromise;
    expect(cancelResponse.ok()).toBeTruthy();

    await expect(page.getByText(/cancelled|canceled|CANCELLED/i).first()).toBeVisible();
  });
});
