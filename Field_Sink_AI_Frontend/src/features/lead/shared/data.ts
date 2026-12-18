/**
 * Service Lead data helpers. Every call goes through the typed client (src/api/client.ts).
 * Lists in C1 are cursor-paged; `allPages` follows the cursor with a page guard.
 */
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';

type S = components['schemas'];
export type Ticket = S['Ticket'];
export type Approval = S['Approval'];
export type AuditEntry = S['AuditEntry'];
export type ExceptionItem = S['ExceptionItem'];

interface Paged<T> {
  items: T[];
  next_cursor?: string | null;
}

export async function allPages<T>(fetchPage: (cursor?: string) => Promise<Paged<T>>, maxPages = 10): Promise<T[]> {
  const out: T[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < maxPages; i++) {
    const page = await fetchPage(cursor);
    out.push(...page.items);
    if (!page.next_cursor) break;
    cursor = page.next_cursor;
  }
  return out;
}

const q = (cursor?: string) => ({ limit: 100, ...(cursor ? { cursor } : {}) });

export const listTickets = (filter: { status?: string; priority?: string; sla_risk?: boolean } = {}) =>
  allPages((c) => api.GET('/tickets', { params: { query: { ...q(c), ...filter } } }).then(unwrap));
export const listApprovals = (status?: string) => allPages((c) => api.GET('/approvals', { params: { query: { ...q(c), ...(status ? { status } : {}) } } }).then(unwrap));
export const listExceptions = () => allPages((c) => api.GET('/lead/exceptions', { params: { query: q(c) } }).then(unwrap));
export const listAudit = (maxPages = 3) => allPages((c) => api.GET('/audit', { params: { query: q(c) } }).then(unwrap), maxPages);

/** Ticket lookup for rows that only carry a ticket_id (approvals, exceptions). Missing tickets map to null. */
export async function ticketsById(ids: string[]): Promise<Map<string, Ticket | null>> {
  const unique = [...new Set(ids)];
  const pairs = await Promise.all(unique.map(async (id) => [id, (await api.GET('/tickets/{id}', { params: { path: { id } } })).data ?? null] as const));
  return new Map(pairs);
}

/** "Unsafe request refused: …" → { label: "Unsafe request refused", detail: "…" }. Display only. */
export function splitReason(reason: string): { label: string; detail: string } {
  const i = reason.indexOf(':');
  if (i > 0 && i < 48) {
    const detail = reason.slice(i + 1).trim();
    return { label: reason.slice(0, i).trim(), detail: detail.charAt(0).toUpperCase() + detail.slice(1) };
  }
  return { label: 'Exception', detail: reason };
}

export function reasonTone(label: string): 'danger' | 'warning' | 'info' | 'violet' {
  const l = label.toLowerCase();
  if (l.includes('unsafe') || l.includes('safety') || l.includes('not satisfied') || l.includes('fix did not')) return 'danger';
  if (l.includes('sla') || l.includes('late') || l.includes('overdue') || l.includes('response missing')) return 'warning';
  if (l.includes('confidence') || l.includes('review')) return 'violet';
  return 'info';
}
