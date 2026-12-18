import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { devLogin } from '../../src/api/auth';
import { clearToken } from '../../src/api/token';
import { RuntimeConfigProvider } from '../../src/app/providers/runtimeConfig';
import { SessionProvider } from '../../src/app/providers/session';
import { createTestRouter } from '../../src/app/router';
import { ROUTES } from '../../src/app/routes.registry';
import { ToastProvider } from '../../src/components';
import { customerStep } from '../../src/features/customer-chat/data';
import { reviewState, timeLeft } from '../../src/features/shared/review';
import { db, resetState } from '../../src/mocks/db';
import { sweepAutoClose } from '../../src/mocks/handlers';
import { server } from '../../src/mocks/server';

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  localStorage.clear();
  resetState();
  clearToken();
});
afterAll(() => server.close());

async function openAsCustomer(path: string) {
  await devLogin('customer');
  render(
    <ToastProvider>
      <SessionProvider initialRole="customer">
        <RuntimeConfigProvider>
          <RouterProvider router={createTestRouter(ROUTES, path)} />
        </RuntimeConfigProvider>
      </SessionProvider>
    </ToastProvider>,
  );
}

const woOf = (ticket: string) => db().workOrders.find((w) => w.ticket_id === ticket)!;

describe('Customer support chat (FSA-212)', () => {
  it('the first message opens a ticket and the reply streams in', async () => {
    await openAsCustomer('/customer');
    await userEvent.type(await screen.findByLabelText('Describe the problem'), 'The pump trips after start');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText(/I have logged this as ticket/, undefined, { timeout: 8000 })).toBeInTheDocument();
    const card = await screen.findByRole('link', { name: /Track ticket/ });
    expect(card.getAttribute('href')).toMatch(/^\/customer\/tickets\/t-/);
  });

  it('keeps no chat or token in browser storage', async () => {
    await openAsCustomer('/customer');
    await screen.findByLabelText('Describe the problem');
    expect(localStorage.length).toBe(0);
  });
});

describe('My tickets', () => {
  it('lists only my tickets and flags the one waiting for my review', async () => {
    await openAsCustomer('/customer/tickets');
    expect(await screen.findByText('Pressure sensor reading out of range')).toBeInTheDocument();
    expect(screen.queryByText('Chiller compressor noisy during peak load')).not.toBeInTheDocument(); // belongs to c-2
    expect(screen.getByText('A repair is waiting for your review')).toBeInTheDocument();
  });
});

