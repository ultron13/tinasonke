import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LogisticsPage } from './LogisticsPage';
import { renderWithProviders } from '../test/render';

describe('LogisticsPage', () => {
  it('renders shipment plan results', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          shipmentId: 'shipment-1',
          routeBatchId: 'route-1',
          carrierId: 'carrier-1',
          projectedCostPerKg: 2.35,
          slaRiskScore: 0.2,
          shrinkageBufferKg: 15,
          coldChainRequired: true,
          trace: ['Grouped by corridor', 'Assigned cold-chain carrier']
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    );

    renderWithProviders(<LogisticsPage />);

    await user.click(screen.getByRole('button', { name: /plan shipment/i }));

    await waitFor(() => {
      expect(screen.getByText('shipment-1')).toBeInTheDocument();
    });

    expect(screen.getByText('Assigned cold-chain carrier')).toBeInTheDocument();
    expect(screen.getByText('R2.35')).toBeInTheDocument();
  });
});
