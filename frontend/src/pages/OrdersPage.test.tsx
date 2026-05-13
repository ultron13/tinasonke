import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OrdersPage } from './OrdersPage';
import { renderWithProviders } from '../test/render';

describe('OrdersPage', () => {
  it('renders confirmed order response', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          orderId: 'order-1',
          status: 'CONFIRMED',
          buyerCommissionRate: 0.06,
          sellerCommissionRate: 0,
          totalAmount: 12420,
          lines: [
            {
              productId: 'tomato',
              productName: 'Tomatoes',
              quantityKg: 900,
              unitPrice: 13.8,
              lineTotal: 12420
            }
          ]
        }),
        { status: 201, headers: { 'content-type': 'application/json' } }
      )
    );

    renderWithProviders(<OrdersPage />);

    await user.click(screen.getByRole('button', { name: /confirm order/i }));

    await waitFor(() => {
      expect(screen.getByText('order-1')).toBeInTheDocument();
    });

    expect(screen.getByText('CONFIRMED')).toBeInTheDocument();
    expect(screen.getByText('R12420.00')).toBeInTheDocument();
  });
});
