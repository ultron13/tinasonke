import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WhatsAppPage } from './WhatsAppPage';
import { renderWithProviders } from '../test/render';

describe('WhatsAppPage', () => {
  it('validates required message fields', async () => {
    const user = userEvent.setup();

    renderWithProviders(<WhatsAppPage />);

    await user.clear(screen.getByLabelText(/message body/i));
    await user.click(screen.getByRole('button', { name: /process inbound message/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Message id, sender phone number, and message body are required.'
    );
  });

  it('renders bot session response', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          session: {
            phoneNumber: '+27123456789',
            currentState: 'SELECT_ROLE',
            handoff: false
          },
          outboundText: 'Please choose FARMER or BUYER'
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    );

    renderWithProviders(<WhatsAppPage />);

    await user.click(screen.getByRole('button', { name: /process inbound message/i }));

    await waitFor(() => {
      expect(screen.getByText('SELECT_ROLE')).toBeInTheDocument();
    });

    expect(screen.getByText('Please choose FARMER or BUYER')).toBeInTheDocument();
  });
});
