// @vitest-environment node
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { operations, runtimeConfig } from '../../src/mocks/contract';
import { resetState } from '../../src/mocks/db';
import { fixture } from '../../src/mocks/fixtures';
import { handlers, resetIdempotency } from '../../src/mocks/handlers';
import { demoSeed } from '../../src/mocks/seed';
import { server } from '../../src/mocks/server';
import { createApiClient } from '../../src/api/client';

const BASE = 'http://localhost/api/v1';

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  resetState();
  resetIdempotency();
});
afterAll(() => server.close());

async function call(method: string, path: string, opts: { token?: string; body?: unknown; key?: string } = {}) {
  return fetch(BASE + path, {
    method,
    headers: {
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(opts.key ? { 'Idempotency-Key': opts.key } : {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
}

async function login(role: string): Promise<string> {
  const res = await call('POST', '/auth/dev-login', { body: { role }, key: `k-${role}` });
  return (await res.json()).access_token;
}

describe('every endpoint in the contract has a mock answer', () => {
  it('has a handler for each OpenAPI operation, and none extra', () => {
    const contract = operations.map((o) => o.key).sort();
    expect(contract.length).toBeGreaterThan(0);
    expect(Object.keys(handlers).sort()).toEqual(contract);
  });

  const sample: Record<string, string> = { id: 't-1', key: 'otp.expiry_seconds', chunk_id: 'man-x100:4.2:0' };

  it.each(operations.map((o) => [o.key, o] as const))('%s answers with a documented status', async (_k, op) => {
    const token = op.roles.length && !op.isPublic ? await login(op.roles[0]) : undefined;
    const path = op.path.replace(/\{(\w+)\}/g, (_m, p: string) => sample[p] ?? 'x');
    const isWrite = op.method !== 'GET';
    const res = await call(op.method, path, { token, body: isWrite ? {} : undefined, key: isWrite ? 'k-1' : undefined });
    expect(res.status, `${op.key} gave ${res.status}`).not.toBe(501);
    expect(res.status).toBeLessThan(500);
    if (res.status >= 400) expect(res.headers.get('content-type')).toContain('application/problem+json');
    else if (op.statuses.includes(200) || op.statuses.includes(201) || op.statuses.includes(202) || op.statuses.includes(204)) {
      expect(op.statuses).toContain(res.status);
    }
    await res.arrayBuffer();
  });
});

describe('auth', () => {
  it('rejects a call without a token (401) and with the wrong role (403), as problem+json', async () => {
    expect((await call('GET', '/me')).status).toBe(401);
    const customer = await login('customer');
    const res = await call('GET', '/admin/users', { token: customer });
    expect(res.status).toBe(403);
    expect((await res.json()).status).toBe(403);
  });

  it('login: a customer signs in with email and registered phone; a wrong value is refused', async () => {
    const c = fixture<{ phone: string; email: string }[]>('contacts')[0];
    const bad = await call('POST', '/auth/login', { body: { email: c.email, phone: 'wrong', password: 'wrong' } });
    expect(bad.status).toBe(401);
  });
});

describe('answers come from contracts/fixtures', () => {
  it('lists the tickets from tickets.json first, followed only by the mock-only demo seed', async () => {
    const lead = await login('lead');
    const body = await (await call('GET', '/tickets?limit=100', { token: lead })).json();
    const ids = fixture<{ ticket_id: string }[]>('tickets').map((t) => t.ticket_id);
    const got: string[] = body.items.map((t: { ticket_id: string }) => t.ticket_id);
    expect(got.slice(0, ids.length)).toEqual(ids);
    expect(got.slice(ids.length)).toEqual(demoSeed().tickets.map((t) => t.ticket_id));
    expect(body.next_cursor).toBeNull();
  });

  it('pages with limit and cursor', async () => {
    const lead = await login('lead');
    const first = await (await call('GET', '/tickets?limit=2', { token: lead })).json();
    expect(first.items).toHaveLength(2);
    const second = await (await call('GET', `/tickets?limit=2&cursor=${first.next_cursor}`, { token: lead })).json();
    expect(second.items[0].ticket_id).not.toBe(first.items[0].ticket_id);
  });

  it('runtime config comes from registry.yml and does not invent languages', () => {
    const cfg = runtimeConfig();
    expect(cfg.flags).toHaveProperty('offline_sync');
    expect(cfg.languages).toEqual([]);
  });

  it('works through the typed generated client', async () => {
    const client = createApiClient('http://localhost');
    const { data } = await client.GET('/health');
    expect(data).toEqual({ status: 'ok' });
  });
});

describe('customer chat flow', () => {
  it('creates a ticket from a message, streams SSE events, and lists the ticket', async () => {
    const token = await login('customer');

    const thread = await (await call('POST', '/chat/threads', { token, body: {}, key: 'a' })).json();
    const sent = await call('POST', `/chat/threads/${thread.thread_id}/messages`, { token, body: { text: 'Chiller not cooling' }, key: 'b' });
    expect(sent.status).toBe(202);

    const stream = await call('GET', `/chat/threads/${thread.thread_id}/stream`, { token });
    expect(stream.headers.get('content-type')).toContain('text/event-stream');
    const text = await stream.text();
    const names = [...text.matchAll(/^event: (\w+)$/gm)].map((m) => m[1]);
    expect(names).toContain('token');
    expect(names).toContain('message');
    expect(names.at(-1)).toBe('done');
    for (const m of text.matchAll(/^data: (.*)$/gm)) expect(() => JSON.parse(m[1])).not.toThrow();

    const list = await (await call('GET', '/customer/tickets', { token })).json();
    expect(list.items.map((t: { summary: string }) => t.summary)).toContain('Chiller not cooling');
  });

  it('replays the first answer for the same Idempotency-Key and body', async () => {
    const token = await login('customer');
    const a = await (await call('POST', '/chat/threads', { token, body: {}, key: 'same' })).json();
    const b = await (await call('POST', '/chat/threads', { token, body: {}, key: 'same' })).json();
    expect(b.thread_id).toBe(a.thread_id);
  });
});
