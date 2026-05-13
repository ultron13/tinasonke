import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppState } from '@/state/app-state';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAppState();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
