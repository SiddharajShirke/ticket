// Mock mode: one answer per operation in the OpenAPI contract. Keys are "METHOD /path" exactly as in the contract.
// A test fails if the contract has an operation that is missing here (and the other way round).
import { http, type RequestHandler } from 'msw';
import type { components } from '../api/generated/schema';
import { operations, runtimeConfig, registryKeys, stateNames, type Operation } from './contract';
import { db, nextId, type MockUser, type State } from './db';
import { accepted, created, json, noContent, page, problem, sse } from './http';
import { DEMO_ACCOUNTS } from './demoAccounts';
import { MOCK_PASSWORD } from './otp';
import { MOCK_REVIEW_WINDOW_MS } from './review';

function mockAvailability(engineer_id: string) {
  const days = Array.from({ length: 8 }, (_, n) => {
    const date = new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
    return { date, working: true, start: '09:00', end: '18:00' };
  });
  return { engineer_id, days };
}

type S = components['schemas'];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Body = Record<string, any>;

interface Ctx {
  params: Record<string, string>;
  query: URLSearchParams;
  body: Body;
  user: MockUser | null;
  db: State;
}
type Handler = (c: Ctx) => unknown;

const STREAM_DELAY_MS = 40;
const iso = (offsetMs = 0) => new Date(Date.now() + offsetMs).toISOString();
const notFound = (what: string) => problem(404, 'Not Found', `${what} not found`);

function issueToken(user: MockUser) {
  const access_token = `mock-access.${user.user_id}.${nextId('tk')}`;
  const s = db();
  s.sessions.set(access_token, user);
  s.refreshUser = user; // stands in for the httpOnly refresh_token cookie (never stored in the browser here)
  return { access_token, token_type: 'bearer' as const, expires_in: 900, role: user.role };
}

function findUser(identifier: unknown): MockUser | undefined {
  return db().users.find((u) => identifier && (u.phone === identifier || u.email === identifier));
}

/** Mock-only: appends a ticket event (stands in for svc.ticket_events + the Ticket 360 timeline API). */
function addEvent(ticketId: string, type: string, payload: Record<string, unknown> = {}) {
  const s = db();
  s.events.push({ event_id: nextId('ev'), ticket_id: ticketId, type, payload: payload as never, at: iso() });
}

/** Mock-only: `forRole` limits who sees it (the real backend stores notifications per user). */
function notify(kind: string, text: string, forRole?: string) {
  db().notifications.unshift({ notification_id: nextId('n'), kind, text, read: false, created_at: iso(), ...(forRole ? { for_role: forRole } : {}) } as unknown as S['Notification']);
}

function visibleNotifications(c: Ctx): S['Notification'][] {
  return c.db.notifications
    .filter((n) => {
      const r = (n as { for_role?: string }).for_role;
      return !r || r === c.user?.role;
    })
    .map((n) => {
      const { for_role: _omit, ...rest } = n as S['Notification'] & { for_role?: string };
      void _omit;
      return rest;
    });
}

function audit(c: Ctx, action: string, before: Record<string, unknown> | null, after: Record<string, unknown> | null) {
  c.db.audit.unshift({ audit_id: nextId('au'), actor: c.user?.user_id ?? 'system', action, before: before as never, after: after as never, undoable: false, at: iso() });
}

function ticketOfWo(woId: string) {
  const s = db();
  const wo = s.workOrders.find((w) => w.wo_id === woId);
  return { wo, ticket: wo ? s.tickets.find((t) => t.ticket_id === wo.ticket_id) : undefined };
}

function setStatus(woId: string, status: string) {
  const { wo, ticket } = ticketOfWo(woId);
  if (wo) wo.status = status;
  if (ticket) {
    ticket.status = status;
    addEvent(ticket.ticket_id, 'status_changed', { status });
  }
}

function citationOf(chunk: S['KbChunk']): S['Citation'] {
  return { chunk_id: chunk.chunk_id, doc_id: chunk.doc_id, section_ref: chunk.section_ref, doc_type: chunk.doc_type, title: chunk.title, quote: chunk.text };
}

function permissionsFor(role: string): string[] {
  return operations.filter((o) => o.roles.includes(role)).map((o) => o.operationId);
}

function me(u: MockUser): S['Me'] {
  return { user_id: u.user_id, role: u.role, name: u.name, email: u.email, phone: u.phone, permissions: permissionsFor(u.role) };
}

function validateConfig(key: string, value: unknown): string | null {
  const def = registryKeys[key];
  if (!def) return 'unknown key';
  const typeOk = def.type === 'integer' ? Number.isInteger(value) : def.type === 'number' ? typeof value === 'number' : def.type === 'boolean' ? typeof value === 'boolean' : def.type === 'string' ? typeof value === 'string' : def.type === 'array' ? Array.isArray(value) : def.type === 'object' ? typeof value === 'object' && value !== null && !Array.isArray(value) : true;
  if (!typeOk) return `value must be ${def.type}`;
  if (typeof value === 'number') {
    if (def.min != null && value < def.min) return `value must be at least ${def.min}`;
    if (def.max != null && value > def.max) return `value must be at most ${def.max}`;
  }
  return null;
}

/**
 * Mock stand-in for the backend auto-close job (D-036): a ticket still awaiting the customer's review after
 * review_due_at is closed with the flag "customer_response_missing". The real backend runs this on a schedule;
 * mock mode runs it before every request.
 */
