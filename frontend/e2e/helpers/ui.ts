import { expect, type Locator, type Page } from '@playwright/test';

export async function loginAsOps(page: Page) {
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
  ], 'correct-password');

  await clickFirstVisible(page, [
    page.getByRole('button', { name: /log in/i }),
    page.getByRole('button', { name: /login/i }),
    page.getByRole('button', { name: /sign in/i }),
    page.locator('button[type="submit"]')
  ]);

  await page.waitForLoadState('networkidle');

  await expect(
    page.getByText(/ops user|dashboard|orders|matching|logistics/i).first()
  ).toBeVisible();
}

export async function goToSection(page: Page, sectionName: RegExp, fallbackPath: string) {
  const navigationTarget = await firstVisible([
    page.getByRole('link', { name: sectionName }),
    page.getByRole('button', { name: sectionName }),
    page.getByText(sectionName).first()
  ], 2_000);

  if (navigationTarget) {
    await navigationTarget.click();
  } else {
    await page.goto(fallbackPath);
  }

  await page.waitForLoadState('networkidle');
}

export async function createOrderThroughUi(page: Page) {
  await clickFirstVisible(page, [
    page.getByRole('button', { name: /new order/i }),
    page.getByRole('button', { name: /create order/i }),
    page.getByRole('button', { name: /add order/i }),
    page.getByRole('link', { name: /new order/i }),
    page.getByRole('link', { name: /create order/i })
  ]);

  await fillRequired(page, [
    page.getByLabel(/restaurant/i),
    page.getByLabel(/buyer/i),
    page.getByPlaceholder(/restaurant/i),
    page.getByPlaceholder(/buyer/i),
    page.locator('input[name="restaurantName"]'),
    page.locator('input[name="buyerName"]')
  ], 'E2E Tomato Kitchen');

  await fillOptional(page, [
    page.getByLabel(/product/i),
    page.getByPlaceholder(/product/i),
    page.locator('input[name="productName"]'),
    page.locator('input[name="product"]')
  ], 'Tomatoes');

  await fillRequired(page, [
    page.getByLabel(/quantity/i),
    page.getByLabel(/kg/i),
    page.getByPlaceholder(/quantity/i),
    page.locator('input[name="quantityKg"]'),
    page.locator('input[name="quantity"]'),
    page.locator('input[type="number"]').first()
  ], '300');

  await fillOptional(page, [
    page.getByLabel(/grade/i),
    page.getByPlaceholder(/grade/i),
    page.locator('input[name="grade"]'),
    page.locator('select[name="grade"]')
  ], 'A');

  await fillOptional(page, [
    page.getByLabel(/maximum delivered price/i),
    page.getByLabel(/max.*price/i),
    page.getByPlaceholder(/price/i),
    page.locator('input[name="maximumDeliveredPricePerKg"]'),
    page.locator('input[name="maxPricePerKg"]')
  ], '12.25');

  await fillOptional(page, [
    page.getByLabel(/delivery.*start/i),
    page.locator('input[name="deliveryWindowStart"]')
  ], '2026-05-15T08:00');

  await fillOptional(page, [
    page.getByLabel(/delivery.*end/i),
    page.locator('input[name="deliveryWindowEnd"]')
  ], '2026-05-15T12:00');

  await clickFirstVisible(page, [
    page.getByRole('button', { name: /^create$/i }),
    page.getByRole('button', { name: /create order/i }),
    page.getByRole('button', { name: /^save$/i }),
    page.getByRole('button', { name: /^submit$/i }),
    page.locator('button[type="submit"]')
  ]);

  await page.waitForLoadState('networkidle');
}

export async function updateVisibleOrderQuantity(page: Page, quantity: string) {
  await clickFirstVisible(page, [
    page.getByRole('button', { name: /edit/i }).first(),
    page.getByRole('link', { name: /edit/i }).first(),
    page.getByText(/FC-ORD-003|E2E Tomato Kitchen/i).first()
  ]);

  const editButton = await firstVisible([
    page.getByRole('button', { name: /edit/i }).first(),
    page.getByRole('link', { name: /edit/i }).first()
  ], 1_000);

  if (editButton) {
    await editButton.click();
  }

  await fillRequired(page, [
    page.getByLabel(/quantity/i),
    page.getByLabel(/kg/i),
    page.getByPlaceholder(/quantity/i),
    page.locator('input[name="quantityKg"]'),
    page.locator('input[name="quantity"]'),
    page.locator('input[type="number"]').first()
  ], quantity);

  await clickFirstVisible(page, [
    page.getByRole('button', { name: /^save$/i }),
    page.getByRole('button', { name: /update/i }),
    page.getByRole('button', { name: /^submit$/i }),
    page.locator('button[type="submit"]')
  ]);

  await page.waitForLoadState('networkidle');
}

export async function cancelVisibleOrder(page: Page) {
  await clickFirstVisible(page, [
    page.getByRole('button', { name: /cancel order/i }).first(),
    page.getByRole('button', { name: /^cancel$/i }).first(),
    page.getByRole('button', { name: /delete/i }).first(),
    page.getByRole('button', { name: /remove/i }).first()
  ]);

  const confirmButton = await firstVisible([
    page.getByRole('button', { name: /confirm/i }),
    page.getByRole('button', { name: /yes/i }),
    page.getByRole('button', { name: /delete/i }),
    page.getByRole('button', { name: /cancel order/i })
  ], 2_000);

  if (confirmButton) {
    await confirmButton.click();
  }

  await page.waitForLoadState('networkidle');
}

export async function fillRequired(page: Page, locators: Locator[], value: string) {
  const locator = await firstVisible(locators, 3_000);

  if (!locator) {
    throw new Error(`Required form field was not visible while trying to fill value "${value}".`);
  }

  await fillLocator(locator, value);
  await page.waitForTimeout(50);
}

export async function fillOptional(page: Page, locators: Locator[], value: string) {
  const locator = await firstVisible(locators, 750);

  if (locator) {
    await fillLocator(locator, value);
  }
}

export async function clickFirstVisible(page: Page, locators: Locator[]) {
  const locator = await firstVisible(locators, 3_000);

  if (!locator) {
    throw new Error('Expected clickable UI control was not visible.');
  }

  await locator.click();
  await page.waitForTimeout(50);
}

async function firstVisible(locators: Locator[], timeout: number): Promise<Locator | null> {
  for (const locator of locators) {
    try {
      const first = locator.first();
      await first.waitFor({ state: 'visible', timeout });
      return first;
    } catch {
      continue;
    }
  }

  return null;
}

async function fillLocator(locator: Locator, value: string) {
  const tagName = await locator.evaluate((element) => element.tagName.toLowerCase()).catch(() => '');

  if (tagName === 'select') {
    await locator.selectOption({ label: value }).catch(async () => {
      await locator.selectOption(value);
    });
    return;
  }

  await locator.fill(value);
}
