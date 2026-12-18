// Small helpers so mock answers look like the real API: RFC 7807 errors, {items,next_cursor} pages, SSE.
export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

export const created = (data: unknown) => json(data, 201);
export const accepted = (data: unknown) => json(data, 202);
export const noContent = () => new Response(null, { status: 204 });

/** RFC 7807 problem+json */
export function problem(status: number, title: string, detail?: string, errors?: object[]): Response {
  const body = { type: `about:blank#${status}`, title, status, ...(detail ? { detail } : {}), ...(errors ? { errors } : {}) };
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/problem+json' } });
}

/** {items, next_cursor}. The cursor is an opaque offset string. */
export function page<T>(items: T[], query: URLSearchParams) {
  const limit = Math.min(100, Math.max(1, Number(query.get('limit') ?? 20) || 20));
  const start = Number(query.get('cursor') ?? 0) || 0;
  const next = start + limit;
  return { items: items.slice(start, next), next_cursor: next < items.length ? String(next) : null };
}

export interface SseMessage {
  event: 'token' | 'message' | 'citation' | 'status' | 'notification' | 'ping' | 'error' | 'done';
  data: object;
}

/** text/event-stream response. Event names and JSON data follow SseEvent in the contract. */
export function sse(messages: SseMessage[], delayMs = 40): Response {
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let n = 0;
      for (const m of messages) {
        if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
        controller.enqueue(enc.encode(`id: ${++n}\nevent: ${m.event}\ndata: ${JSON.stringify(m.data)}\n\n`));
      }
      controller.close();
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } });
}
