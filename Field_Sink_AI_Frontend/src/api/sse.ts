/**
 * Server-sent events over fetch (FSA-571).
 *
 * EventSource cannot send the bearer token, and the contract keeps the token in memory only, so the stream is read
 * with fetch + ReadableStream. Event names and JSON payloads follow SseEvent in C1:
 * token | message | citation | status | notification | ping | error | done.
 * Resume: the last seen `id:` is sent back as Last-Event-ID when the stream is reopened.
 */
import { refreshSession } from './auth';
import { getToken } from './token';

export interface SseMessage {
  event: string;
  data: Record<string, unknown>;
  id?: string;
}

const base = () => `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api/v1`;

export class SseError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Parses one text/event-stream block ("event: x\ndata: {...}\nid: 3"). */
export function parseBlock(block: string): SseMessage | null {
  let event = 'message';
  let id: string | undefined;
  const data: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (!line || line.startsWith(':')) continue;
    const i = line.indexOf(':');
    const field = i === -1 ? line : line.slice(0, i);
    const value = i === -1 ? '' : line.slice(i + 1).replace(/^ /, '');
    if (field === 'event') event = value;
    else if (field === 'data') data.push(value);
    else if (field === 'id') id = value;
  }
  if (!data.length && event === 'message') return null;
  let parsed: Record<string, unknown> = {};
  try {
    parsed = data.length ? (JSON.parse(data.join('\n')) as Record<string, unknown>) : {};
  } catch {
    parsed = { text: data.join('\n') };
  }
  return { event, data: parsed, id };
}

export interface StreamOptions {
  onEvent: (m: SseMessage) => void;
  signal?: AbortSignal;
  lastEventId?: string;
}

/** Reads one SSE response to its end. Returns the last event id seen (for resume). */
export async function readStream(path: string, { onEvent, signal, lastEventId }: StreamOptions): Promise<string | undefined> {
  let token = getToken();
  if (token && token.expiresAt - Date.now() < 30_000) {
    await refreshSession();
    token = getToken();
  }
  const res = await fetch(`${base()}${path}`, {
    headers: {
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token.value}` } : {}),
      ...(lastEventId ? { 'Last-Event-ID': lastEventId } : {}),
    },
    credentials: 'include',
    signal,
  });
  if (!res.ok || !res.body) throw new SseError(res.status, `Stream failed (${res.status})`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let last = lastEventId;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let cut: number;
    while ((cut = buf.search(/\r?\n\r?\n/)) !== -1) {
      const block = buf.slice(0, cut);
      buf = buf.slice(cut).replace(/^\r?\n\r?\n/, '');
      const msg = parseBlock(block);
      if (!msg) continue;
      if (msg.id) last = msg.id;
      onEvent(msg);
    }
  }
  return last;
}

/** Exponential backoff with full jitter (shared by SSE reconnect and the sync engine). */
export function backoffDelay(attempt: number, baseMs = 500, maxMs = 15_000): number {
  const cap = Math.min(maxMs, baseMs * 2 ** attempt);
  return Math.round(cap / 2 + Math.random() * (cap / 2));
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      resolve();
    });
  });

/**
 * Streams an answer until a `done` event, reconnecting with Last-Event-ID if the connection drops
 * ("Chat keeps streaming after a dropped connection", FSA-571). Gives up after maxRetries.
 */
export async function streamUntilDone(path: string, opts: StreamOptions & { maxRetries?: number; onRetry?: (attempt: number) => void }): Promise<void> {
  let last = opts.lastEventId;
  let finished = false;
  const onEvent = (m: SseMessage) => {
    if (m.event === 'done') finished = true;
    opts.onEvent(m);
  };
  for (let attempt = 0; ; attempt++) {
    try {
      last = await readStream(path, { onEvent, signal: opts.signal, lastEventId: last });
      if (finished || opts.signal?.aborted) return;
    } catch (e) {
      if (opts.signal?.aborted) return;
      if (e instanceof SseError && e.status >= 400 && e.status < 500) throw e;
      if (attempt >= (opts.maxRetries ?? 3)) throw e;
    }
    if (attempt >= (opts.maxRetries ?? 3)) return;
    opts.onRetry?.(attempt + 1);
    await sleep(backoffDelay(attempt, 300, 4000), opts.signal);
  }
}