export function sweepAutoClose(now = Date.now()) {
  const s = db();
  for (const t of s.tickets) {
    if (!['awaiting_review', 'in_review'].includes(t.status)) continue;
    const req = s.events.filter((e) => e.ticket_id === t.ticket_id && e.type === 'signoff_requested').sort((a, b) => b.at.localeCompare(a.at))[0];
    const due = (req?.payload as { review_due_at?: string; wo_id?: string } | undefined)?.review_due_at;
    if (!req || !due || new Date(due).getTime() > now) continue;
    const woId = (req.payload as { wo_id?: string }).wo_id;
    addEvent(t.ticket_id, 'auto_closed', { wo_id: woId ?? null, flag: 'customer_response_missing', review_due_at: due });
    s.exceptions.unshift({ exception_id: nextId('ex'), ticket_id: t.ticket_id, reason: 'Customer response missing: closed automatically after the review window', at: iso() });
    notify('auto_closed', `Ticket ${t.ticket_id} closed automatically: customer response missing.`, 'lead');
    s.audit.unshift({ audit_id: nextId('au'), actor: 'system:auto_close', action: 'ticket.auto_closed', before: { status: t.status } as never, after: { status: 'closed', flag: 'customer_response_missing' } as never, undoable: false, at: iso() });
    if (woId) setStatus(woId, 'closed');
    else {
      t.status = 'closed';
      addEvent(t.ticket_id, 'status_changed', { status: 'closed' });
    }
  }
}

const id = (c: Ctx) => c.params.id;

