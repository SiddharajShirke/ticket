import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { devLogin } from '../../src/api/auth';
import { clearToken } from '../../src/api/token';
import { RuntimeConfigProvider } from '../../src/app/providers/runtimeConfig';
import { SessionProvider } from '../../src/app/providers/session';
import { createTestRouter } from '../../src/app/router';
import { ROUTES } from '../../src/app/routes.registry';
import { NAV } from '../../src/app/nav.registry';
import { ToastProvider } from '../../src/components';
import { db, resetState } from '../../src/mocks/db';
import { server } from '../../src/mocks/server';

const API = 'http://localhost/api/v1';

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  localStorage.clear();
  server.resetHandlers();
  resetState();
  clearToken();
});
afterAll(() => server.close());

async function openAs(role: string, path: string) {
  await devLogin(role);
  render(
    <ToastProvider>
      <SessionProvider initialRole={role}>
        <RuntimeConfigProvider>
          <RouterProvider router={createTestRouter(ROUTES, path)} />
        </RuntimeConfigProvider>
      </SessionProvider>
    </ToastProvider>,
  );
}

const approval = (id: string) => db().approvals.find((a) => a.approval_id === id)!;

describe('three roles only', () => {
  it('no route, nav item or role is named admin', () => {
    expect(ROUTES.some((r) => /admin/i.test(r.role))).toBe(false);
    expect(ROUTES.some((r) => r.path.startsWith('/admin'))).toBe(false);
    expect(NAV.some((n) => /admin/i.test(n.role))).toBe(false);
    expect([...new Set(ROUTES.map((r) => r.role))].sort()).toEqual(['customer', 'engineer', 'lead']);
  });

  it('the former Admin screens are lead routes under the Administration group', () => {
    const admin = NAV.filter((n) => n.group === 'Administration');
    expect(admin.map((n) => n.path).sort()).toEqual(['/lead/contacts', '/lead/settings', '/lead/team']);
    expect(admin.every((n) => n.role === 'lead')).toBe(true);
  });
});

describe('Lead overview', () => {
  it('shows counts and quality numbers that come from the API', async () => {
    await openAs('lead', '/lead');
    expect(await screen.findByText('Waiting for approval')).toBeInTheDocument();
    const pending = db().approvals.filter((a) => a.status === 'pending').length;
    expect(screen.getByText('Waiting for approval').closest('.fs-stat, button, a, div')!.parentElement!.textContent).toContain(String(pending));
    const closed = db().tickets.filter((t) => t.status === 'closed').length;
    if (closed) expect(screen.getByText('Jobs closed')).toBeInTheDocument();
    else expect(screen.getByText('No closed jobs yet.')).toBeInTheDocument();
  });
});

