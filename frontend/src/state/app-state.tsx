import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import type { ReactNode } from 'react';
import { createApiClient, type ApiClient } from '@/lib/api-client';
import type { AuthResponse, User } from '@/types/api';

interface AuthState {
  token: string | null;
  user: User | null;
}

interface Notice {
  kind: 'success' | 'error' | 'info';
  message: string;
}

interface AppState {
  auth: AuthState;
  notice: Notice | null;
}

type AppAction =
  | { type: 'auth/loginSuccess'; payload: AuthResponse }
  | { type: 'auth/logout' }
  | { type: 'notice/set'; payload: Notice }
  | { type: 'notice/clear' };

interface AppStateContextValue {
  state: AppState;
  api: ApiClient;
  isAuthenticated: boolean;
  loginSuccess: (auth: AuthResponse) => void;
  logout: () => void;
  setNotice: (notice: Notice) => void;
  clearNotice: () => void;
}

const STORAGE_KEY = 'farmconnect.auth.v1';

function readInitialAuth(): AuthState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { token: null, user: null };
    }

    const parsed = JSON.parse(raw) as AuthState;
    if (!parsed.token || !parsed.user) {
      return { token: null, user: null };
    }

    return parsed;
  } catch {
    return { token: null, user: null };
  }
}

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'auth/loginSuccess':
      return {
        ...state,
        auth: {
          token: action.payload.accessToken,
          user: action.payload.user
        },
        notice: null
      };
    case 'auth/logout':
      return {
        ...state,
        auth: { token: null, user: null },
        notice: { kind: 'info', message: 'You have been signed out.' }
      };
    case 'notice/set':
      return { ...state, notice: action.payload };
    case 'notice/clear':
      return { ...state, notice: null };
    default:
      return state;
  }
}

const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    auth: readInitialAuth(),
    notice: null
  }));

  useEffect(() => {
    try {
      if (state.auth.token && state.auth.user) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.auth));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Storage may be disabled. Authentication remains in memory for the session.
    }
  }, [state.auth]);

  const api = useMemo(
    () =>
      createApiClient({
        getToken: () => state.auth.token
      }),
    [state.auth.token]
  );

  const value = useMemo<AppStateContextValue>(
    () => ({
      state,
      api,
      isAuthenticated: Boolean(state.auth.token && state.auth.user),
      loginSuccess: (auth) => dispatch({ type: 'auth/loginSuccess', payload: auth }),
      logout: () => dispatch({ type: 'auth/logout' }),
      setNotice: (notice) => dispatch({ type: 'notice/set', payload: notice }),
      clearNotice: () => dispatch({ type: 'notice/clear' })
    }),
    [api, state]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const context = useContext(AppStateContext);

  if (!context) {
    throw new Error('useAppState must be used within AppStateProvider');
  }

  return context;
}
