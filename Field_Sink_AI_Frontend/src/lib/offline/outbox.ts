/**
 * Offline outbox + sync engine (FSA-661, FSA-712).
 *
 * Writes made while offline are queued with a stable op_id and replayed through POST /sync/batch (C1 SyncBatch).
 * - Connectivity detection: flushes on the browser "online" event and on a timer.
 * - Exponential backoff with jitter between failed attempts.
 * - Failure classification: network / 5xx / 408 / 429 = retry later; other 4xx or outcome "rejected" = permanent,
 *   kept for the user to see; "applied", "duplicate" and "superseded" remove the item.
 * - The same op_id is always resent, so a duplicate send is answered "duplicate" by the server and not applied twice.
 * The server stays authoritative for every state change (conflict rules FSA-710 live in the sync API, FSA-711).
 */
import { api } from "../../api/client";
import { backoffDelay } from "../../api/sse";
import { read, write } from "./storage";

export interface OutboxItem {
  op_id: string;
  type: string;
  payload: Record<string, unknown>;
  client_time: string;
  attempts: number;
  next_at: number;
  state: "pending" | "rejected";
  detail?: string;
  label?: string;
}

const KEY = "outbox:items";
type Listener = (items: OutboxItem[]) => void;
const listeners = new Set<Listener>();

export function listOutbox(): OutboxItem[] {
  return read<OutboxItem[]>(KEY)?.value ?? [];
}

function save(items: OutboxItem[]) {
  write(KEY, items, "outbox");
  listeners.forEach((l) => l(items));
}

export function subscribeOutbox(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function enqueue(
  type: string,
  payload: Record<string, unknown>,
  label?: string,
): OutboxItem {
  const item: OutboxItem = {
    op_id: crypto.randomUUID(),
    type,
    payload,
    client_time: new Date().toISOString(),
    attempts: 0,
    next_at: 0,
    state: "pending",
    label,
  };
  save([...listOutbox(), item]);
  return item;
}

export function discard(opId: string) {
  save(listOutbox().filter((i) => i.op_id !== opId));
}

let flushing: Promise<void> | null = null;

/** Sends every due pending item in one batch. Safe to call often; concurrent calls share one run. */
export function flushOutbox(now = Date.now()): Promise<void> {
  if (flushing) return flushing;
  // Note: the run is cleared in .finally() on the stored promise. Clearing it inside the async body would run
  // before the assignment when the body returns without awaiting, leaving a settled promise stuck in `flushing`.
  const run = (async () => {
    const items = listOutbox();
    const due = items.filter(
      (i) => i.state === "pending" && i.next_at <= now,
    );
    if (
      !due.length ||
      (typeof navigator !== "undefined" && navigator.onLine === false)
    )
      return;
    let results:
      | { op_id: string; outcome: string; detail?: string }[]
      | null = null;
    let permanent: string | null = null;
    try {
      const r = await api.POST("/sync/batch", {
        body: {
          client_time: new Date().toISOString(),
          items: due.map(({ op_id, type, payload, client_time }) => ({
            op_id,
            type,
            payload: payload as never,
            client_time,
          })),
        },
      });
      if (r.data) results = r.data.results;
      else {
        const status = r.response.status;
        if (status >= 400 && status < 500 && status !== 408 && status !== 429)
          permanent = `Rejected by the server (${status})`;
      }
    } catch {
      /* network failure: retry later */
    }
    const byId = new Map((results ?? []).map((r) => [r.op_id, r]));
    const next = listOutbox().flatMap((i): OutboxItem[] => {
      if (!due.some((d) => d.op_id === i.op_id)) return [i];
      if (permanent) return [{ ...i, state: "rejected", detail: permanent }];
      const r = byId.get(i.op_id);
      if (!r) {
        const attempts = i.attempts + 1;
        return [
          {
            ...i,
            attempts,
            next_at: Date.now() + backoffDelay(attempts, 1000, 60_000),
          },
        ];
      }
      if (r.outcome === "rejected")
        return [
          {
            ...i,
            state: "rejected",
            detail: r.detail ?? "Rejected by the server",
          },
        ];
      return []; // applied, duplicate or superseded
    });
    save(next);
  })().finally(() => {
    if (flushing === run) flushing = null;
  });
  flushing = run;
  return run;
}

let started = false;
/** Starts automatic replay: on reconnect and every 20 s. Called once by the app shell. */
export function startSyncEngine() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("online", () => void flushOutbox());
  setInterval(() => void flushOutbox(), 20_000);
  void flushOutbox();
}
