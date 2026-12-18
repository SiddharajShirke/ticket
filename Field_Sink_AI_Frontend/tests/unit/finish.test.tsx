import { cleanup, render, screen } from '@testing-library/react';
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
import { db, resetState } from '../../src/mocks/db';
import { server } from '../../src/mocks/server';

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup(); // unmount first, so an unmounting wizard cannot write its draft after the store is cleared
  localStorage.clear();
  server.resetHandlers();
  resetState();
  clearToken();
});
afterAll(() => server.close());

async function openAs(role: string, path: string) {
  await devLogin(role);
  render(
    <SessionProvider initialRole={role}>
      <RuntimeConfigProvider>
        <RouterProvider router={createTestRouter(ROUTES, path)} />
      </RuntimeConfigProvider>
    </SessionProvider>,
  );
}

async function toReview(notes = 'Replaced the worn bearing and tested the pump.') {
  await userEvent.type(await screen.findByLabelText('What did you do on site?'), notes);
  await userEvent.click(screen.getByRole('button', { name: 'Generate visit log' }));
  expect(await screen.findByText('Step 2 of 4')).toBeInTheDocument();
}
async function confirmLog() {
  await userEvent.click(screen.getByLabelText(/I have reviewed this visit log/));
  await userEvent.click(screen.getByRole('button', { name: 'Confirm visit log' }));
  expect(await screen.findByText('Step 3 of 4')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Continue to sign-off' }));
  expect(await screen.findByText('Step 4 of 4')).toBeInTheDocument();
}

describe('Finish job wizard (FSA-204)', () => {
  it('goes notes → AI log → review and confirm → after photo → finish job (customer notified in-app), and never closes the job', async () => {
    await openAs('engineer', '/engineer/jobs/wo-1/finish');
    expect(await screen.findByText('Step 1 of 4')).toBeInTheDocument();
    await toReview();
    await confirmLog();
    await userEvent.click(screen.getByRole('button', { name: 'Finish job' }));
    expect(await screen.findByText("Waiting for the customer's review")).toBeInTheDocument();
    expect(db().workOrders[0].status).toBe('awaiting_review');
    expect(db().workOrders[0].status).not.toBe('closed');
  });

  it('finishing the job sends the customer an in-app review request with a deadline and no code', async () => {
    await openAs('engineer', '/engineer/jobs/wo-1/finish');
    await toReview('Done.');
    await confirmLog();
    await userEvent.click(screen.getByRole('button', { name: 'Finish job' }));
    await screen.findByText("Waiting for the customer's review");
    expect(screen.queryByLabelText(/code/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /verify/i })).not.toBeInTheDocument();
    const note = db().notifications.find((n) => n.kind === 'review.requested' && n.text.includes(db().workOrders[0].ticket_id)) as unknown as { text: string; for_role: string };
    expect(note).toMatchObject({ for_role: 'customer' });
    expect(note.text).not.toMatch(/\d{6}/);
    const req = db().events.filter((e) => e.type === 'signoff_requested').at(-1)!;
    expect((req.payload as { review_due_at?: string }).review_due_at).toBeTruthy();
  });

  it('cannot move on without notes', async () => {
    await openAs('engineer', '/engineer/jobs/wo-1/finish');
    expect(await screen.findByRole('button', { name: 'Generate visit log' })).toBeDisabled();
  });

  it('the visit log cannot be confirmed until the engineer ticks that they reviewed it', async () => {
    await openAs('engineer', '/engineer/jobs/wo-1/finish');
    await toReview('Done.');
    expect(screen.getByRole('button', { name: 'Confirm visit log' })).toBeDisabled();
  });

  it('the AI draft is editable before confirming, and the edited text is what gets saved', async () => {
    await openAs('engineer', '/engineer/jobs/wo-1/finish');
    await toReview('Done.');
    const summary = screen.getByLabelText('Work summary');
    await userEvent.clear(summary);
    await userEvent.type(summary, 'Edited by the engineer');
    await userEvent.click(screen.getByLabelText(/I have reviewed this visit log/));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm visit log' }));
    await screen.findByText('Step 3 of 4');
    expect(db().confirmedLogs.get('wo-1')?.summary).toBe('Edited by the engineer');
  });

  it('shows the server message when sign-off is refused because the log is not confirmed (409)', async () => {
    server.use(
      http.post('http://localhost/api/v1/jobs/:id/request-review', () =>
        HttpResponse.json({ type: 'about:blank#409', title: 'Conflict', status: 409, detail: 'Visit log is not confirmed' }, { status: 409, headers: { 'Content-Type': 'application/problem+json' } }),
      ),
    );
    await openAs('engineer', '/engineer/jobs/wo-1/finish');
    await toReview('Done.');
    await confirmLog();
    await userEvent.click(screen.getByRole('button', { name: 'Finish job' }));
    expect((await screen.findAllByText(/Visit log is not confirmed/)).length).toBeGreaterThan(0);
    expect(screen.getByText('Step 4 of 4')).toBeInTheDocument();
    expect(db().workOrders[0].status).not.toBe('awaiting_review');
  });

  it('the after photo is camera-only: no gallery upload is offered', async () => {
    await openAs('engineer', '/engineer/jobs/wo-1/finish');
    await toReview('Done.');
    await userEvent.click(screen.getByLabelText(/I have reviewed this visit log/));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm visit log' }));
    await screen.findByText('Step 3 of 4');
    expect(screen.getByRole('button', { name: 'Take photo' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /gallery|choose/i })).not.toBeInTheDocument();
    const input = document.querySelector('input[type=file]');
    expect(input).toHaveAttribute('capture');
  });

  it('keeps the notes as a draft that survives a reload (FSA-661)', async () => {
    await openAs('engineer', '/engineer/jobs/wo-1/finish');
    await userEvent.type(await screen.findByLabelText('What did you do on site?'), 'Half-written notes');
    await new Promise((r) => setTimeout(r, 50));
    expect(Object.keys(localStorage).some((k) => k.includes('draft:finish:wo-1'))).toBe(true);
    expect(JSON.stringify(Object.values(localStorage))).toContain('Half-written notes');
  });
});