describe('Approvals queue (FSA-316, FSA-324)', () => {
  it('lists pending approvals with ticket summary and cost', async () => {
    await openAs('lead', '/lead/approvals');
    expect(await screen.findByText('Pump motor replacement requested after burn-out')).toBeInTheDocument();
    expect(screen.getByText('₹1,42,500')).toBeInTheDocument();
  });

  it('approving goes through a confirmation and the API', async () => {
    await openAs('lead', '/lead/approvals');
    await userEvent.click(await screen.findByText('Pump motor replacement requested after burn-out'));
    const drawer = await screen.findByRole('dialog');
    await userEvent.click(within(drawer).getByRole('button', { name: 'Approve' }));
    const dialogs = await screen.findAllByRole('dialog');
    await userEvent.click(within(dialogs[dialogs.length - 1]).getByRole('button', { name: 'Approve' }));
    await screen.findByText(/recorded in the audit log/);
    expect(approval('ap-101').status).toBe('approved');
  });

  it('rejecting needs a reason', async () => {
    await openAs('lead', '/lead/approvals');
    await userEvent.click(await screen.findByText('Compressor overhaul quote needed'));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Reject' }));
    let dialogs = await screen.findAllByRole('dialog');
    await userEvent.click(within(dialogs[dialogs.length - 1]).getByRole('button', { name: 'Reject' }));
    expect(await screen.findByText('A reason is required to reject.')).toBeInTheDocument();
    expect(approval('ap-102').status).toBe('pending');
    dialogs = screen.getAllByRole('dialog');
    await userEvent.type(within(dialogs[dialogs.length - 1]).getByLabelText('Reason for rejecting'), 'Quote exceeds the contract cap');
    await userEvent.click(within(dialogs[dialogs.length - 1]).getByRole('button', { name: 'Reject' }));
    await screen.findByText(/recorded in the audit log/);
    expect(approval('ap-102').status).toBe('rejected');
  });

  it('if someone else already decided (409) it says so and refreshes', async () => {
    await openAs('lead', '/lead/approvals');
    await userEvent.click(await screen.findByText('Pump motor replacement requested after burn-out'));
    approval('ap-101').status = 'approved'; // another lead got there first
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Approve' }));
    const dialogs = await screen.findAllByRole('dialog');
    await userEvent.click(within(dialogs[dialogs.length - 1]).getByRole('button', { name: 'Approve' }));
    expect((await screen.findAllByText(/Someone else already decided/)).length).toBeGreaterThan(0);
  });

  it('a customer cannot open the lead queue', async () => {
    await openAs('customer', '/lead/approvals');
    expect(await screen.findByText(/Role: customer/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Approvals' })).not.toBeInTheDocument();
  });
});

describe('Escalations and undo (FSA-317/318)', () => {
  it('undo calls the backend and records a new audit entry', async () => {
    await openAs('lead', '/lead/escalations?tab=audit');
    const undoButtons = await screen.findAllByRole('button', { name: 'Undo' });
    const before = db().audit.length;
    await userEvent.click(undoButtons[0]);
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Undo change' }));
    await screen.findByText('Change undone');
    expect(db().audit.length).toBe(before + 1);
    expect(db().audit[0].action).toMatch(/^undo:/);
  });

  it('a 409 from undo is shown and nothing is reverted in the browser', async () => {
    server.use(
      http.post(`${API}/audit/:id/undo`, () =>
        HttpResponse.json({ type: 'about:blank', title: 'Conflict', status: 409, detail: 'Already undone' }, { status: 409, headers: { 'Content-Type': 'application/problem+json' } }),
      ),
    );
    await openAs('lead', '/lead/escalations?tab=audit');
    await userEvent.click((await screen.findAllByRole('button', { name: 'Undo' }))[0]);
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Undo change' }));
    expect(await screen.findByText('Undo did not go through')).toBeInTheDocument();
    expect(screen.getByText(/Already undone/)).toBeInTheDocument();
  });
});

describe('Ticket board columns', () => {
  it('has one column per state, with each ticket in its own', async () => {
    await openAs('lead', '/lead/board');
    const review = await screen.findByRole('listitem', { name: /^Awaiting review, \d+ tickets$/ });
    const done = screen.getByRole('listitem', { name: /^Closed, \d+ tickets$/ });
    const awaiting = db().tickets.filter((t) => t.status === 'awaiting_review');
    expect(awaiting.length).toBeGreaterThan(0);
    for (const t of awaiting) expect(within(review).getByText(t.ticket_id)).toBeInTheDocument();
    for (const t of db().tickets.filter((x) => x.status === 'closed')) expect(within(done).getByText(t.ticket_id)).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { name: /^Sign-off,/ })).not.toBeInTheDocument();
  });
});

describe('Customer review for the Service Lead (D-036)', () => {
  it('Ticket 360 shows the ticket waiting for the customer review with the auto-close countdown; no lead close button', async () => {
    await openAs('lead', '/lead/tickets/t-103');
    expect(await screen.findByRole('heading', { name: 'Customer review' })).toBeInTheDocument();
    expect(screen.getByText(/Waiting for the customer's review · auto-closes in/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Sign off ticket|Mark as done|Close ticket/ })).not.toBeInTheDocument();
  });

  it("a customer's \"fix didn't work\" report shows up on Ticket 360", async () => {
    db().events.push({ event_id: 'ev-x', ticket_id: 't-103', type: 'customer_not_satisfied', payload: { reason: 'Reading drifts again' } as never, at: new Date().toISOString() });
    await openAs('lead', '/lead/tickets/t-103');
    expect(await screen.findByText("Fix didn't work: job reopened")).toBeInTheDocument();
    expect(screen.getAllByText('Reading drifts again').length).toBeGreaterThan(0);
  });

  it("the customer's rating and review are shown when they close the ticket", async () => {
    db().events.push({ event_id: 'ev-y', ticket_id: 't-103', type: 'customer_closed', payload: { wo_id: 'wo-103', rating: 4, comment: 'Quick and tidy visit' } as never, at: new Date().toISOString() });
    await openAs('lead', '/lead/tickets/t-103');
    expect(await screen.findByText('Reviewed and closed by the customer')).toBeInTheDocument();
    expect(screen.getByLabelText('Customer review')).toHaveTextContent('Quick and tidy visit');
    expect(screen.getAllByText('4 / 5').length).toBeGreaterThan(0);
  });

  it('an auto-closed ticket carries the "customer response missing" flag', async () => {
    await openAs('lead', '/lead/tickets/t-104');
    expect((await screen.findAllByText('Closed automatically: customer response missing')).length).toBeGreaterThan(0);
    expect(screen.getByText('Flag: Customer response missing')).toBeInTheDocument();
    expect(screen.getByText('None (no response)')).toBeInTheDocument();
  });

  it('the overview lists tickets waiting for a customer review that link to Ticket 360', async () => {
    await openAs('lead', '/lead');
    expect(await screen.findByRole('heading', { name: 'Waiting for customer review' })).toBeInTheDocument();
    expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/lead/tickets/t-103')).toBe(true);
  });
});
