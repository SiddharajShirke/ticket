import { useCallback, useEffect, useRef, useState } from 'react';
import { NOTIFICATION_EVENT } from '../lib/notifications';

export type Loaded<T> =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'ready'; data: T };

/** How often an open, visible screen asks again, so changes made in another dashboard show up. */
export const REFRESH_MS = 15_000;

/**
 * Loads data and keeps it current: again on reload(), when a notification arrives, when the window gets focus and
 * every few seconds while the page is visible. Data already on screen stays there while it is fetched again, and a
 * failed refresh does not replace it. Pass a function wrapped in useCallback; when it changes (for example a new id)
 * the screen loads from the start.
 */
export function useApi<T>(load: () => Promise<T>): Loaded<T> & { reload: () => void } {
  const [tick, setTick] = useState(0);
  const [done, setDone] = useState<{ load: () => Promise<T>; result: Loaded<T> } | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    let cancelled = false;
    inFlight.current = true;
    load().then(
      (data) => {
        if (cancelled) return;
        inFlight.current = false;
        setDone({ load, result: { status: 'ready', data } });
      },
      (e: unknown) => {
        if (cancelled) return;
        inFlight.current = false;
        const error = e instanceof Error ? e.message : String(e);
        setDone((old) => (old && old.load === load && old.result.status === 'ready' ? old : { load, result: { status: 'error', error } }));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [load, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    const refresh = () => {
      if (!inFlight.current && document.visibilityState === 'visible') reload();
    };
    const timer = setInterval(refresh, REFRESH_MS);
    window.addEventListener(NOTIFICATION_EVENT, refresh);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener(NOTIFICATION_EVENT, refresh);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [reload]);

  const current = done && done.load === load ? done.result : ({ status: 'loading' } as const);
  return { ...current, reload };
}
