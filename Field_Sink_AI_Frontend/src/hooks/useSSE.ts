import { useEffect, useRef, useState } from 'react';
import { backoffDelay, readStream, SseError, type SseMessage } from '../api/sse';

export type SseStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

/**
 * Long-lived SSE subscription with reconnect and resume (FSA-571).
 * Used for notifications and live ticket status. Pass path=null to stay disconnected.
 * The stream is reopened with exponential backoff + jitter whenever it ends or drops, and the last event id is resumed.
 */
export function useSSE(path: string | null, onEvent: (m: SseMessage) => void, { minGapMs = 3000 }: { minGapMs?: number } = {}): SseStatus {
  const [status, setStatus] = useState<SseStatus>('idle');
  const handler = useRef(onEvent);
  useEffect(() => {
    handler.current = onEvent;
  });

  useEffect(() => {
    if (!path) return;
    const ctrl = new AbortController();
    let last: string | undefined;
    let attempt = 0;
    void (async () => {
      while (!ctrl.signal.aborted) {
        setStatus(attempt === 0 ? 'connecting' : 'reconnecting');
        const started = Date.now();
        try {
          last = await readStream(path, {
            signal: ctrl.signal,
            lastEventId: last,
            onEvent: (m) => {
              setStatus('open');
              attempt = 0;
              handler.current(m);
            },
          });
        } catch (e) {
          if (ctrl.signal.aborted) break;
          if (e instanceof SseError && (e.status === 401 || e.status === 403 || e.status === 404)) {
            setStatus('closed');
            break;
          }
        }
        if (ctrl.signal.aborted) break;
        // A stream that ends normally (server closes after a batch) is reopened after a short gap.
        const wait = Math.max(minGapMs - (Date.now() - started), backoffDelay(attempt++, 500, 20_000));
        await new Promise((r) => setTimeout(r, wait));
      }
    })();
    return () => {
      ctrl.abort();
      setStatus('closed');
    };
  }, [path, minGapMs]);

  return status;
}
