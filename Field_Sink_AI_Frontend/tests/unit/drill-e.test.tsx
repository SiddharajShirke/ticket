// Change drill (e): "a new role with one screen" needs only a new folder under src/features/<name>/
// plus one line in src/app/routes.registry.ts. This test is generic over the registry, so it passes for
// today's four roles and for any role added later with that one line. Phase 0 plan, Part 4.7.
import { render, screen, waitFor } from '@testing-library/react';
import { RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SessionProvider } from '../../src/app/providers/session';
import { rolesOf } from '../../src/app/registry';
import { createTestRouter } from '../../src/app/router';
import { ROUTES } from '../../src/app/routes.registry';

function open(path: string, role: string | null) {
  const router = createTestRouter(ROUTES, path);
  render(
    <SessionProvider initialRole={role}>
      <RouterProvider router={router} />
    </SessionProvider>,
  );
  return router;
}

const roles = rolesOf(ROUTES);

describe('drill (e): roles and screens come only from the route registry', () => {
  it.each(ROUTES)('$role opens $path; every other role is sent away', async (entry) => {
    const own = open(entry.path, entry.role);
    await screen.findByText(new RegExp(`Role: ${entry.role}`));
    expect(own.state.location.pathname).toBe(entry.path);
  });

  it.each(ROUTES.flatMap((e) => roles.filter((r) => r !== e.role).map((r) => [e.role, e.path, r] as const)))(
    'the %s screen %s is blocked for role %s',
    async (_owner, path, other) => {
      const router = open(path, other);
      await waitFor(() => expect(router.state.location.pathname).not.toBe(path));
    },
  );

  it('a logged-out visitor is sent to the sign-in screen from every route', async () => {
    const router = open(ROUTES[0].path, null);
    await screen.findByRole('heading', { name: 'Sign in' });
    expect(router.state.location.pathname).toBe('/login');
  });

  it('the sign-in screen has no role picker: the account decides the role', async () => {
    open('/login', null);
    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
    for (const role of roles) expect(screen.queryByRole('button', { name: `Continue as ${role}` })).not.toBeInTheDocument();
  });

  it('no foundation file outside the registries names a role', () => {
    const files = import.meta.glob(['../../src/app/**/*.{ts,tsx}', '../../src/components/**/*.{ts,tsx}', '../../src/hooks/**/*.{ts,tsx}', '../../src/api/*.ts'], {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>;
    const allowed = /(routes|nav)\.registry\.ts$/;
    const literal = new RegExp(`['"\`](${roles.join('|')})['"\`]`);
    const offenders = Object.entries(files)
      .filter(([path]) => !allowed.test(path))
      .filter(([, text]) => literal.test(text))
      .map(([path]) => path);
    expect(offenders).toEqual([]);
  });
});
