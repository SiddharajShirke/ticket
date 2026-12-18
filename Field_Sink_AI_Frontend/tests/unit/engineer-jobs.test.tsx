import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { devLogin } from '../../src/api/auth';
import { clearToken } from '../../src/api/token';
import { RuntimeConfigProvider } from '../../src/app/providers/runtimeConfig';
import { SessionProvider } from '../../src/app/providers/session';
import { createTestRouter } from '../../src/app/router';
import { ROUTES } from '../../src/app/routes.registry';
import { db, resetState } from '../../src/mocks/db';
import { server } from '../../src/mocks/server';
import { slaClock } from '../../src/lib/format';

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  resetState();
  clearToken();
});
afterAll(() => server.close());

async function openAsEngineer(path: string) {
  await devLogin('engineer'); // puts a mock token in memory, like the real login does
  render(
    <SessionProvider initialRole="engineer">
      <RuntimeConfigProvider>
        <RouterProvider router={createTestRouter(ROUTES, path)} />
      </RuntimeConfigProvider>
    </SessionProvider>,
  );
}

describe('My jobs (FSA-202)', () => {
  it('lists my work orders with the ticket summary and priority', async () => {
    await openAsEngineer('/engineer');
    expect(await screen.findByText('Pump noise and vibration')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Pump noise/ })).toHaveAttribute('href', '/engineer/jobs/wo-1');
  });

  it('shows an empty message when there are no jobs', async () => {
    db().workOrders.length = 0;
    await openAsEngineer('/engineer');
    expect((await screen.findAllByText(/No jobs assigned/)).length).toBeGreaterThan(0);
  });

  it('opens the job detail with the visit pack: procedure, parts, tools, hours, priority', async () => {
    await openAsEngineer('/engineer');
    await userEvent.click(await screen.findByRole('link', { name: /Pump noise/ }));
    expect(await screen.findByRole('heading', { name: 'Procedure' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Parts & spares' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tools to bring' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Safety first' })).toBeInTheDocument();
    expect(screen.getByText('2 h')).toBeInTheDocument();
    expect(screen.getAllByText('High').length).toBeGreaterThan(0);
  });

  it('starts the visit when the job is assigned', async () => {
    db().workOrders[0].status = 'assigned';
    await openAsEngineer('/engineer/jobs/wo-1');
    await userEvent.click((await screen.findAllByRole('button', { name: 'Start visit' }))[0]);
    // A confirm dialog guards the state change; the backend moves the job to in progress.
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: /Start visit/ }));
    expect((await screen.findAllByText(/In progress/)).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Start visit' })).not.toBeInTheDocument();
  });

  it('does not offer Start visit when the job is already in progress', async () => {
    await openAsEngineer('/engineer/jobs/wo-1');
    await screen.findByRole('heading', { name: 'Procedure' });
    expect(screen.queryByRole('button', { name: 'Start visit' })).not.toBeInTheDocument();
  });

  it('a job that is not mine shows an error, not someone else’s data', async () => {
    await openAsEngineer('/engineer/jobs/wo-999');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});

describe('SLA clock', () => {
  const now = Date.parse('2026-12-01T10:00:00Z');
  it('counts down', () => expect(slaClock('2026-12-01T15:30:00Z', now)).toMatchObject({ text: '5 h 30 m left', overdue: false, urgent: false }));
  it('flags under two hours as urgent', () => expect(slaClock('2026-12-01T11:00:00Z', now)).toMatchObject({ text: '1 h 0 m left', urgent: true }));
  it('shows overdue', () => expect(slaClock('2026-12-01T09:40:00Z', now)).toMatchObject({ text: 'Overdue by 20 m', overdue: true }));
  it('has no clock without a due time', () => expect(slaClock(null, now)).toBeNull());
});
