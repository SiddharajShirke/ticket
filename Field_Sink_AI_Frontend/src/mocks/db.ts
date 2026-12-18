// In-memory state for mock mode. Starts from contracts/fixtures and resets on page reload (or resetState() in tests).
import type { components } from '../api/generated/schema';
import { fixture } from './fixtures';
import { demoSeed } from './seed';

type S = components['schemas'];

export interface MockUser {
  user_id: string;
  role: string;
  name: string;
  email: string | null;
  phone: string | null;
  /** customers only: which customer this contact belongs to */
  customer_id?: string;
}

interface ProductFixture { model_id: string }

export function createState() {
  const contacts = fixture<S['Contact'][]>('contacts');
  const engineers = fixture<S['Engineer'][]>('engineers');
  const customers = fixture<S['Customer'][]>('customers');

  // Customer and engineer identities come from the shared fixtures. Lead and admin have no fixtures, so they are mock-only.
  const users: MockUser[] = [
    ...contacts.map((c) => ({ user_id: c.contact_id, role: 'customer', name: c.name, email: c.email, phone: c.phone, customer_id: c.customer_id })),
    ...engineers.map((e) => ({ user_id: e.engineer_id, role: 'engineer', name: e.name, email: e.email, phone: e.phone })),
    { user_id: 'u-lead', role: 'lead', name: 'Mock Lead', email: 'lead@example.invalid', phone: null },
    { user_id: 'u-admin', role: 'admin', name: 'Mock Admin', email: 'admin@example.invalid', phone: null },
  ];

  // Fixtures first (tests rely on their order), then the mock-only demo seed (src/mocks/seed.ts).
  const seed = demoSeed();
  const tickets = [...fixture<S['Ticket'][]>('tickets'), ...seed.tickets];
  const workOrders = [...fixture<S['WorkOrder'][]>('work_orders'), ...seed.workOrders];
  const now = new Date().toISOString();

  return {
    users,
    contacts,
    engineers,
    customers,
    assets: fixture<S['Asset'][]>('assets'),
    faults: fixture<S['FaultCode'][]>('fault_codes'),
    models: fixture<ProductFixture[]>('product_models'),
    kbChunks: fixture<S['KbChunk'][]>('kb_chunks'),
    cases: fixture<S['ResolvedCase'][]>('resolved_cases'),
    tickets,
    workOrders,
    // Records below are mock-only (no fixture exists for them yet).
    approvals: [{ approval_id: 'ap-1', ticket_id: tickets[0]?.ticket_id ?? 't-1', kind: 'cost', status: 'pending', est_cost: workOrders[0]?.est_cost ?? 0, due_at: null }, ...seed.approvals] as S['Approval'][],
    offers: [{ offer_id: 'of-1', wo_id: workOrders[0]?.wo_id ?? 'wo-1', engineer_id: engineers[0]?.engineer_id ?? 'e-1', status: 'pending', expires_at: null }] as S['Offer'][],
    notifications: [{ notification_id: 'n-1', kind: 'info', text: 'Mock mode is on.', read: false, created_at: now }, ...seed.notifications] as S['Notification'][],
    audit: [{ audit_id: 'au-1', actor: 'u-admin', action: 'config.update', before: null, after: null, undoable: true, at: now }, ...seed.audit] as S['AuditEntry'][],
    exceptions: [...seed.exceptions] as S['ExceptionItem'][],
    retrievalLogs: [...seed.retrievalLogs] as S['RetrievalLog'][],
    events: [...seed.events] as S['TicketEvent'][],
    packs: seed.packs,
    confirmedLogs: new Map<string, S['DraftLog']>(),
    feedback: new Map<string, S['Feedback']>(),
    certifications: engineers.flatMap((e) =>
      e.skills.map((model_id) => ({ cert_id: `cert-${e.engineer_id}-${model_id}`, engineer_id: e.engineer_id, model_id, expires_on: '2027-12-31' })),
    ) as S['Certification'][],
    uploads: [] as S['Upload'][],
    threads: [] as S['ChatThread'][],
    messages: [] as S['ChatMessage'][],
    pendingReplies: new Map<string, string>(),
    copilotSessions: [] as S['CopilotSession'][],
    copilotPending: new Map<string, string>(),
    copilotQuestion: new Map<string, string>(),
    configValues: new Map<string, { value: unknown; version: number; updated_at: string }>(),
    seenOps: new Set<string>(),
    sessions: new Map<string, MockUser>(),
    refreshUser: null as MockUser | null,
    counter: 0,
  };
}

export type State = ReturnType<typeof createState>;

let state = createState();
export const db = () => state;
export const resetState = () => {
  state = createState();
};
export const nextId = (prefix: string) => `${prefix}-${++state.counter}`;