describe('Customer review and close (D-036: in-app, no email, no OTP)', () => {
  it('shows the proof of work and the 48-hour deadline, with no code anywhere', async () => {
    await openAsCustomer('/customer/tickets/t-103');
    const proof = await screen.findByLabelText('Work done');
    expect(within(proof).getByText('Placeholder Engineer 1')).toBeInTheDocument();
    expect(within(proof).getByText(/Replaced the pressure sensor/)).toBeInTheDocument();
    expect(within(proof).getByText(/Pressure sensor/, { selector: 'li' })).toBeInTheDocument();
    const due = screen.getByLabelText('Review deadline');
    expect(within(due).getByText(/Please respond by/)).toBeInTheDocument();
    expect(within(due).getByText(/customer response missing/)).toBeInTheDocument();
    expect(within(due).getByText(/h \d+ min left|day/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/code/i)).not.toBeInTheDocument();
  });

  it('a rating is required; submitting the review closes the ticket and the Service Lead is told', async () => {
    await openAsCustomer('/customer/tickets/t-103');
    const submit = await screen.findByRole('button', { name: 'Submit review and close ticket' });
    expect(submit).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: '4 stars' }));
    await userEvent.type(screen.getByLabelText(/Your review/), 'Quick and tidy visit');
    await userEvent.click(submit);
    expect(await screen.findByRole('heading', { name: 'Your review' })).toBeInTheDocument();
    expect(screen.getByText('Ticket closed by you')).toBeInTheDocument();
    expect(woOf('t-103').status).toBe('closed');
    expect(db().feedback.get('t-103')).toMatchObject({ rating: 4, comment: 'Quick and tidy visit' });
    expect(db().audit[0].action).toBe('ticket.customer_closed');
    expect(db().events.some((e) => e.ticket_id === 't-103' && e.type === 'customer_closed')).toBe(true);
    const leadNote = db().notifications.find((n) => n.kind === 'ticket_done') as unknown as { text: string; for_role: string };
    expect(leadNote).toMatchObject({ for_role: 'lead' });
    expect(leadNote.text).toMatch(/t-103: rated 4\/5/);
  });

  it('with no response by the deadline the ticket is closed automatically with the flag', async () => {
    const req = db().events.find((e) => e.ticket_id === 't-103' && e.type === 'signoff_requested')!;
    (req.payload as Record<string, unknown>).review_due_at = new Date(Date.now() - 60_000).toISOString();
    sweepAutoClose();
    expect(woOf('t-103').status).toBe('closed');
    expect(db().events.find((e) => e.ticket_id === 't-103' && e.type === 'auto_closed')?.payload).toMatchObject({ flag: 'customer_response_missing' });
    expect(db().exceptions[0].reason).toMatch(/Customer response missing/);
    expect(db().audit[0]).toMatchObject({ actor: 'system:auto_close', action: 'ticket.auto_closed' });
    await openAsCustomer('/customer/tickets/t-103');
    expect(await screen.findByText('Closed automatically')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit review and close ticket' })).not.toBeInTheDocument();
  });

  it('"Fix didn\'t work" needs a reason, then reports it and reopens the work', async () => {
    await openAsCustomer('/customer/tickets/t-103');
    // The review carries a rating, so it is chosen first (D-023: stars, text, fixed yes or no).
    await userEvent.click(await screen.findByRole('button', { name: '2 stars' }));
    await userEvent.click(screen.getByRole('button', { name: "Fix didn't work" }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send report' }));
    expect(within(dialog).getByText('Please describe the problem.')).toBeInTheDocument();
    expect(woOf('t-103').status).toBe('awaiting_review');
    await userEvent.type(within(dialog).getByLabelText(/What is still wrong/), 'Reading drifts again after an hour');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send report' }));
    await screen.findByText(/Customer: fix didn't work/);
    expect(woOf('t-103').status).toBe('in_progress');
    expect(db().exceptions[0].reason).toMatch(/Customer not satisfied/);
  });

});

describe('customer helpers', () => {
  it('review state follows the timeline: waiting, closed by the customer, auto-closed, fix failed', () => {
    const ev = (type: string, payload: object, at: string) => ({ event_id: at, ticket_id: 't', type, payload: payload as never, at });
    const req = ev('signoff_requested', { wo_id: 'wo-9', review_due_at: '2026-12-10T10:00:00Z' }, '1');
    expect(reviewState([])).toBeNull();
    expect(reviewState([req])).toMatchObject({ outcome: 'waiting', wo_id: 'wo-9', dueAt: '2026-12-10T10:00:00Z' });
    expect(reviewState([req, ev('customer_closed', { rating: 5, comment: 'Great' }, '2')])).toMatchObject({ outcome: 'customer_closed', rating: 5, comment: 'Great' });
    expect(reviewState([req, ev('auto_closed', { flag: 'customer_response_missing' }, '2')])).toMatchObject({ outcome: 'auto_closed', flag: 'customer_response_missing' });
    expect(reviewState([req, ev('customer_not_satisfied', { reason: 'x' }, '2')])).toMatchObject({ outcome: 'fix_failed' });
  });

  it('reads the events the backend records', () => {
    const ev = (type: string, payload: object, at: string) => ({ event_id: at, ticket_id: 't', type, payload: payload as never, at });
    const req = ev('status.awaiting_review', { wo_id: 'wo-9', deadline_at: '2026-12-10T10:00:00Z', by: 'engineer' }, '1');
    expect(reviewState([req])).toMatchObject({ outcome: 'waiting', wo_id: 'wo-9', dueAt: '2026-12-10T10:00:00Z' });
    expect(reviewState([req, ev('status.closed', { by: 'customer', stars: 4, text: 'Good' }, '2')])).toMatchObject({ outcome: 'customer_closed', rating: 4, comment: 'Good' });
    expect(reviewState([req, ev('status.closed', { by: 'system', flag: 'no review' }, '2')])).toMatchObject({ outcome: 'auto_closed' });
    expect(reviewState([req, ev('status.in_progress', { by: 'customer', fixed: false, text: 'x' }, '2')])).toMatchObject({ outcome: 'fix_failed', reason: 'x' });
  });

  it('formats the time left without deciding anything', () => {
    const now = Date.parse('2026-12-08T10:00:00Z');
    expect(timeLeft('2026-12-10T10:00:00Z', now)).toBe('2 days 0 h left');
    expect(timeLeft('2026-12-08T13:20:00Z', now)).toBe('3 h 20 min left');
    expect(timeLeft('2026-12-08T09:00:00Z', now)).toBe('Time is up');
  });

  it('maps statuses to customer progress steps without inventing states', () => {
    expect(customerStep('new')).toBe(0);
    expect(customerStep('awaiting_review')).toBe(4);
    expect(customerStep('closed')).toBe(6);
  });
});
