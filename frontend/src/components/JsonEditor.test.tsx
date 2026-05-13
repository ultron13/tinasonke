import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { JsonEditor } from './JsonEditor';
import { renderWithProviders } from '../test/render';

describe('JsonEditor', () => {
  it('renders accessible label and propagates changes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    renderWithProviders(
      <JsonEditor id="payload" label="Payload JSON" value="{}" onChange={onChange} />
    );

    const textarea = screen.getByLabelText('Payload JSON');
    await user.clear(textarea);
    await user.type(textarea, '{"ok":true}');

    expect(onChange).toHaveBeenCalled();
  });

  it('links validation error to textarea', () => {
    renderWithProviders(
      <JsonEditor id="payload" label="Payload JSON" value="bad" error="Invalid JSON" onChange={() => undefined} />
    );

    expect(screen.getByLabelText('Payload JSON')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Invalid JSON')).toHaveAttribute('id', 'payload-error');
  });
});
