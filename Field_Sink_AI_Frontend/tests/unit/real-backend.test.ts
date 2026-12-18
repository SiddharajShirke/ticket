// @vitest-environment node
// Runs only when REAL_API_URL is set, e.g.  REAL_API_URL=http://localhost:8000 npm test
// Calls the real backend through the generated typed client (Node has no CORS) and checks the Phase 0 smoke path.
import { describe, expect, it } from 'vitest';
import { createApiClient } from '../../src/api/client';

const url = process.env.REAL_API_URL;

describe.skipIf(!url)('real backend smoke path', () => {
  const api = createApiClient(url ?? 'http://localhost');
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

  it('health answers ok', async () => {
    const { data } = await api.GET('/health');
    expect(data).toEqual({ status: 'ok' });
  });

  it('customer: dev login, send a chat message (202), list tickets, read one back', async () => {
    const login = await api.POST('/auth/dev-login', { body: { role: 'customer' } });
    expect(login.data?.role).toBe('customer');
    const h = bearer(login.data!.access_token);

    const thread = await api.POST('/chat/threads', { body: {}, headers: h });
    expect(thread.response.status).toBe(201);
    const text = `Smoke test ${Date.now()}`;
    const sent = await api.POST('/chat/threads/{id}/messages', { params: { path: { id: thread.data!.thread_id } }, body: { text }, headers: h });
    expect(sent.response.status).toBe(202);

    const list = await api.GET('/customer/tickets', { headers: h });
    expect(list.response.status).toBe(200);
    expect(list.data!.items.length).toBeGreaterThan(0);
    // Phase 0 backend answers from fixtures: it accepts the message but does not store a new ticket yet,
    // so we read back the first listed ticket (not the one just created).
    const mine = list.data!.items[0];
    const one = await api.GET('/tickets/{id}', { params: { path: { id: mine.ticket_id } }, headers: h });
    expect(one.data?.ticket_id).toBe(mine.ticket_id);
  });

  it('engineer: dev login, see the job list', async () => {
    const login = await api.POST('/auth/dev-login', { body: { role: 'engineer' } });
    const jobs = await api.GET('/engineer/jobs', { headers: bearer(login.data!.access_token) });
    expect(jobs.response.status).toBe(200);
    expect(jobs.data!.items.length).toBeGreaterThan(0);
  });

  it('runtime config has flags, languages and limits', async () => {
    const login = await api.POST('/auth/dev-login', { body: { role: 'customer' } });
    const cfg = await api.GET('/config/runtime', { headers: bearer(login.data!.access_token) });
    expect(cfg.data).toHaveProperty('flags');
    expect(cfg.data).toHaveProperty('languages');
    expect(cfg.data).toHaveProperty('limits');
  });

  it('a wrong role gets 403 as problem+json', async () => {
    const login = await api.POST('/auth/dev-login', { body: { role: 'customer' } });
    const res = await api.GET('/admin/users', { headers: bearer(login.data!.access_token) });
    expect(res.response.status).toBe(403);
    expect(res.response.headers.get('content-type')).toContain('application/problem+json');
  });
});
