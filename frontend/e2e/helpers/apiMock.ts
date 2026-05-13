import type { Page, Route } from '@playwright/test';

export type MockOrder = {
  id: string;
  orderNumber: string;
  buyerName: string;
  restaurantName: string;
  productName: string;
  product: string;
  grade: string;
  quantityKg: number;
  status: string;
  deliveryWindowStart: string;
  deliveryWindowEnd: string;
  maximumDeliveredPricePerKg: number;
};

export type MockApiOptions = {
  forceOrdersFailure?: boolean;
  forceCreateOrderFailure?: boolean;
};

const jsonHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization,content-type,x-correlation-id,idempotency-key',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'content-type': 'application/json'
};

const initialOrders = (): MockOrder[] => [
  {
    id: 'order-001',
    orderNumber: 'FC-ORD-001',
    buyerName: 'Green Harvest Bistro',
    restaurantName: 'Green Harvest Bistro',
    productName: 'Tomatoes',
    product: 'Tomatoes',
    grade: 'A',
    quantityKg: 250,
    status: 'CONFIRMED',
    deliveryWindowStart: '2026-05-13T08:00:00.000Z',
    deliveryWindowEnd: '2026-05-13T12:00:00.000Z',
    maximumDeliveredPricePerKg: 12.5
  },
  {
    id: 'order-002',
    orderNumber: 'FC-ORD-002',
    buyerName: 'Gauteng Fresh Kitchen',
    restaurantName: 'Gauteng Fresh Kitchen',
    productName: 'Tomatoes',
    product: 'Tomatoes',
    grade: 'B',
    quantityKg: 180,
    status: 'ALLOCATED',
    deliveryWindowStart: '2026-05-14T08:00:00.000Z',
    deliveryWindowEnd: '2026-05-14T12:00:00.000Z',
    maximumDeliveredPricePerKg: 11.75
  }
];

