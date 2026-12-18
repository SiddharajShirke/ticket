import { render, screen } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { devLogin } from '../../src/api/auth';
import { clearToken, getToken } from '../../src/api/token';
import { App } from '../../src/app/App';
import { RuntimeConfigProvider, useRuntimeConfig } from '../../src/app/providers/runtimeConfig';
import { SessionProvider } from '../../src/app/providers/session';
import { ROUTES, type RouteEntry } from '../../src/app/routes.registry';
import { resetState } from '../../src/mocks/db';
import { server } from '../../src/mocks/server';

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  resetState();
  clearToken();
  window.history.pushState({}, '', '/');
});
afterAll(() => server.close());

function Probe() {
  const c = useRuntimeConfig();
  return <p>{`${c.status} offline_sync=${String(c.flags.offline_sync)} languages=${c.languages.length}`}</p>;
}

describe('runtime config loader', () => {
  it('reads flags, languages and limits from GET /config/runtime after login', async () => {
    await devLogin('customer');
    render(
      <SessionProvider initialRole="customer">
        <RuntimeConfigProvider>
          <Probe />
        </RuntimeConfigProvider>
      </SessionProvider>,
    );
    expect(await screen.findByText('ready offline_sync=false languages=0')).toBeInTheDocument();
  });

  it('is empty (idle) before login', () => {
    render(
      <SessionProvider>
        <RuntimeConfigProvider>
          <Probe />
        </RuntimeConfigProvider>
      </SessionProvider>,
    );
    expect(screen.getByText('idle offline_sync=undefined languages=0')).toBeInTheDocument();
  });
});

describe('feature flags drive the route registry', () => {
  const Beta = () => <p>beta screen</p>;
  const entries: RouteEntry[] = [...ROUTES, { role: 'customer', path: '/beta', screen: Beta, flag: 'offline_sync' }];

  async function openBetaAsCustomer(flagOn: boolean) {
    if (flagOn) {
      const admin = await devLogin('lead');
      const res = await fetch('http://localhost/api/v1/admin/config/flags.offline_sync', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${admin.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: true }),
      });
      expect(res.status).toBe(200);
    }
    await devLogin('customer'); // sets the (mock) refresh session so the app restores it on start
    expect(getToken()).not.toBeNull();
    window.history.pushState({}, '', '/beta');
    render(<App entries={entries} />);
  }

  it('hides the route while the flag is off', async () => {
    await openBetaAsCustomer(false);
    expect(await screen.findByText(/Role: customer/)).toBeInTheDocument();
    expect(screen.queryByText('beta screen')).not.toBeInTheDocument();
  });

  it('shows the route when the flag is on', async () => {
    await openBetaAsCustomer(true);
    expect(await screen.findByText('beta screen')).toBeInTheDocument();
  });
});