export const handlers: Record<string, Handler> = {
  // ---- health and auth ----
  'GET /health': () => ({ status: 'ok' }),
  'POST /auth/login': (c) => {
    // Demo accounts: one per role. The role comes from the account, never from the browser (RBAC stays server side).
    const id = String(c.body.email ?? '').trim().toLowerCase();
    const demo = DEMO_ACCOUNTS.find((a) => a.identifier === id);
    if (demo) {
      if (c.body.password !== demo.password) return problem(401, 'Unauthorized', 'Wrong email or password');
      const u = db().users.find((x) => x.role === demo.role);
      return u ? issueToken(u) : problem(401, 'Unauthorized', 'Wrong email or password');
    }
    const user = findUser(c.body.email);
    if (!user || c.body.password !== MOCK_PASSWORD) return problem(401, 'Unauthorized', 'Wrong email or password');
    return issueToken(user);
  },
  // Mock sign-in never asks for a second step; a passkey needs the real server.
  'POST /auth/passkey/options': () => problem(401, 'Unauthorized', 'Passkeys need the real server'),
  'POST /auth/passkey/verify': () => problem(401, 'Unauthorized', 'Passkeys need the real server'),
  'POST /auth/refresh': () => {
    const u = db().refreshUser;
    return u ? issueToken(u) : problem(401, 'Unauthorized', 'No valid refresh cookie');
  },
  'POST /auth/logout': () => {
    db().refreshUser = null;
    return noContent();
  },
  'GET /me': (c) => me(c.user!),
  'POST /auth/dev-login': (c) => {
    const role = String(c.body.role ?? '');
    if (!role) return problem(422, 'Unprocessable Entity', 'role is required', [{ field: 'role', message: 'required' }]);
    const user = db().users.find((u) => u.role === role) ?? { user_id: `u-${role}`, role, name: `Mock ${role}`, email: null, phone: null };
    return issueToken(user);
  },

  // ---- config ----
  'GET /config/runtime': (c) => runtimeConfig(c.db.configValues),
  'GET /admin/config/{key}': (c) => {
    const key = c.params.key;
    if (!registryKeys[key]) return notFound(`Config key ${key}`);
    const stored = db().configValues.get(key);
    return { key, value: stored?.value ?? registryKeys[key].default, version: stored?.version ?? 1, updated_at: stored?.updated_at ?? iso() };
  },
  'PUT /admin/config/{key}': (c) => {
    const key = c.params.key;
    if (!registryKeys[key]) return notFound(`Config key ${key}`);
    const err = validateConfig(key, c.body.value);
    if (err) return problem(422, 'Unprocessable Entity', err, [{ field: 'value', message: err }]);
    const s = db();
    const version = (s.configValues.get(key)?.version ?? 1) + 1;
    const updated_at = iso();
    s.configValues.set(key, { value: c.body.value, version, updated_at });
    s.audit.unshift({ audit_id: nextId('au'), actor: c.user!.user_id, action: `config.update:${key}`, before: null, after: { value: c.body.value } as never, undoable: true, at: updated_at });
    return { key, value: c.body.value, version, updated_at };
  },

  // ---- customer chat ----
  'POST /chat/threads': (c) => {
    const t: S['ChatThread'] = { thread_id: nextId('th'), ticket_id: null, language: c.body.language ?? 'en', created_at: iso() };
    c.db.threads.push(t);
    return created(t);
  },
  'GET /chat/threads/{id}': (c) => {
    const t = c.db.threads.find((x) => x.thread_id === id(c));
    return t ? { ...t, messages: c.db.messages.filter((m) => m.thread_id === t.thread_id) } : notFound('Thread');
  },
  'POST /chat/threads/{id}/messages': (c) => {
    const t = c.db.threads.find((x) => x.thread_id === id(c));
    if (!t) return notFound('Thread');
    if (typeof c.body.text !== 'string' || !c.body.text) return problem(422, 'Unprocessable Entity', 'text is required', [{ field: 'text', message: 'required' }]);
    if (!t.ticket_id) {
      const customer_id = c.user?.customer_id ?? c.db.customers[0]?.customer_id ?? 'c-1';
      const site = c.db.customers.find((x) => x.customer_id === customer_id)?.sites[0]?.site_id;
      const asset_id = (c.db.assets.find((a) => a.site_id === site) ?? c.db.assets[0])?.asset_id ?? 'a-1';
      const ticket: S['Ticket'] = { ticket_id: nextId('t'), customer_id, asset_id, fault_id: null, status: stateNames[0] ?? 'new', priority: 'medium', summary: c.body.text.slice(0, 80), created_at: iso() };
      c.db.tickets.unshift(ticket);
      t.ticket_id = ticket.ticket_id;
    }
    const msg: S['ChatMessage'] = { message_id: nextId('msg'), thread_id: t.thread_id, role: 'user', text: c.body.text, text_en: null, created_at: iso() };
    c.db.messages.push(msg);
    c.db.pendingReplies.set(t.thread_id, c.body.text);
    return accepted(msg);
  },
  'GET /chat/threads/{id}/stream': (c) => {
    const t = c.db.threads.find((x) => x.thread_id === id(c));
    if (!t) return notFound('Thread');
    const asked = c.db.pendingReplies.get(t.thread_id);
    if (asked === undefined) return sse([{ event: 'ping', data: {} }, { event: 'done', data: {} }], STREAM_DELAY_MS);
    c.db.pendingReplies.delete(t.thread_id);
    const reply = `Thank you. I have logged this as ticket ${t.ticket_id}. Our system is now diagnosing the fault and will assign an engineer. You will see live updates here.`;
    const reply_msg: S['ChatMessage'] = { message_id: nextId('msg'), thread_id: t.thread_id, role: 'assistant', text: reply, text_en: null, created_at: iso() };
    c.db.messages.push(reply_msg);
    const ticket = c.db.tickets.find((x) => x.ticket_id === t.ticket_id);
    return sse(
      [
        ...reply.split(' ').map((w, i) => ({ event: 'token' as const, data: { text: (i ? ' ' : '') + w } })),
        ...(c.db.kbChunks[0] ? [{ event: 'citation' as const, data: citationOf(c.db.kbChunks[0]) }] : []),
        { event: 'message', data: reply_msg },
        ...(ticket ? [{ event: 'status' as const, data: { ticket_id: ticket.ticket_id, status: ticket.status } }] : []),
        { event: 'done', data: {} },
      ],
      STREAM_DELAY_MS,
    );
  },
  'GET /customer/tickets': (c) => page(c.db.tickets.filter((t) => t.customer_id === c.user?.customer_id), c.query),

  // ---- tickets ----
  'GET /tickets': (c) => {
    const status = c.query.get('status');
    const priority = c.query.get('priority');
    const slaRisk = c.query.get('sla_risk') === 'true';
    // Mock-only stand-in for the SLA watch: a ticket is at risk when its work order's SLA is under 2 hours away.
    const atRisk = (t: S['Ticket']) => {
      const wo = c.db.workOrders.find((w) => w.ticket_id === t.ticket_id);
      const due = wo ? c.db.packs[wo.wo_id]?.sla_due_at : null;
      return !!due && new Date(due).getTime() - Date.now() < 2 * 3_600_000 && !['closed', 'cancelled'].includes(t.status);
    };
    return page(c.db.tickets.filter((t) => (!status || t.status === status) && (!priority || t.priority === priority) && (!slaRisk || atRisk(t))), c.query);
  },
  'GET /tickets/{id}': (c) => c.db.tickets.find((t) => t.ticket_id === id(c)) ?? notFound('Ticket'),
  'GET /tickets/{id}/timeline': (c) => {
    const t = c.db.tickets.find((x) => x.ticket_id === id(c));
    if (!t) return notFound('Ticket');
    const stored = c.db.events.filter((e) => e.ticket_id === t.ticket_id);
    const events: S['TicketEvent'][] = stored.some((e) => e.type === 'created') ? [] : [{ event_id: `ev-${t.ticket_id}-1`, ticket_id: t.ticket_id, type: 'created', payload: {}, at: t.created_at }];
    if (!stored.length && t.status !== stateNames[0]) events.push({ event_id: `ev-${t.ticket_id}-2`, ticket_id: t.ticket_id, type: 'status_changed', payload: { status: t.status } as never, at: t.created_at });
    events.push(...stored);
    events.sort((a, b) => a.at.localeCompare(b.at));
    return page(events, c.query);
  },
  'POST /tickets/{id}/feedback': (c) => {
    const t = c.db.tickets.find((x) => x.ticket_id === id(c));
    if (!t) return notFound('Ticket');
    const r = c.body.rating;
    if (!Number.isInteger(r) || r < 1 || r > 5) return problem(422, 'Unprocessable Entity', 'rating must be 1 to 5', [{ field: 'rating', message: 'must be 1 to 5' }]);
    const fb = { rating: r, ...(c.body.comment ? { comment: c.body.comment } : {}) };
    c.db.feedback.set(id(c), fb);
    addEvent(id(c), 'feedback', fb);
    return created(fb);
  },

  // ---- approvals ----
  'GET /approvals': (c) => {
    const status = c.query.get('status');
    return page(c.db.approvals.filter((a) => !status || a.status === status), c.query);
  },
  'POST /copilot/actions/{id}/confirm': (c) => ({ proposal_id: id(c), tool: 'open_finish', label: 'Finish the job', status: 'confirmed' }),
  'POST /tickets/{id}/dispatch': (c) => {
    const t = c.db.tickets.find((x) => x.ticket_id === id(c));
    if (!t) return notFound('Ticket');
    if (t.status !== 'escalated') return problem(409, 'Conflict', 'Only an escalated ticket can be sent to an engineer this way');
    t.status = 'offered';
    return t;
  },
  'POST /approvals/{id}/decide': (c) => {
    const a = c.db.approvals.find((x) => x.approval_id === id(c));
    if (!a) return notFound('Approval');
    if (!['approve', 'reject', 'hold'].includes(String(c.body.decision))) return problem(422, 'Unprocessable Entity', 'decision must be approve, reject or hold');
    if (a.status !== 'pending') return problem(409, 'Conflict', 'Approval already decided');
    if (c.body.decision === 'reject' && !String(c.body.note ?? '').trim()) return problem(422, 'Unprocessable Entity', 'A note is required to reject', [{ field: 'note', message: 'required' }]);
    if (c.body.decision === 'hold') return a;
    a.status = c.body.decision === 'approve' ? 'approved' : 'rejected';
    const t = c.db.tickets.find((x) => x.ticket_id === a.ticket_id);
    if (t && a.kind === 'cost' && t.status === 'awaiting_approval') {
      t.status = c.body.decision === 'approve' ? 'approved' : 'cancelled';
      addEvent(t.ticket_id, 'status_changed', { status: t.status });
    }
    addEvent(a.ticket_id, `approval_${a.status}`, { approval_id: a.approval_id, note: c.body.note ?? null, by: c.user?.name });
    c.db.audit.unshift({ audit_id: nextId('au'), actor: c.user!.user_id, action: `approval.${c.body.decision}`, before: { status: 'pending' } as never, after: { status: a.status, approval_id: a.approval_id } as never, undoable: true, at: iso() });
    return a;
  },

  // ---- engineer ----
  'GET /engineer/jobs': (c) => page(c.db.workOrders.filter((w) => w.engineer_id === c.user?.user_id), c.query),
  'GET /engineer/profile': (c) => json({ engineer_id: c.user?.user_id ?? '', name: c.user?.name ?? 'Engineer', certifications: [], products: [], open_jobs: 0 }),
  'GET /tool-gateway/context': (c) => json({ role: c.user?.role ?? '', tools: [] }),
  'POST /tool-gateway/execute': () => problem(422, 'Tools need the real backend'),
  'GET /tickets/{id}/seen-before': () => json({ times: 0, past_repairs: [], worked: [], failed: [], already_tried: [] }),
  'GET /lead/reports/weekly': () => json({ since: iso(), tickets_raised: 0, tickets_closed: 0, sent_to_lead: 0, cases_learned: 0, cases_withdrawn: 0, suggestions_made: 0, ai_cost: 0 }),
  'POST /jobs/{id}/verify-asset': () => json({ matched: true }),
  'GET /chat/latest': () => json({ thread_id: null }),
  'GET /learning/cases': () => json({ items: [] }),
  'GET /lead/analytics': () => json({ chats_started: 0, chats_with_ticket: 0, drop_offs: [], minutes_to_ticket: null, ratings_by_week: [], fast_path_hits: 0, shadow_disagreement: null, cases: 0, duplicates_linked: 0, repeat_faults: 0, proof_flags: 0, evaluation: null }),
  'GET /customer/assets': () => json({ items: [] }),
  // Mock mode keeps no roster: every day is the default shift.
  'GET /engineers/{id}/availability': (c) => json(mockAvailability(c.user?.user_id ?? '')),
  'PUT /engineers/{id}/availability': (c) => json(mockAvailability(c.user?.user_id ?? '')),
  'GET /engineer/jobs/{id}/visit-pack': (c) => {
    const wo = c.db.workOrders.find((w) => w.wo_id === id(c));
    if (!wo) return notFound('Work order');
    const pack: S['VisitPack'] = {
      wo_id: wo.wo_id,
      procedure: c.db.kbChunks.map(citationOf),
      parts: (c.db.packs[wo.wo_id]?.parts ?? []) as never[],
      tools: c.db.packs[wo.wo_id]?.tools ?? [],
      est_hours: wo.est_hours ?? 0,
      priority: c.db.tickets.find((t) => t.ticket_id === wo.ticket_id)?.priority,
      sla_due_at: c.db.packs[wo.wo_id]?.sla_due_at ?? null,
    };
    return pack;
  },
  'POST /engineer/offers/{id}/accept': (c) => {
    const o = c.db.offers.find((x) => x.offer_id === id(c));
    if (!o) return notFound('Offer');
    o.status = 'accepted';
    return o;
  },
  'POST /engineer/offers/{id}/reject': (c) => {
    const o = c.db.offers.find((x) => x.offer_id === id(c));
    if (!o) return notFound('Offer');
    o.status = 'rejected';
    return o;
  },
  'GET /engineer/decline-categories': () => ({ categories: ['busy', 'too far', 'not my skill', 'on leave or unwell', 'parts not available', 'other'] }),
  'GET /engineer/calendar': () => ({ days: [], unscheduled: [] }),
  'GET /chat/threads': (c) => page([], c.query),
  'GET /engineer/hold-categories': () => ({ categories: ['waiting for a part', 'waiting for customer access', 'safety concern', 'waiting for another team', 'other'] }),
  'POST /engineer/jobs/{id}/hold': (c) => {
    const wo = c.db.workOrders.find((w) => w.wo_id === id(c));
    if (!wo) return notFound('Work order');
    wo.status = 'on_hold';
    return wo;
  },
  'POST /engineer/jobs/{id}/resume': (c) => {
    const wo = c.db.workOrders.find((w) => w.wo_id === id(c));
    if (!wo) return notFound('Work order');
    wo.status = 'in_progress';
    return wo;
  },
  'POST /engineer/jobs/{id}/hand-back': (c) => {
    const wo = c.db.workOrders.find((w) => w.wo_id === id(c));
    return wo ?? notFound('Work order');
  },
  'GET /lead/reassignments': (c) => page([], c.query),
  'GET /lead/tickets/{id}/engineers': () => ({ items: [] }),
  'POST /lead/tickets/{id}/reassign': (c) => c.db.offers[0] ?? notFound('Offer'),
  'POST /engineer/jobs/{id}/start': (c) => {
    const wo = c.db.workOrders.find((w) => w.wo_id === id(c));
    if (!wo) return notFound('Work order');
    setStatus(wo.wo_id, 'in_progress');
    addEvent(wo.ticket_id, 'visit_started', { wo_id: wo.wo_id });
    return wo;
  },

  // ---- copilot ----
  'POST /copilot/sessions': (c) => {
    const s: S['CopilotSession'] = { session_id: nextId('cs'), wo_id: c.body.wo_id ?? null, created_at: iso() };
    c.db.copilotSessions.push(s);
    return created(s);
  },
  'POST /copilot/sessions/{id}/messages': (c) => {
    const s = c.db.copilotSessions.find((x) => x.session_id === id(c));
    if (!s) return notFound('Session');
    if (typeof c.body.text !== 'string' || !c.body.text) return problem(422, 'Unprocessable Entity', 'text is required', [{ field: 'text', message: 'required' }]);
    c.db.copilotPending.set(s.session_id, c.body.text);
    c.db.copilotQuestion.set(s.session_id, c.body.text);
    const m: S['CopilotMessage'] = { message_id: nextId('cm'), session_id: s.session_id, role: 'user', text: c.body.text };
    return accepted(m);
  },
  'GET /copilot/sessions/{id}/stream': (c) => {
    const s = c.db.copilotSessions.find((x) => x.session_id === id(c));
    if (!s) return notFound('Session');
    if (!c.db.copilotPending.delete(s.session_id)) return sse([{ event: 'ping', data: {} }, { event: 'done', data: {} }], STREAM_DELAY_MS);
    // Mock-only retrieval: a chunk is "found" when it shares a meaningful word with the question.
    const words = (c.db.copilotQuestion.get(s.session_id) ?? '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    const chunk = c.db.kbChunks.find((k) => words.some((w) => `${k.title} ${k.text}`.toLowerCase().includes(w)));
    const text = chunk
      ? `Mock answer based on ${chunk.title} [S1]: ${chunk.text}`
      : 'No reliable source was found in the documents you are allowed to see. Please escalate to your service lead or check the manual directly.';
    const msg: S['CopilotMessage'] = { message_id: nextId('cm'), session_id: s.session_id, role: 'assistant', text, citations: chunk ? [citationOf(chunk)] : [], safety_verbatim: chunk?.doc_type === 'sop' };
    return sse(
      [
        ...text.split(' ').map((w, i) => ({ event: 'token' as const, data: { text: (i ? ' ' : '') + w } })),
        ...(chunk ? [{ event: 'citation' as const, data: citationOf(chunk) }] : []),
        { event: 'message', data: msg },
        { event: 'done', data: {} },
      ],
      STREAM_DELAY_MS,
    );
  },

  // ---- finish ----
  'POST /jobs/{id}/notes': (c) => created({ text: c.body.text ?? '', ...(c.body.upload_ids ? { upload_ids: c.body.upload_ids } : {}) }),
  'POST /jobs/{id}/draft-log': (c) => {
    const wo = c.db.workOrders.find((w) => w.wo_id === id(c));
    if (!wo) return notFound('Work order');
    const fault = c.db.faults.find((f) => f.fault_id === c.db.tickets.find((t) => t.ticket_id === wo.ticket_id)?.fault_id);
    const rc = fault?.root_causes[0];
    const log: S['DraftLog'] = { summary: rc ? rc.typical_fix : 'Mock draft summary', root_cause_id: rc?.root_cause_id ?? null, parts_used: [], hours: rc?.typical_hours ?? wo.est_hours ?? 0 };
    return log;
  },
  'POST /jobs/{id}/confirm-log': (c) => {
    if (typeof c.body.summary !== 'string') return problem(422, 'Unprocessable Entity', 'summary is required', [{ field: 'summary', message: 'required' }]);
    const { wo } = ticketOfWo(id(c));
    c.db.confirmedLogs.set(id(c), c.body as S['DraftLog']);
    if (wo) addEvent(wo.ticket_id, 'visit_log_confirmed', { wo_id: wo.wo_id, summary: c.body.summary });
    return c.body;
  },
  'POST /jobs/{id}/request-review': (c) => {
    const { wo, ticket } = ticketOfWo(id(c));
    if (!wo) return notFound('Work order');
    // Same rule as the backend (FSA-192/204): no sign-off request without a confirmed visit log.
    const log = c.db.confirmedLogs.get(wo.wo_id);
    if (!log) return problem(409, 'Conflict', 'Confirm the visit log before requesting customer sign-off');
    setStatus(wo.wo_id, 'awaiting_review');
    // D-036: no code, no email. The customer gets an in-app notification (pushed over SSE) to review, rate and close.
    // With no review by deadline_at the backend closes the ticket with the flag "customer_response_missing".
    const review_due_at = iso(MOCK_REVIEW_WINDOW_MS);
    if (ticket) {
      addEvent(ticket.ticket_id, 'signoff_requested', { wo_id: wo.wo_id, review_due_at, engineer_name: c.user?.name, parts_used: log.parts_used ?? [], summary: log.summary });
      notify('review.requested', `Your engineer has finished the job on ticket ${ticket.ticket_id}. Please review, rate and close it. If we don't hear from you within 48 hours it closes automatically.`, 'customer');
      notify('job_done', `Job finished on ticket ${ticket.ticket_id}. Waiting for the customer's review (auto-closes in 48 hours).`, 'lead');
      audit(c, 'workorder.signoff_requested', { status: 'in_progress' }, { status: 'awaiting_review', wo_id: wo.wo_id, review_due_at });
    }
    return accepted({ accepted: true, deadline_at: review_due_at });
  },
  'POST /jobs/{id}/review': (c) => {
    const { wo, ticket } = ticketOfWo(id(c));
    if (!wo || !ticket) return notFound('Work order');
    const { stars, text, fixed } = c.body;
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return problem(422, 'Unprocessable Entity', 'stars must be 1 to 5');
    const before = wo.status;
    if (fixed) {
      const fb = { rating: stars, ...(text ? { comment: text } : {}) };
      c.db.feedback.set(ticket.ticket_id, fb);
      addEvent(ticket.ticket_id, 'customer_closed', { wo_id: wo.wo_id, ...fb, by: c.user?.name });
      notify('ticket_done', `Customer reviewed and closed ticket ${ticket.ticket_id}: rated ${stars}/5.`, 'lead');
      audit(c, 'ticket.customer_closed', { status: before }, { status: 'closed', rating: stars, wo_id: wo.wo_id });
      setStatus(wo.wo_id, 'closed');
    } else {
      addEvent(ticket.ticket_id, 'customer_not_satisfied', { wo_id: wo.wo_id, reason: text });
      c.db.exceptions.unshift({ exception_id: nextId('ex'), ticket_id: ticket.ticket_id, reason: `Customer not satisfied: ${text}`, at: iso() });
      notify('escalation', `Customer reported the fix didn't work on ticket ${ticket.ticket_id}. The job stays open.`, 'lead');
      setStatus(wo.wo_id, 'in_progress');
      audit(c, 'workorder.customer_fix_failed', { status: before }, { status: 'in_progress', reason: text });
    }
    return wo;
  },
  'GET /admin/jobs': (c) => page([], c.query),
  'GET /admin/jobs/{id}': () => notFound('Job'),
  'POST /webhooks/ticket-created': () => accepted({}),
  'GET /kb/ingestion-runs': (c) => page([], c.query),
  'POST /kb/uploads': () => problem(422, 'Unprocessable Entity', 'the mock has no file store'),
  'POST /kb/ingestion-runs/{run_id}/retry': () => notFound('Ingestion run'),
  'DELETE /kb/documents/{doc_id}': () => notFound('Document'),
  'POST /kb/documents/{doc_id}/restore': () => notFound('Document'),
  'POST /notifications': (c) => {
    if (!c.body.user_id || !c.body.kind || !c.body.text) return problem(422, 'Unprocessable Entity', 'user_id, kind and text are required');
    const n: S['Notification'] = { notification_id: nextId('n'), user_id: c.body.user_id, kind: c.body.kind, text: c.body.text, read: false, created_at: iso() };
    c.db.notifications.unshift(n);
    return created(n);
  },
  'POST /notifications/{id}/read': (c) => {
    const n = c.db.notifications.find((x) => x.notification_id === id(c));
    if (!n) return notFound('Notification');
    n.read = true;
    return n;
  },

  'POST /jobs/{id}/fix-failed': (c) => {
    if (typeof c.body.reason !== 'string') return problem(422, 'Unprocessable Entity', 'reason is required', [{ field: 'reason', message: 'required' }]);
    const { wo, ticket } = ticketOfWo(id(c));
    if (ticket && wo) {
      const byCustomer = c.user?.role === 'customer';
      addEvent(ticket.ticket_id, byCustomer ? 'customer_not_satisfied' : 'fix_failed', { wo_id: wo.wo_id, reason: c.body.reason, actual_fix: c.body.actual_fix ?? null });
      c.db.exceptions.unshift({ exception_id: nextId('ex'), ticket_id: ticket.ticket_id, reason: `${byCustomer ? 'Customer not satisfied' : 'Fix did not work'}: ${c.body.reason}`, at: iso() });
      notify('escalation', `${byCustomer ? "Customer reported the fix didn't work on" : 'Fix did not work on'} ticket ${ticket.ticket_id}. The job stays open.`, 'lead');
      const before = wo.status;
      if (byCustomer && ['awaiting_review', 'in_review'].includes(wo.status)) setStatus(wo.wo_id, 'in_progress');
      audit(c, byCustomer ? 'workorder.customer_fix_failed' : 'workorder.fix_failed', { status: before }, { status: wo.status, reason: c.body.reason });
    }
    return created({ reason: c.body.reason, ...(c.body.actual_fix ? { actual_fix: c.body.actual_fix } : {}) });
  },

  // ---- uploads ----
  'POST /uploads': (c) => {
    if (!c.body.kind || !c.body.content_type) return problem(422, 'Unprocessable Entity', 'kind and content_type are required');
    const u: S['Upload'] = { upload_id: nextId('up'), kind: c.body.kind, status: 'pending', ticket_id: c.body.ticket_id ?? null, caption: null };
    c.db.uploads.push(u);
    return created(u);
  },
  'GET /uploads/{id}': (c) => c.db.uploads.find((u) => u.upload_id === id(c)) ?? notFound('Upload'),
  'GET /uploads/{id}/link': (c) => (c.db.uploads.some((u) => u.upload_id === id(c)) ? { url: `https://mock.invalid/uploads/${id(c)}`, expires_at: iso(10 * 60_000) } : notFound('Upload')),

  // ---- lead ----
  'GET /lead/board': (c) => ({ columns: stateNames.map((status) => ({ status, tickets: c.db.tickets.filter((t) => t.status === status) })) }),
  'GET /lead/metrics': (c) => {
    const closed = c.db.tickets.filter((t) => t.status === 'closed').length;
    return { closed_jobs: closed, first_time_fix_rate: closed ? 1 : null, average_rating: null, ratings: 0, average_hours_to_close: null };
  },
  'GET /lead/exceptions': (c) => page(c.db.exceptions, c.query),
  'GET /audit': (c) => page(c.db.audit, c.query),
  'POST /audit/{id}/undo': (c) => {
    const a = c.db.audit.find((x) => x.audit_id === id(c));
    if (!a) return notFound('Audit entry');
    if (!a.undoable) return problem(409, 'Conflict', 'This change was already undone or changed since. Reload and try again.');
    a.undoable = false;
    const undo: S['AuditEntry'] = { audit_id: nextId('au'), actor: c.user!.user_id, action: `undo:${a.action}`, before: a.after ?? null, after: a.before ?? null, undoable: false, at: iso() };
    c.db.audit.unshift(undo);
    return undo;
  },
  'GET /learning/approvals': () => json({ items: [] }),
  'GET /learning/overview': (c) => {
    const funnel: Record<string, number> = { stale: 0, lessons_waiting: 0, lessons_active: 0 };
    for (const k of c.db.cases) funnel[k.status] = (funnel[k.status] ?? 0) + 1;
    return {
      funnel,
      cases: [],
      fast_path: { enabled: true, disagreement: [], window_days: 7, failure_limit: 0.5, followed: 0, failed: 0, failure_rate: 0, last_switched_off: null },
      answers_by_tier: {},
      suggestions: { threshold: { current: 0.92, suggested: null, based_on: 0, why: 'Needs at least two fixes you approved.' }, duplicates: [] },
      generated_at: iso(),
    };
  },
  'POST /learning/approvals/{id}/decide': () => problem(404, 'Nothing is waiting in mock mode'),
  'GET /learning/report': (c) => {
    const counts: Record<string, number> = {};
    for (const k of c.db.cases) counts[k.status] = (counts[k.status] ?? 0) + 1;
    return { counts, generated_at: iso() };
  },

  // ---- admin ----
  'GET /admin/users': (c) => page(c.db.users.map(me), c.query),
  'POST /admin/users': (c) => {
    if (!c.body.name || !c.body.role) return problem(422, 'Unprocessable Entity', 'name and role are required');
    const u: MockUser = { user_id: nextId('u'), role: c.body.role, name: c.body.name, email: c.body.email ?? null, phone: c.body.phone ?? null };
    c.db.users.push(u);
    return created(me(u));
  },
  'PUT /admin/users/{id}': (c) => {
    const u = c.db.users.find((x) => x.user_id === id(c));
    if (!u) return notFound('User');
    Object.assign(u, { name: c.body.name ?? u.name, role: c.body.role ?? u.role, email: c.body.email ?? u.email, phone: c.body.phone ?? u.phone });
    return me(u);
  },
  'GET /admin/certifications': (c) => page(c.db.certifications, c.query),
  'POST /admin/certifications': (c) => {
    if (!c.body.engineer_id || !c.body.model_id || !c.body.expires_on) return problem(422, 'Unprocessable Entity', 'engineer_id, model_id and expires_on are required');
    const cert: S['Certification'] = { cert_id: nextId('cert'), engineer_id: c.body.engineer_id, model_id: c.body.model_id, expires_on: c.body.expires_on };
    c.db.certifications.push(cert);
    return created(cert);
  },
  'PUT /admin/certifications/{id}': (c) => {
    const x = c.db.certifications.find((k) => k.cert_id === id(c));
    if (!x) return notFound('Certification');
    Object.assign(x, c.body, { cert_id: x.cert_id });
    return x;
  },
  'GET /admin/contacts': (c) => page(c.db.contacts, c.query),
  'POST /admin/contacts': (c) => {
    if (!c.body.name || !c.body.customer_id) return problem(422, 'Unprocessable Entity', 'name and customer_id are required');
    const ct: S['Contact'] = { contact_id: nextId('ct'), customer_id: c.body.customer_id, name: c.body.name, email: c.body.email ?? '', phone: c.body.phone ?? '', is_signoff: Boolean(c.body.is_signoff) };
    c.db.contacts.push(ct);
    return created(ct);
  },
  'PUT /admin/contacts/{id}': (c) => {
    const x = c.db.contacts.find((k) => k.contact_id === id(c));
    if (!x) return notFound('Contact');
    Object.assign(x, c.body, { contact_id: x.contact_id });
    return x;
  },

  // ---- knowledge base ----
  'GET /kb/documents': (c) => {
    const type = c.query.get('doc_type');
    const docs = new Map<string, S['KbDocument']>();
    for (const k of c.db.kbChunks) if (!docs.has(k.doc_id)) docs.set(k.doc_id, { doc_id: k.doc_id, doc_type: k.doc_type, title: k.title ?? k.doc_id, product_id: k.product_id, version: k.version, status: 'active' });
    return page([...docs.values()].filter((d) => !type || d.doc_type === type), c.query);
  },
  'GET /kb/sections/{chunk_id}': (c) => c.db.kbChunks.find((k) => k.chunk_id === c.params.chunk_id) ?? notFound('Section'),
  'GET /kb/retrieval-logs': (c) => page(c.db.retrievalLogs, c.query),

  // ---- notifications and sync ----
  'GET /notifications': (c) => page(visibleNotifications(c), c.query),
  'GET /notifications/stream': (c) =>
    sse([{ event: 'ping', data: {} }, ...(visibleNotifications(c)[0] ? [{ event: 'notification' as const, data: visibleNotifications(c)[0] }] : []), { event: 'ping', data: {} }], STREAM_DELAY_MS),
  'POST /sync/batch': (c) => {
    if (!Array.isArray(c.body.items)) return problem(422, 'Unprocessable Entity', 'items is required', [{ field: 'items', message: 'required' }]);
    const results = (c.body.items as { op_id: string }[]).map((it) => {
      const dup = c.db.seenOps.has(it.op_id);
      c.db.seenOps.add(it.op_id);
      return { op_id: it.op_id, outcome: dup ? ('duplicate' as const) : ('applied' as const) };
    });
    return { results, server_time: iso() };
  },
};

// ---------------------------------------------------------------------------
const idempotent = new Map<string, { status: number; type: string; text: string }>();

function authorize(op: Operation, request: Request): { user: MockUser | null; error?: Response } {
  if (op.isPublic) return { user: null };
  if (op.usesRefreshCookie) return { user: null };
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  const user = token ? db().sessions.get(token) : undefined;
  if (!user) return { user: null, error: problem(401, 'Unauthorized', 'Missing or invalid access token') };
  if (op.roles.length && !op.roles.includes(user.role)) return { user, error: problem(403, 'Forbidden', `Role ${user.role} may not call ${op.operationId}`) };
  return { user };
}

function resolverFor(op: Operation) {
  return async ({ request, params }: { request: Request; params: Record<string, string | readonly string[] | undefined> }) => {
    const auth = authorize(op, request);
    if (auth.error) return auth.error;

    const raw = await request.clone().text();
    let body: Body = {};
    if (raw) {
      try {
        body = JSON.parse(raw);
      } catch {
        return problem(400, 'Bad Request', 'Body is not valid JSON');
      }
    }

    const idemKey = request.method !== 'GET' ? request.headers.get('Idempotency-Key') : null;
    const replayKey = idemKey ? `${op.key}|${idemKey}|${raw}` : null;
    if (replayKey && idempotent.has(replayKey)) {
      const r = idempotent.get(replayKey)!;
      return new Response(r.text || null, { status: r.status, headers: { 'Content-Type': r.type } });
    }

    const handler = handlers[op.key];
    if (!handler) return problem(501, 'Not Implemented', `No mock for ${op.key}`);
    sweepAutoClose();
    const flatParams = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(Array.isArray(v) ? v[0] : v)]));
    const out = handler({ params: flatParams, query: new URL(request.url).searchParams, body, user: auth.user, db: db() });
    const response = out instanceof Response ? out : json(out);

    if (replayKey && !(response.headers.get('Content-Type') ?? '').includes('event-stream')) {
      idempotent.set(replayKey, { status: response.status, type: response.headers.get('Content-Type') ?? 'application/json', text: await response.clone().text() });
    }
    return response;
  };
}

/** Builds one MSW handler per operation in the contract. */
export function buildHandlers(): RequestHandler[] {
  return operations.map((op) => {
    const path = `*/api/v1${op.path.replace(/\{(\w+)\}/g, ':$1')}`;
    const method = op.method.toLowerCase() as 'get' | 'post' | 'put' | 'patch' | 'delete';
    return http[method](path, resolverFor(op));
  });
}

export function resetIdempotency() {
  idempotent.clear();
}
