import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { AppStateProvider } from '@/state/app-state';

export function renderWithProviders(
  ui: ReactElement,
  options: { initialEntries?: string[] } = {}
) {
  return render(
    <MemoryRouter initialEntries={options.initialEntries ?? ['/']}>
      <AppStateProvider>{ui}</AppStateProvider>
    </MemoryRouter>
  );
}
