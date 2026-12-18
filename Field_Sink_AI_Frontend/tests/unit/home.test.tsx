import { render, screen, waitFor } from '@testing-library/react';
import { RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../../src/app/providers/session';
import { homePathFor, rolesOf } from '../../src/app/registry';
import { createTestRouter } from '../../src/app/router';
import { ROUTES } from '../../src/app/routes.registry';
import { decode, motionAllowed } from '../../src/app/home/effects';

function open(role: string | null) {
  const router = createTestRouter(ROUTES, '/');
  render(
    <SessionProvider initialRole={role}>
      <RouterProvider router={router} />
    </SessionProvider>,
  );
  return router;
}

describe('public home page', () => {
  it('shows the headline and sends Start and Login to the sign-in page', async () => {
    open(null);
    expect(await screen.findByRole('heading', { name: 'Every repair, tracked to done.' })).toBeInTheDocument();
    for (const name of ['Start', 'Login']) expect(screen.getByRole('link', { name })).toHaveAttribute('href', '/login');
  });

  it.each(rolesOf(ROUTES))('takes a signed-in %s to their own dashboard', async (role) => {
    const router = open(role);
    await waitFor(() => expect(router.state.location.pathname).toBe(homePathFor(ROUTES, role)));
  });

  it('animates nothing when reduced motion is asked for', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
    const show = vi.fn();
    vi.useFakeTimers();
    decode('Hello', show);
    vi.advanceTimersByTime(1000);
    expect(motionAllowed()).toBe(false);
    expect(show).not.toHaveBeenCalled();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
});
