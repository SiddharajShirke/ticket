import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { Loading } from '../../components';
import { useSession } from '../providers/session';
import type { RouteEntry } from '../routes.registry';

/** Blocks the screen unless the session role equals the registry entry's role. */
export function RequireRole({ entry, children }: { entry: RouteEntry; children: ReactNode }) {
  const { status, role } = useSession();
  if (status === 'loading') return <Loading />;
  if (status !== 'authed' || role !== entry.role) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
