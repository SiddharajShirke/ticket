/**
 * Engineer data access (FSA-202, FSA-660). Every call goes through the typed client (src/api/client.ts).
 * Contract gaps handled here (documented in README §13):
 *  - WorkOrder has no priority, SLA or summary, so each job also loads its Ticket (GET /tickets/{id}).
 *  - The SLA due time exists only on the VisitPack, so open jobs also load their visit pack.
 *  - There is no GET /engineer/jobs/{id}: one job is found in GET /engineer/jobs.
 */
import { api } from '../../api/client';
import type { components } from '../../api/generated/schema';
import { unwrap } from '../../api/unwrap';
import { cached, type Cached } from '../../lib/offline/cache';
import { isSameDay } from '../../lib/format';
import { stageOf } from '../../lib/status';

type S = components['schemas'];
export type WorkOrder = S['WorkOrder'];
export type Ticket = S['Ticket'];
export type VisitPack = S['VisitPack'];

export interface JobRow {
  wo: WorkOrder;
  ticket: Ticket | null;
  pack: VisitPack | null;
}

async function fetchJobs(): Promise<WorkOrder[]> {
  const out: WorkOrder[] = [];
  let cursor: string | undefined;
  // Follow the cursor (contract: every list is paged). Stops after 5 pages as a guard.
  for (let i = 0; i < 5; i++) {
    const page = unwrap(await api.GET('/engineer/jobs', { params: { query: { limit: 100, ...(cursor ? { cursor } : {}) } } }));
    out.push(...page.items);
    if (!page.next_cursor) break;
    cursor = page.next_cursor;
  }
  return out;
}

const fetchTicket = async (id: string) => (await api.GET('/tickets/{id}', { params: { path: { id } } })).data ?? null;
const fetchPack = async (id: string) => unwrap(await api.GET('/engineer/jobs/{id}/visit-pack', { params: { path: { id } } }));

export function loadMyJobs(): Promise<Cached<JobRow[]>> {
  return cached('engineer:jobs', async () => {
    const jobs = await fetchJobs();
    return Promise.all(
      jobs.map(async (wo) => {
        const [ticket, pack] = await Promise.all([
          fetchTicket(wo.ticket_id),
          stageOf(wo.status) === 'done' || stageOf(wo.status) === 'cancelled' ? Promise.resolve(null) : fetchPack(wo.wo_id).catch(() => null),
        ]);
        return { wo, ticket, pack };
      }),
    );
  });
}

export interface JobDetailData {
  wo: WorkOrder;
  ticket: Ticket | null;
  pack: VisitPack;
}

export function loadJob(id: string): Promise<Cached<JobDetailData>> {
  return cached(`engineer:job:${id}`, async () => {
    const [jobs, pack] = await Promise.all([fetchJobs(), fetchPack(id)]);
    const wo = jobs.find((j) => j.wo_id === id);
    if (!wo) throw new Error('This job is not assigned to you.');
    return { wo, ticket: await fetchTicket(wo.ticket_id), pack };
  });
}

export type Bucket = 'today' | 'upcoming' | 'done';

/**
 * Today / Upcoming / Done (artefact tabs). Rules, all based on API fields:
 *  - Done: work finished from the engineer's side: awaiting customer sign-off, completed, closed, cancelled.
 *  - Today: in progress, or to-do with a visit scheduled today (or already past).
 *  - Upcoming: to-do with a later visit, or not scheduled yet.
 */
export function bucketOf(wo: WorkOrder, now = Date.now()): Bucket {
  const stage = stageOf(wo.status);
  if (stage === 'review' || stage === 'done' || stage === 'cancelled') return 'done';
  if (stage === 'active') return 'today';
  if (wo.scheduled_at && (isSameDay(wo.scheduled_at, now) || new Date(wo.scheduled_at).getTime() < now)) return 'today';
  return 'upcoming';
}

/** Parts are free-form objects in C1 (VisitPack.parts: object[]). Read the common field names, never invent values. */
export function partInfo(p: Record<string, unknown>) {
  const name = (p.name ?? p.part_name ?? p.description ?? p.part_no ?? p.part_id ?? p.sku) as string | undefined;
  const code = (p.part_no ?? p.part_id ?? p.sku) as string | undefined;
  const qty = (p.qty ?? p.quantity) as number | undefined;
  const stock = (p.in_stock ?? p.stock) as number | undefined;
  const depot = (p.depot ?? p.depot_id) as string | undefined;
  return { name: name ?? JSON.stringify(p), code: code && code !== name ? code : undefined, qty, stock, depot };
}
