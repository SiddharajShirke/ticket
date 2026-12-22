import { createBrowserRouter, createMemoryRouter, Navigate, type RouteObject } from 'react-router-dom';
import { enabledRoutes, type Flags } from './registry';
import { ROUTES, type RouteEntry } from './routes.registry';
import { HomePage } from './home/HomePage';
import { RequireRole } from './guards/RequireRole';
import { Shell } from './layout/Shell';
import { LoginScreen } from './login/LoginScreen';
import PasskeyStep from './login/PasskeyStep';

/** The router builds itself from the registry. Routes whose feature flag is off are not registered. */
export function buildRoutes(entries: RouteEntry[], flags: Flags = {}): RouteObject[] {
  const on = enabledRoutes(entries, flags);
  return [
    { path: '/', element: <HomePage entries={on} /> },
    { path: '/login', element: <LoginScreen entries={on} /> },
    { path: '/passkey-step', element: <PasskeyStep /> },  // shown inside the sign-in page (an iframe)
    {
      element: <Shell />,
      children: on.map((e) => {
        const Screen = e.screen;
        return {
          path: e.path,
          element: (
            <RequireRole entry={e}>
              <Screen />
            </RequireRole>
          ),
        };
      }),
    },
    { path: '*', element: <Navigate to="/" replace /> },
  ];
}

export const createAppRouter = (flags: Flags = {}, entries: RouteEntry[] = ROUTES) => createBrowserRouter(buildRoutes(entries, flags));
export const createTestRouter = (entries: RouteEntry[], initial: string, flags: Flags = {}) =>
  createMemoryRouter(buildRoutes(entries, flags), { initialEntries: [initial] });
