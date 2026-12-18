import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { clearToken } from '../../src/api/token';
import { RuntimeConfigProvider } from '../../src/app/providers/runtimeConfig';
import { SessionProvider } from '../../src/app/providers/session';
import { rolesOf } from '../../src/app/registry';
import { createTestRouter } from '../../src/app/router';
import { ROUTES } from '../../src/app/routes.registry';
import { operations } from '../../src/mocks/contract';
import { resetState } from '../../src/mocks/db';
import { DEMO_ACCOUNTS } from '../../src/mocks/demoAccounts';
import { server } from '../../src/mocks/server';

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetState();
  clearToken();
});
afterAll(() => server.close());

function renderLogin() {
  render(
    <SessionProvider>
      <RuntimeConfigProvider>
        <RouterProvider router={createTestRouter(ROUTES, '/login')} />
      </RuntimeConfigProvider>
    </SessionProvider>,
  );
}

// GET /me lists the roles the contract allows (x-roles). A role added later needs a CONTRACT CHANGE there before it can log in.
const loginRoles = rolesOf(ROUTES).filter((r) => operations.find((o) => o.operationId === 'getMe')?.roles.includes(r));

async function signIn(identifier: string, password: string) {
  await userEvent.type(await screen.findByLabelText('Email'), identifier);
  await userEvent.type(screen.getByLabelText('Password or phone number'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}
const account = (role: string) => DEMO_ACCOUNTS.find((a) => a.role === role)!;

describe('login in mock mode (role-based: the account decides the workspace)', () => {
  it.each(loginRoles)('the %s demo account opens the %s workspace', async (role) => {
    renderLogin();
    await signIn(account(role).identifier, account(role).password);
    expect(await screen.findByText(new RegExp(`Role: ${role}`))).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('there is no role picker and no send-code step', async () => {
    renderLogin();
    await screen.findByLabelText('Email');
    expect(screen.queryByRole('button', { name: /Continue as/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Send code/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Password or phone number')).toHaveAttribute('type', 'password');
    expect(screen.queryByLabelText('Demo accounts')).not.toBeInTheDocument();
  });

  it('a wrong password shows an error and stays on the sign-in screen', async () => {
    renderLogin();
    await signIn(account('lead').identifier, 'not-the-password');
    expect(await screen.findByText(/Wrong email or password/)).toBeInTheDocument();
    expect(screen.queryByText(/Role:/)).not.toBeInTheDocument();
  });

  it('both fields are required', async () => {
    renderLogin();
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter your work email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password or phone number.')).toBeInTheDocument();
  });

  it('keeps no token in any browser storage', async () => {
    renderLogin();
    await signIn(account('customer').identifier, account('customer').password);
    await screen.findByText(/Role: customer/);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
  });

  it('log out returns to the sign-in screen', async () => {
    // The shell opens the notification stream; answer it with a finished stream so logging out does not abort it mid-body
    // (undici asserts when a mocked body ends after an abort, which Vitest reports as an unhandled error).
    server.use(http.get('*/api/v1/notifications/stream', () => new HttpResponse('event: ping\ndata: {}\n\n', { headers: { 'Content-Type': 'text/event-stream' } })));
    renderLogin();
    await signIn(account('lead').identifier, account('lead').password);
    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });
});
