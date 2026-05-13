import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MatchingPage } from './MatchingPage';
import { renderWithProviders } from '../test/render';

describe('MatchingPage', () => {
  it('shows JSON parse errors', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MatchingPage />);

    await user.clear(screen.getByLabelText(/recommendation request json/i));
    await user.type(screen.getByLabelText(/recommendation request json/i), '{bad');
    await user.click(screen.getByRole('button', { name: /generate recommendations/i }));

    expect(screen.getByText('Payload must be valid JSON.')).toBeInTheDocument();
  });

  it('renders recommendations from API', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          recommendations: [
            {
              listingId: 'listing-1',
              score: 0.91,
              expectedDeliveredPricePerKg: 13.4,
              expectedGrossMarginPerKg: 2.1,
              shrinkageBufferKg: 12,
              spoilageProbability: 0.04,
              coldChainRiskScore: 0.11,
              featureVector: {
                priceScore: 1,
                proximityScore: 0.8,
                gradeScore: 1,
                freshnessScore: 0.9,
                logisticsScore: 0.8,
                reliabilityScore: 0.9,
                buyerScore: 0.9,
                availabilityScore: 1,
                spoilageScore: 0.95,
                impactScore: 0.7,
                marginScore: 0.6
              }
            }
          ]
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    );

    renderWithProviders(<MatchingPage />);

    await user.click(screen.getByRole('button', { name: /generate recommendations/i }));

    await waitFor(() => {
      expect(screen.getByText('listing-1')).toBeInTheDocument();
    });

    expect(screen.getByText(/R13\.40\/kg/i)).toBeInTheDocument();
  });

  it('renders API errors accessibly', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ message: 'Unauthorized' }), {
        status: 401,
        headers: { 'content-type': 'application/json' }
      })
    );

    renderWithProviders(<MatchingPage />);

    await user.click(screen.getByRole('button', { name: /generate recommendations/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Unauthorized');
    });
  });
});
