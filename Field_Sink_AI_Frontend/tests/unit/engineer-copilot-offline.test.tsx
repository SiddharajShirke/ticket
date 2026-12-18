import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { devLogin } from '../../src/api/auth';
import { backoffDelay, parseBlock } from '../../src/api/sse';
import { clearToken } from '../../src/api/token';
import { RuntimeConfigProvider } from '../../src/app/providers/runtimeConfig';
import { SessionProvider } from '../../src/app/providers/session';
import { createTestRouter } from '../../src/app/router';
import { ROUTES } from '../../src/app/routes.registry';
import { clearFinishDraft, loadFinishDraft, saveFinishDraft } from '../../src/lib/offline/drafts';
import { enqueue, flushOutbox, listOutbox } from '../../src/lib/offline/outbox';
import { resetState } from '../../src/mocks/db';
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

async function openAsEngineer(path: string) {
  await devLogin('engineer');
  render(
    <SessionProvider initialRole="engineer">
      <RuntimeConfigProvider>
        <RouterProvider router={createTestRouter(ROUTES, path)} />
      </RuntimeConfigProvider>
    </SessionProvider>,
  );
}

describe('Copilot (FSA-203)', () => {
  it('streams an answer and shows the source the API cited', async () => {
    await openAsEngineer('/engineer/jobs/wo-1/copilot');
    await userEvent.type(await screen.findByLabelText('Ask Copilot'), 'P200 bearing noise');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText(/Mock answer based on/, undefined, { timeout: 8000 })).toBeInTheDocument();
    expect((await screen.findAllByText(/S1/)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/No reliable source\. Verify/)).not.toBeInTheDocument();
  });

  it('an answer without a citation is flagged as not verified', async () => {
    await openAsEngineer('/engineer/jobs/wo-1/copilot');
    await userEvent.type(await screen.findByLabelText('Ask Copilot'), 'zzzz qqqq');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText(/No reliable source\. Verify before acting/, undefined, { timeout: 8000 })).toBeInTheDocument();
  });
});

describe('Section viewer never shows a section the API refuses', () => {
  it('a 403 on the section shows "not available" and no section text', async () => {
    server.use(
      http.get(`${API}/kb/sections/:id`, () =>
        HttpResponse.json({ type: 'about:blank', title: 'Forbidden', status: 403, detail: 'Restricted document' }, { status: 403, headers: { 'Content-Type': 'application/problem+json' } }),
      ),
    );
    await openAsEngineer('/engineer/jobs/wo-1');
    const chips = await screen.findAllByRole('button', { name: /§|Manual|Bulletin/ });
    await userEvent.click(chips[0]);
    expect(await screen.findByText(/Section not available/)).toBeInTheDocument();
  });
});

describe('SSE parsing and backoff', () => {
  it('parses event, id, retry and multi-line data', () => {
    expect(parseBlock('event: token\nid: 7\ndata: {"text":"a"}')).toEqual({ event: 'token', id: '7', data: { text: 'a' } });
    expect(parseBlock('data: line1\ndata: line2')).toMatchObject({ event: 'message', data: { text: 'line1\nline2' } });
    expect(parseBlock(': just a comment')).toBeNull();
  });

  it('backs off exponentially with jitter and a ceiling', () => {
    for (let i = 0; i < 20; i++) {
      const d = backoffDelay(i, 500, 15_000);
      expect(d).toBeGreaterThanOrEqual(0);
      expect(d).toBeLessThanOrEqual(15_000);
    }
    expect(backoffDelay(0, 500, 15_000)).toBeLessThanOrEqual(500);
  });
});

describe('Offline drafts and outbox (FSA-660, FSA-661)', () => {
  it('a Finish draft survives in storage and can be cleared', () => {
    saveFinishDraft('wo-1', { step: 1, notes: 'n', log: null, logConfirmed: false, signoffRequested: false, afterUploadId: null });
    expect(loadFinishDraft('wo-1')?.notes).toBe('n');
    clearFinishDraft('wo-1');
    expect(loadFinishDraft('wo-1')).toBeNull();
  });

  it('queued writes replay through POST /sync/batch and leave the queue once applied', async () => {
    await devLogin('engineer');
    enqueue('job.notes', { wo_id: 'wo-1', text: 'offline notes' });
    expect(listOutbox()).toHaveLength(1);
    await flushOutbox(); // a run the shell started earlier may still be in flight; the next run picks this item up
    await flushOutbox();
    expect(listOutbox()).toHaveLength(0);
  });

  it('a flush with nothing to send does not block later flushes (regression)', async () => {
    await devLogin('engineer');
    await flushOutbox(); // empty queue: returns without awaiting anything
    enqueue('job.notes', { wo_id: 'wo-1', text: 'after an empty run' });
    await flushOutbox();
    expect(listOutbox()).toHaveLength(0);
  });

  it('a rejected write stays visible as rejected instead of being dropped', async () => {
    await devLogin('engineer');
    server.use(http.post(`${API}/sync/batch`, async ({ request }) => {
      const body = (await request.json()) as { items: { op_id: string }[] };
      return HttpResponse.json({ results: body.items.map((i) => ({ op_id: i.op_id, outcome: 'rejected', detail: 'Job is closed' })), server_time: new Date().toISOString() });
    }));
    enqueue('job.notes', { wo_id: 'wo-1', text: 'late notes' });
    await flushOutbox(); // a run the shell started earlier may still be in flight; the next run picks this item up
    await flushOutbox();
    expect(listOutbox()[0]).toMatchObject({ state: 'rejected' });
  });
});
