import { useCallback } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useAppState } from '@/state/app-state';

export function OrdersPage() {
  const { api, setNotice } = useAppState();
  const loadOrders = useCallback(() => api.listOrders(), [api]);
  const { data: orders, error, loading, run } = useAsyncResource(loadOrders);

  async function confirmOrder(orderId: string) {
    try {
      await api.confirmOrder(orderId);
      setNotice({ kind: 'success', message: `Order ${orderId} confirmed.` });
      await run();
    } catch (requestError) {
      setNotice({
        kind: 'error',
        message: requestError instanceof Error ? requestError.message : 'Unable to confirm order.'
      });
    }
  }

  if (loading && !orders) {
    return <LoadingState label="Loading orders" />;
  }

  if (error && !orders) {
    return <ErrorState message={error} onRetry={() => void run()} />;
  }

  return (
    <section aria-labelledby="orders-title">
      <div className="page-header">
        <div>
          <p className="eyebrow">Transaction engine</p>
          <h2 id="orders-title">Orders</h2>
        </div>
        <button type="button" className="button button-secondary" onClick={() => void run()}>
          Refresh
        </button>
      </div>

      {orders?.length === 0 ? (
        <EmptyState
          title="No orders yet"
          message="Confirmed buyer demand will appear here once orders are created."
        />
      ) : null}

      {orders && orders.length > 0 ? (
        <div className="table-wrapper">
          <table>
            <caption>Buyer orders and fulfilment state</caption>
            <thead>
              <tr>
                <th scope="col">Buyer</th>
                <th scope="col">Product</th>
                <th scope="col">Quantity</th>
                <th scope="col">Price</th>
                <th scope="col">Delivery window</th>
                <th scope="col">Status</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.buyerName}</td>
                  <td>{order.productName}</td>
                  <td>{order.quantityKg.toLocaleString()} kg</td>
                  <td>R {order.deliveredPricePerKg.toFixed(2)} / kg</td>
                  <td>
                    {new Date(order.deliveryWindowStart).toLocaleString()} →{' '}
                    {new Date(order.deliveryWindowEnd).toLocaleString()}
                  </td>
                  <td>
                    <span className="badge">{order.status}</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="button button-secondary"
                      disabled={order.status !== 'QUOTED'}
                      onClick={() => void confirmOrder(order.id)}
                    >
                      Confirm
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