export async function setupMockApi(page: Page, options: MockApiOptions = {}) {
  let orders = initialOrders();

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const method = request.method().toUpperCase();
    const url = new URL(request.url());
    const pathname = url.pathname.replace(/\/+$/, '');

    if (method === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: jsonHeaders, body: '' });
    }

    if (pathname.endsWith('/auth/login') && method === 'POST') {
      const body = await parseRequestBody(route);
      const email = String(body.email ?? body.username ?? '');
      const password = String(body.password ?? '');

      if (email === 'ops@example.com' && password === 'correct-password') {
        return route.fulfill({
          status: 200,
          headers: jsonHeaders,
          body: JSON.stringify({
            accessToken: 'e2e-access-token',
            token: 'e2e-access-token',
            tokenType: 'Bearer',
            user: {
              id: 'user-ops-001',
              name: 'Ops User',
              email: 'ops@example.com',
              roles: ['OPS']
            }
          })
        });
      }

      return route.fulfill({
        status: 401,
        headers: jsonHeaders,
        body: JSON.stringify({
          message: 'Invalid email or password',
          correlationId: 'e2e-invalid-login'
        })
      });
    }

    if (pathname.endsWith('/auth/me') && method === 'GET') {
      const authorization = request.headers().authorization ?? '';
      if (!authorization.includes('e2e-access-token')) {
        return route.fulfill({
          status: 401,
          headers: jsonHeaders,
          body: JSON.stringify({
            message: 'Unauthenticated',
            correlationId: 'e2e-auth-me-unauthenticated'
          })
        });
      }

      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          id: 'user-ops-001',
          name: 'Ops User',
          email: 'ops@example.com',
          roles: ['OPS']
        })
      });
    }

    if (pathname.endsWith('/catalog/products') && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          data: [
            {
              id: 'product-tomatoes',
              name: 'Tomatoes',
              unit: 'kg',
              vatClass: 'ZERO_RATED',
              maxTransitHours: 36
            }
          ],
          items: [
            {
              id: 'product-tomatoes',
              name: 'Tomatoes',
              unit: 'kg',
              vatClass: 'ZERO_RATED',
              maxTransitHours: 36
            }
          ]
        })
      });
    }

    if (pathname.endsWith('/orders') && method === 'GET') {
      if (options.forceOrdersFailure) {
        return route.fulfill({
          status: 503,
          headers: jsonHeaders,
          body: JSON.stringify({
            message: 'Orders service temporarily unavailable',
            correlationId: 'e2e-orders-unavailable'
          })
        });
      }

      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          data: orders,
          items: orders,
          orders,
          total: orders.length
        })
      });
    }

    if (pathname.endsWith('/orders') && method === 'POST') {
      if (options.forceCreateOrderFailure) {
        return route.fulfill({
          status: 422,
          headers: jsonHeaders,
          body: JSON.stringify({
            message: 'Quantity must be available before an order can be confirmed',
            correlationId: 'e2e-create-order-validation'
          })
        });
      }

      const body = await parseRequestBody(route);
      const quantityKg = Number(body.quantityKg ?? body.quantity ?? 0);
      const restaurantName = String(body.restaurantName ?? body.buyerName ?? body.buyer ?? '').trim();
      const productName = String(body.productName ?? body.product ?? 'Tomatoes').trim();
      const grade = String(body.grade ?? 'A').trim();

      if (!restaurantName || !Number.isFinite(quantityKg) || quantityKg <= 0) {
        return route.fulfill({
          status: 400,
          headers: jsonHeaders,
          body: JSON.stringify({
            message: 'Restaurant and quantity are required',
            correlationId: 'e2e-create-order-bad-request'
          })
        });
      }

      const newOrder: MockOrder = {
        id: `order-${String(orders.length + 1).padStart(3, '0')}`,
        orderNumber: `FC-ORD-${String(orders.length + 1).padStart(3, '0')}`,
        buyerName: restaurantName,
        restaurantName,
        productName,
        product: productName,
        grade,
        quantityKg,
        status: 'CONFIRMED',
        deliveryWindowStart: String(body.deliveryWindowStart ?? '2026-05-15T08:00:00.000Z'),
        deliveryWindowEnd: String(body.deliveryWindowEnd ?? '2026-05-15T12:00:00.000Z'),
        maximumDeliveredPricePerKg: Number(body.maximumDeliveredPricePerKg ?? body.maxPricePerKg ?? 12.25)
      };

      orders = [newOrder, ...orders];

      return route.fulfill({
        status: 201,
        headers: jsonHeaders,
        body: JSON.stringify({
          data: newOrder,
          order: newOrder,
          ...newOrder
        })
      });
    }

    const orderIdMatch = pathname.match(/\/orders\/([^/]+)$/);
    if (orderIdMatch && method === 'GET') {
      const order = orders.find((candidate) => candidate.id === orderIdMatch[1] || candidate.orderNumber === orderIdMatch[1]);

      if (!order) {
        return route.fulfill({
          status: 404,
          headers: jsonHeaders,
          body: JSON.stringify({
            message: 'Order not found',
            correlationId: 'e2e-order-not-found'
          })
        });
      }

      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          data: order,
          order,
          ...order
        })
      });
    }

    if (orderIdMatch && (method === 'PATCH' || method === 'PUT')) {
      const orderIndex = orders.findIndex(
        (candidate) => candidate.id === orderIdMatch[1] || candidate.orderNumber === orderIdMatch[1]
      );

      if (orderIndex === -1) {
        return route.fulfill({
          status: 404,
          headers: jsonHeaders,
          body: JSON.stringify({
            message: 'Order not found',
            correlationId: 'e2e-order-update-not-found'
          })
        });
      }

      const body = await parseRequestBody(route);
      const updatedOrder: MockOrder = {
        ...orders[orderIndex],
        restaurantName: String(body.restaurantName ?? body.buyerName ?? orders[orderIndex].restaurantName),
        buyerName: String(body.restaurantName ?? body.buyerName ?? orders[orderIndex].buyerName),
        productName: String(body.productName ?? body.product ?? orders[orderIndex].productName),
        product: String(body.productName ?? body.product ?? orders[orderIndex].product),
        grade: String(body.grade ?? orders[orderIndex].grade),
        quantityKg: Number(body.quantityKg ?? body.quantity ?? orders[orderIndex].quantityKg),
        status: String(body.status ?? orders[orderIndex].status),
        maximumDeliveredPricePerKg: Number(
          body.maximumDeliveredPricePerKg ?? body.maxPricePerKg ?? orders[orderIndex].maximumDeliveredPricePerKg
        )
      };

      orders = orders.map((order, index) => (index === orderIndex ? updatedOrder : order));

      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          data: updatedOrder,
          order: updatedOrder,
          ...updatedOrder
        })
      });
    }

    if (orderIdMatch && method === 'DELETE') {
      const orderIndex = orders.findIndex(
        (candidate) => candidate.id === orderIdMatch[1] || candidate.orderNumber === orderIdMatch[1]
      );

      if (orderIndex === -1) {
        return route.fulfill({
          status: 404,
          headers: jsonHeaders,
          body: JSON.stringify({
            message: 'Order not found',
            correlationId: 'e2e-order-delete-not-found'
          })
        });
      }

      const cancelledOrder: MockOrder = {
        ...orders[orderIndex],
        status: 'CANCELLED'
      };

      orders = orders.map((order, index) => (index === orderIndex ? cancelledOrder : order));

      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          data: cancelledOrder,
          order: cancelledOrder,
          ...cancelledOrder
        })
      });
    }

    if (pathname.endsWith('/matching/recommendations') && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          data: [
            {
              id: 'match-001',
              listingId: 'listing-limpopo-001',
              demandId: 'demand-gauteng-001',
              score: 0.91,
              expectedDeliveredPricePerKg: 11.9,
              expectedGrossMarginPerKg: 1.1,
              spoilageProbability: 0.03,
              coldChainRiskScore: 0.14,
              featureVector: {
                priceScore: 0.93,
                proximityScore: 0.82,
                gradeScore: 1,
                freshnessScore: 0.96,
                logisticsScore: 0.88,
                reliabilityScore: 0.9
              }
            }
          ],
          items: [
            {
              id: 'match-001',
              listingId: 'listing-limpopo-001',
              demandId: 'demand-gauteng-001',
              score: 0.91
            }
          ]
        })
      });
    }

    if (pathname.endsWith('/logistics/routes') && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          data: [
            {
              id: 'route-batch-001',
              corridor: 'Limpopo to Gauteng',
              plannedDate: '2026-05-13',
              coldChainRequired: true,
              viableLoadKg: 54400,
              projectedCostPerKg: 1.35,
              slaRiskScore: 0.18,
              shipments: ['shipment-001']
            }
          ],
          items: [
            {
              id: 'route-batch-001',
              corridor: 'Limpopo to Gauteng',
              projectedCostPerKg: 1.35
            }
          ]
        })
      });
    }

    if (pathname.endsWith('/whatsapp/conversations') && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          data: [
            {
              id: 'conversation-001',
              phoneNumber: '+27820000001',
              roleContext: 'FARMER',
              currentState: 'INTENT_MENU',
              handoff: false,
              lastInboundMessageId: 'wamid.e2e-001'
            }
          ],
          items: [
            {
              id: 'conversation-001',
              phoneNumber: '+27820000001',
              roleContext: 'FARMER',
              currentState: 'INTENT_MENU'
            }
          ]
        })
      });
    }

    return route.fulfill({
      status: 404,
      headers: jsonHeaders,
      body: JSON.stringify({
        message: `No E2E mock registered for ${method} ${pathname}`,
        correlationId: 'e2e-mock-not-found'
      })
    });
  });
}

async function parseRequestBody(route: Route): Promise<Record<string, unknown>> {
  const request = route.request();
  const rawBody = request.postData();

  if (!rawBody) {
    return {};
  }

  const contentType = request.headers()['content-type'] ?? '';

  if (contentType.includes('application/json')) {
    try {
      const parsed = JSON.parse(rawBody);
      return isRecord(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  if (contentType.includes('application/x-www-form-urlencoded') || rawBody.includes('=')) {
    return Object.fromEntries(new URLSearchParams(rawBody).entries());
  }

  try {
    const parsed = JSON.parse(rawBody);
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
