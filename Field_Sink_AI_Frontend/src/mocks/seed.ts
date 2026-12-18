// MOCK MODE ONLY — demo seed added on top of contracts/fixtures (which are read-only for M4 and very small).
// None of these records exist in the real backend. Every value is clearly fictional, and every record uses only
// fields that exist in the C1 contract. This file is never imported by application code, only by src/mocks/db.ts.
import type { components } from '../api/generated/schema';

type S = components['schemas'];

const H = 3_600_000;
const at = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();
/** Today at hh:mm local time. */
const today = (h: number, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

export interface MockVisitPackExtra {
  parts: Record<string, unknown>[];
  tools: string[];
  sla_due_at: string | null;
}

export function demoSeed() {
  const tickets: S['Ticket'][] = [
    { ticket_id: 't-101', customer_id: 'c-1', asset_id: 'a-4', fault_id: 'f-02', status: 'assigned', priority: 'critical', summary: 'Pump tripping on high current at start-up', created_at: at(-3 * H) },
    { ticket_id: 't-102', customer_id: 'c-2', asset_id: 'a-5', fault_id: 'f-01', status: 'scheduled', priority: 'medium', summary: 'Chiller compressor noisy during peak load', created_at: at(-20 * H) },
    { ticket_id: 't-103', customer_id: 'c-1', asset_id: 'a-1', fault_id: 'f-03', status: 'awaiting_review', priority: 'high', summary: 'Pressure sensor reading out of range', created_at: at(-28 * H) },
    { ticket_id: 't-104', customer_id: 'c-3', asset_id: 'a-6', fault_id: 'f-04', status: 'closed', priority: 'low', summary: 'Seal weeping at pump coupling', created_at: at(-72 * H) },
    { ticket_id: 't-105', customer_id: 'c-3', asset_id: 'a-3', fault_id: null, status: 'assigned', priority: 'high', summary: 'Chiller alarm E02 after filter change', created_at: at(-5 * H) },
    { ticket_id: 't-106', customer_id: 'c-2', asset_id: 'a-2', fault_id: 'f-06', status: 'awaiting_approval', priority: 'high', summary: 'Pump motor replacement requested after burn-out', created_at: at(-6 * H) },
    { ticket_id: 't-107', customer_id: 'c-1', asset_id: 'a-1', fault_id: null, status: 'triaged', priority: 'medium', summary: 'Intermittent cooling loss overnight', created_at: at(-1.5 * H) },
    { ticket_id: 't-108', customer_id: 'c-3', asset_id: 'a-3', fault_id: 'f-02', status: 'escalated', priority: 'critical', summary: 'Repeat failure: condenser blocked again', created_at: at(-30 * H) },
    { ticket_id: 't-109', customer_id: 'c-2', asset_id: 'a-5', fault_id: 'f-01', status: 'awaiting_approval', priority: 'medium', summary: 'Compressor overhaul quote needed', created_at: at(-9 * H) },
  ];

  const workOrders: S['WorkOrder'][] = [
    { wo_id: 'wo-101', ticket_id: 't-101', engineer_id: 'e-1', status: 'assigned', est_cost: 18450, est_hours: 1.5, scheduled_at: today(15, 30) },
    { wo_id: 'wo-102', ticket_id: 't-102', engineer_id: 'e-1', status: 'scheduled', est_cost: 32600, est_hours: 3, scheduled_at: at(26 * H) },
    { wo_id: 'wo-103', ticket_id: 't-103', engineer_id: 'e-1', status: 'awaiting_review', est_cost: 9200, est_hours: 1, scheduled_at: at(-22 * H) },
    { wo_id: 'wo-104', ticket_id: 't-104', engineer_id: 'e-1', status: 'closed', est_cost: 6400, est_hours: 1, scheduled_at: at(-60 * H) },
    { wo_id: 'wo-105', ticket_id: 't-105', engineer_id: 'e-1', status: 'assigned', est_cost: 12800, est_hours: 2, scheduled_at: at(50 * H) },
    { wo_id: 'wo-108', ticket_id: 't-108', engineer_id: 'e-2', status: 'in_progress', est_cost: 14000, est_hours: 2, scheduled_at: at(-2 * H) },
  ];

  const packs: Record<string, MockVisitPackExtra> = {
    'wo-1': {
      parts: [
        { part_no: 'P200-BRG-SET', name: 'Bearing set, P200', qty: 1, depot: 'Depot d-1', in_stock: 4 },
        { part_no: 'P200-SEAL-K', name: 'Mechanical seal kit', qty: 1, depot: 'Depot d-1', in_stock: 2 },
      ],
      tools: ['Bearing puller', 'Torque wrench 10–60 Nm', 'Vibration meter'],
      sla_due_at: at(4.5 * H),
    },
    'wo-101': { parts: [{ part_no: 'P200-CAP-40', name: 'Start capacitor 40 µF', qty: 1, depot: 'Depot d-1', in_stock: 6 }], tools: ['Clamp meter', 'Insulation tester'], sla_due_at: at(1.4 * H) },
    'wo-102': { parts: [{ part_no: 'X100-BRG-CMP', name: 'Compressor bearing set', qty: 1, depot: 'Depot d-1', in_stock: 1 }], tools: ['Bearing puller', 'Refrigerant gauge set'], sla_due_at: at(30 * H) },
    'wo-103': { parts: [{ part_no: 'X100-PS-01', name: 'Pressure sensor', qty: 1, depot: 'Depot d-1', in_stock: 3 }], tools: ['Multimeter'], sla_due_at: at(-2 * H) },
    'wo-104': { parts: [], tools: ['Seal puller'], sla_due_at: null },
    'wo-105': { parts: [], tools: ['Low-pressure washer', 'Fin comb'], sla_due_at: at(52 * H) },
  };

  const approvals: S['Approval'][] = [
    { approval_id: 'ap-101', ticket_id: 't-106', kind: 'cost', status: 'pending', est_cost: 142500, due_at: at(2 * H) },
    { approval_id: 'ap-102', ticket_id: 't-109', kind: 'cost', status: 'pending', est_cost: 68900, due_at: at(7 * H) },
    { approval_id: 'ap-103', ticket_id: 't-104', kind: 'kb_entry', status: 'pending', est_cost: undefined, due_at: at(20 * H) },
  ];

  const audit: S['AuditEntry'][] = [
    { audit_id: 'au-101', actor: 'agent:triage', action: 'work_order.create', before: null, after: { wo_id: 'wo-101', est_cost: 18450 } as never, undoable: true, at: at(-2.8 * H) },
    { audit_id: 'au-102', actor: 'agent:triage', action: 'engineer.assign', before: { engineer_id: null } as never, after: { engineer_id: 'e-1', wo_id: 'wo-101' } as never, undoable: true, at: at(-2.7 * H) },
    { audit_id: 'au-103', actor: 'system:auto_close', action: 'ticket.auto_closed', before: { status: 'awaiting_review' } as never, after: { status: 'closed', wo_id: 'wo-104', flag: 'customer_response_missing' } as never, undoable: false, at: at(-12 * H) },
    { audit_id: 'au-104', actor: 'agent:triage', action: 'approval.create', before: null, after: { approval_id: 'ap-101', est_cost: 142500 } as never, undoable: false, at: at(-5.5 * H) },
  ];

  const exceptions: S['ExceptionItem'][] = [
    { exception_id: 'ex-101', ticket_id: 't-108', reason: 'Unsafe request refused: engineer asked how to bypass the condenser pressure interlock', at: at(-1 * H) },
    { exception_id: 'ex-102', ticket_id: 't-107', reason: 'Low diagnosis confidence: needs review before a work order is raised', at: at(-1.2 * H) },
    { exception_id: 'ex-103', ticket_id: 't-103', reason: 'SLA at risk: response time passes in under 2 hours', at: at(-0.5 * H) },
    { exception_id: 'ex-104', ticket_id: 't-104', reason: 'Customer response missing: closed automatically after the review window', at: at(-12 * H) },
  ];

  const retrievalLogs: S['RetrievalLog'][] = [
    { log_id: 'rl-101', query: 'P200 bearing noise after replacement', tier: 'hybrid', hits: 4, latency_ms: 412, at: at(-0.7 * H) },
    { log_id: 'rl-102', query: 'X100 E02 condenser cleaning procedure', tier: 'fast_path', hits: 1, latency_ms: 38, at: at(-2 * H) },
    { log_id: 'rl-103', query: 'lock-out before opening panel', tier: 'hybrid', hits: 2, latency_ms: 380, at: at(-3.2 * H) },
  ];

  // for_role is mock-only (the real backend stores notifications per user); handlers.ts filters on it.
  const notifications = [
    { notification_id: 'n-101', kind: 'assignment', text: 'New job wo-101 assigned: pump tripping at start-up (critical).', read: false, created_at: at(-2.6 * H), for_role: 'engineer' },
    { notification_id: 'n-102', kind: 'approval_needed', text: 'Approval needed: pump motor replacement for t-106.', read: false, created_at: at(-5.5 * H), for_role: 'lead' },
    { notification_id: 'n-103', kind: 'review.requested', text: "Your engineer has finished the job on ticket t-103. Please review, rate and close it. If we don't hear from you within 48 hours it closes automatically.", read: false, created_at: at(-20 * H), for_role: 'customer' },
    { notification_id: 'n-104', kind: 'auto_closed', text: 'Ticket t-104 closed automatically: customer response missing.', read: false, created_at: at(-12 * H), for_role: 'lead' },
  ] as unknown as S['Notification'][];

  const events: S['TicketEvent'][] = [
    ev('t-101', 'created', { summary: 'Pump tripping on high current at start-up' }, -3 * H),
    ev('t-101', 'triaged', { priority: 'critical', fault_id: 'f-02' }, -2.9 * H),
    ev('t-101', 'work_order_created', { wo_id: 'wo-101' }, -2.8 * H),
    ev('t-101', 'engineer_assigned', { wo_id: 'wo-101', engineer: 'Placeholder Engineer 1' }, -2.7 * H),
    ev('t-103', 'created', {}, -28 * H),
    ev('t-103', 'triaged', { priority: 'high' }, -27.5 * H),
    ev('t-103', 'engineer_assigned', { wo_id: 'wo-103', engineer: 'Placeholder Engineer 1' }, -26 * H),
    ev('t-103', 'visit_started', { wo_id: 'wo-103' }, -22 * H),
    ev('t-103', 'visit_log_confirmed', { wo_id: 'wo-103', summary: 'Replaced the pressure sensor and recalibrated. Readings back in range.' }, -20.5 * H),
    ev(
      't-103',
      'signoff_requested',
      { wo_id: 'wo-103', review_due_at: at(28 * H), engineer_name: 'Placeholder Engineer 1', parts_used: [{ name: 'Pressure sensor', qty: 1 }], summary: 'Replaced the pressure sensor and recalibrated. Readings back in range.' },
      -20 * H,
    ),
    ev('t-104', 'created', {}, -72 * H),
    ev('t-104', 'visit_log_confirmed', { wo_id: 'wo-104', summary: 'Replaced the coupling seal and re-aligned the pump.' }, -60.5 * H),
    ev('t-104', 'signoff_requested', { wo_id: 'wo-104', review_due_at: at(-12 * H), engineer_name: 'Placeholder Engineer 1', parts_used: [{ name: 'Coupling seal', qty: 1 }], summary: 'Replaced the coupling seal and re-aligned the pump.' }, -60 * H),
    // D-036: no customer response within 48 h, so the backend auto-close job closed it with a flag.
    ev('t-104', 'auto_closed', { wo_id: 'wo-104', flag: 'customer_response_missing', review_due_at: at(-12 * H) }, -12 * H),
    ev('t-104', 'status_changed', { status: 'closed' }, -12 * H),
    ev('t-106', 'created', {}, -6 * H),
    ev('t-106', 'triaged', { priority: 'high' }, -5.8 * H),
    ev('t-106', 'approval_requested', { approval_id: 'ap-101', est_cost: 142500 }, -5.5 * H),
  ];

  return { tickets, workOrders, packs, approvals, audit, exceptions, retrievalLogs, notifications, events };
}

let n = 0;
function ev(ticket_id: string, type: string, payload: Record<string, unknown>, offsetMs: number): S['TicketEvent'] {
  return { event_id: `ev-seed-${++n}`, ticket_id, type, payload: payload as never, at: at(offsetMs) };
}
