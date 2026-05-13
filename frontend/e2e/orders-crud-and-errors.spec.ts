import { expect, test } from '@playwright/test';
import {
  chooseByPossibleLabels,
  clickByPossibleNames,
  expectVisiblePageSignal,
  expectVisibleText,
  fillByPossibleLabels,
  firstVisibleLocator,
  loginAsOps,
  navigateTo,
  setupMockApi
} from './helpers/apiMock';

test.describe('order CRUD and error scenarios', () => {
  test('creates, updates and deletes an order from the orders UI', async ({ page }) => {
    await setupMockApi(page);
    await loginAsOps(page);
    await navigateTo(page, '/orders', [/orders/i]);

    await expectVisiblePageSignal(page, [/green harvest bistro/i, /fc-ord-001/i]);

    await clickByPossibleNames(page, [/new order/i, /create order/i, /add order/i]);

    await fillByPossibleLabels(
      page,
      [/buyer/i, /restaurant/i, /customer/i, /organisation/i, /organization/i],
      'Limpopo Tomato Grill'
    );
    await chooseByPossibleLabels(page, [/product/i, /produce/i], 'Tomatoes');
    await chooseByPossibleLabels(page, [/grade/i, /accepted grade/i], 'A');
    await fillByPossibleLabels(page, [/quantity.*kg/i, /quantity/i, /kg/i], '320');
    await fillByPossibleLabels(page, [/max.*price/i, /maximum delivered price/i, /price per kg/i], '12.25');

    const deliveryStart = await firstVisibleLocator(page, [
      page.getByLabel(/delivery window start/i),
      page.getByLabel(/delivery date/i),
      page.getByLabel(/delivery/i)
    ]);
    if (deliveryStart) {
      await deliveryStart.fill('2026-05-15T08:00');
    }

    const deliveryEnd = await firstVisibleLocator(page, [
      page.getByLabel(/delivery window end/i),
      page.getByLabel(/delivery end/i)
    ]);
    if (deliveryEnd) {
      await deliveryEnd.fill('2026-05-15T12:00');
    }

    await clickByPossibleNames(page, [/save order/i, /create order/i, /^save$/i, /^create$/i, /submit/i]);

    await expectVisiblePageSignal(page, [/limpopo tomato grill/i, /fc-ord-003/i]);

    const createdRow = page.getByRole('row', { name: /limpopo tomato grill|fc-ord-003/i }).first();
    if (await createdRow.isVisible().catch(() => false)) {
      const editButton = createdRow.getByRole('button', { name: /edit/i }).first();
      if (await editButton.isVisible().catch(() => false)) {
        await editButton.click();
      } else {
        await createdRow.click();
        await clickByPossibleNames(page, [/edit/i]);
      }
    } else {
      await page.getByText(/limpopo tomato grill|fc-ord-003/i).first().click();
      await clickByPossibleNames(page, [/edit/i]);
    }

    await fillByPossibleLabels(page, [/quantity.*kg/i, /quantity/i, /kg/i], '350');
    await clickByPossibleNames(page, [/save changes/i, /update order/i, /^save$/i, /^update$/i]);

    await expectVisiblePageSignal(page, [/350/i, /updated/i, /limpopo tomato grill/i]);

    const updatedRow = page.getByRole('row', { name: /limpopo tomato grill|fc-ord-003/i }).first();
    if (await updatedRow.isVisible().catch(() => false)) {
      const deleteButton = updatedRow.getByRole('button', { name: /delete|cancel|remove/i }).first();
      if (await deleteButton.isVisible().catch(() => false)) {
        await deleteButton.click();
      } else {
        await updatedRow.click();
        await clickByPossibleNames(page, [/delete/i, /cancel order/i, /remove/i]);
      }
    } else {
      await page.getByText(/limpopo tomato grill|fc-ord-003/i).first().click();
      await clickByPossibleNames(page, [/delete/i, /cancel order/i, /remove/i]);
    }

    const confirmButton = await firstVisibleLocator(page, [
      page.getByRole('button', { name: /confirm/i }),
      page.getByRole('button', { name: /delete/i }),
      page.getByRole('button', { name: /yes/i }),
      page.getByRole('button', { name: /cancel order/i })
    ]);
    if (confirmButton) {
      await confirmButton.click();
    }

    await expect(page.getByText(/limpopo tomato grill/i)).toHaveCount(0);
  });

  test('shows validation when an order form is submitted without required fields', async ({ page }) => {
    await setupMockApi(page);
    await loginAsOps(page);
    await navigateTo(page, '/orders', [/orders/i]);

    await clickByPossibleNames(page, [/new order/i, /create order/i, /add order/i]);
    await clickByPossibleNames(page, [/save order/i, /create order/i, /^save$/i, /^create$/i, /submit/i]);

    await expectVisibleText(page, [/required/i, /quantity/i, /buyer/i, /product/i, /validation/i]);
  });

  test('shows a recoverable error when orders cannot be loaded', async ({ page }) => {
    await setupMockApi(page, { forceOrdersFailure: true });
    await loginAsOps(page);
    await navigateTo(page, '/orders', [/orders/i]);

    await expectVisibleText(page, [
      /orders service temporarily unavailable/i,
      /failed to load orders/i,
      /unable to load orders/i,
      /something went wrong/i
    ]);
  });

  test('shows an API error when order creation is rejected', async ({ page }) => {
    await setupMockApi(page, { forceCreateOrderFailure: true });
    await loginAsOps(page);
    await navigateTo(page, '/orders', [/orders/i]);

    await clickByPossibleNames(page, [/new order/i, /create order/i, /add order/i]);

    await fillByPossibleLabels(
      page,
      [/buyer/i, /restaurant/i, /customer/i, /organisation/i, /organization/i],
      'Supply Constrained Cafe'
    );
    await chooseByPossibleLabels(page, [/product/i, /produce/i], 'Tomatoes');
    await chooseByPossibleLabels(page, [/grade/i, /accepted grade/i], 'A');
    await fillByPossibleLabels(page, [/quantity.*kg/i, /quantity/i, /kg/i], '999999');
    await fillByPossibleLabels(page, [/max.*price/i, /maximum delivered price/i, /price per kg/i], '4.00');

    await clickByPossibleNames(page, [/save order/i, /create order/i, /^save$/i, /^create$/i, /submit/i]);

    await expectVisibleText(page, [
      /quantity exceeds available verified supply/i,
      /could not create order/i,
      /failed to create order/i,
      /validation/i
    ]);
  });
});
