import { render, screen } from '@testing-library/react';
import { RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SessionProvider } from '../../src/app/providers/session';
import { createTestRouter } from '../../src/app/router';
import { ROUTES, type RouteEntry } from '../../src/app/routes.registry';
import { enabledRoutes, rolesOf } from '../../src/app/registry';

function open(entries: RouteEntry[], path: string, role: string | null, flags = {}) {
  render(
    <SessionProvider initialRole={role}>
      <RouterProvider router={createTestRouter(entries, path, flags)} />
    </SessionProvider>,
  );
}

describe('route registry', () => {
  it('has the three roles of this project (no admin)', () => {
    expect(rolesOf(ROUTES)).toEqual(expect.arrayContaining(['customer', 'engineer', 'lead']));
  });

  it.each(ROUTES)('opens the $role shell for its own role', async (e) => {
    open(ROUTES, e.path, e.role);
    expect(await screen.findByText(`Role: ${e.role}`)).toBeInTheDocument();
  });

  it('blocks the wrong role: a customer opening /lead is sent to their own home', async () => {
    open(ROUTES, '/lead', 'customer');
    expect(await screen.findByText('Role: customer')).toBeInTheDocument();
    expect(screen.queryByText('Lead: empty screen')).not.toBeInTheDocument();
  });

  it('blocks a logged-out visitor: sent to the sign-in screen', async () => {
    open(ROUTES, '/lead', null);
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('hides a route whose flag is off', () => {
    const e: RouteEntry = { role: 'x', path: '/x', screen: () => null, flag: 'beta' };
    expect(enabledRoutes([e], {})).toHaveLength(0);
    expect(enabledRoutes([e], { beta: true })).toHaveLength(1);
  });

  it('a new role + screen needs only one registry line (throwaway route)', async () => {
    const Throwaway = () => <p>throwaway screen</p>;
    const extra: RouteEntry[] = [...ROUTES, { role: 'zz-throwaway', path: '/zz-throwaway', screen: Throwaway }];
    open(extra, '/zz-throwaway', 'zz-throwaway');
    expect(await screen.findByText('throwaway screen')).toBeInTheDocument();
  });
});
