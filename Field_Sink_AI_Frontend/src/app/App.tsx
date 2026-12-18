import { useEffect, useMemo } from 'react';
import { RouterProvider } from 'react-router-dom';
import { ErrorState, Loading, ToastProvider } from '../components';
import { spotlight } from '../lib/motion';
import { RuntimeConfigProvider, useRuntimeConfig } from './providers/runtimeConfig';
import { SessionProvider, useSession } from './providers/session';
import { createAppRouter } from './router';
import type { RouteEntry } from './routes.registry';

function AppRoutes({ entries }: { entries?: RouteEntry[] }) {
  const { status } = useSession();
  const cfg = useRuntimeConfig();
  // The router is built from the registry AND the feature flags, so wait until the flags are known.
  const ready = status === 'anon' || (status === 'authed' && cfg.status === 'ready');
  const router = useMemo(() => (ready ? createAppRouter(cfg.flags, entries) : null), [ready, cfg.flags, entries]);

  if (status === 'authed' && cfg.status === 'error') return <ErrorState title="Could not load settings" detail={cfg.error} onRetry={cfg.reload} />;
  if (!router) return <Loading />;
  return <RouterProvider router={router} />;
}

export function App({ entries }: { entries?: RouteEntry[] } = {}) {
  useEffect(() => spotlight(), []);
  return (
    <ToastProvider>
      <SessionProvider restore>
        <RuntimeConfigProvider>
          <AppRoutes entries={entries} />
        </RuntimeConfigProvider>
      </SessionProvider>
    </ToastProvider>
  );
}
