import { test } from '@playwright/test';
import { expectVisiblePageSignal, loginAsOps, navigateTo, setupMockApi } from './helpers/apiMock';

test.describe('authenticated navigation', () => {
  test.beforeEach(async ({ page }) => {
    await setupMockApi(page);
    await loginAsOps(page);
  });

  test('navigates between core control-tower surfaces', async ({ page }) => {
    await navigateTo(page, '/', [/dashboard/i, /control tower/i, /home/i]);
    await expectVisiblePageSignal(page, [/dashboard/i, /control tower/i, /farmconnect/i]);

    await navigateTo(page, '/orders', [/orders/i]);
    await expectVisiblePageSignal(page, [/orders/i, /order management/i]);
    await expectVisiblePageSignal(page, [/green harvest bistro/i, /fc-ord-001/i]);

    await navigateTo(page, '/matching', [/matching/i, /match recommendations/i]);
    await expectVisiblePageSignal(page, [/matching/i, /recommendations/i]);
    await expectVisiblePageSignal(page, [/0\.91/i, /91%/i, /listing-limpopo-001/i]);

    await navigateTo(page, '/logistics', [/logistics/i, /routes/i, /shipments/i]);
    await expectVisiblePageSignal(page, [/logistics/i, /routes/i, /shipments/i]);
    await expectVisiblePageSignal(page, [/limpopo to gauteng/i, /route-001/i]);

    await navigateTo(page, '/whatsapp', [/whatsapp/i, /messages/i, /conversations/i]);
    await expectVisiblePageSignal(page, [/whatsapp/i, /conversations/i, /messages/i]);
  });
});
