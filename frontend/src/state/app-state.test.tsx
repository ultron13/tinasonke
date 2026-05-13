import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useAppDispatch, useAppState } from './app-state';
import { renderWithProviders } from '../test/render';

function Harness() {
  const state = useAppState();
  const dispatch = useAppDispatch();

  return (
    <div>
      <p>{state.auth?.role ?? 'anonymous'}</p>
      <button
        type="button"
        onClick={() => dispatch({ type: 'LOGIN', payload: { token: 'token-1', role: 'OPS' } })}
      >
        login
      </button>
      <button type="button" onClick={() => dispatch({ type: 'LOGOUT' })}>
        logout
      </button>
    </div>
  );
}

describe('app-state', () => {
  it('stores login and clears logout', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Harness />);

    expect(screen.getByText('anonymous')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /login/i }));

    expect(screen.getByText('OPS')).toBeInTheDocument();
    expect(localStorage.getItem('farmconnect.auth.token')).toBe('token-1');

    await user.click(screen.getByRole('button', { name: /logout/i }));

    expect(screen.getByText('anonymous')).toBeInTheDocument();
    expect(localStorage.getItem('farmconnect.auth.token')).toBeNull();
  });
});
