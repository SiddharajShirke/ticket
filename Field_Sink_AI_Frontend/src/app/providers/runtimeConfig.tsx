import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fetchRuntimeConfig } from '../../api/auth';
import type { Flags } from '../registry';
import { useSession } from './session';

/** Values from GET /config/runtime. Nothing here is a constant in the UI. */
export interface RuntimeConfig {
  status: 'idle' | 'loading' | 'ready' | 'error';
  flags: Flags;
  languages: string[];
  limits: Record<string, number>;
  error?: string;
  reload: () => void;
}

const EMPTY: RuntimeConfig = { status: 'idle', flags: {}, languages: [], limits: {}, reload: () => {} };
const Ctx = createContext<RuntimeConfig>(EMPTY);

interface Result {
  key: string;
  data?: { flags: Flags; languages: string[]; limits: Record<string, number> };
  error?: string;
}

/** Loads the runtime config once the user is logged in (the endpoint needs a token); empty when logged out. */
export function RuntimeConfigProvider({ children }: { children: ReactNode }) {
  const { status: session, user } = useSession();
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  // Last good config for this user: kept on screen during a background refresh, so the app never flickers.
  const [good, setGood] = useState<{ user: string; data: NonNullable<Result['data']> } | null>(null);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  const userKey = user?.user_id ?? '-';
  // Identifies "this user, this load". A result for another key is stale and ignored.
  const key = session === 'authed' ? `${user?.user_id ?? '-'}:${tick}` : null;

  useEffect(() => {
    if (!key) return;
    let live = true;
    fetchRuntimeConfig().then(
      (c) => {
        if (!live) return;
        const data = { flags: c.flags, languages: c.languages, limits: c.limits };
        setResult({ key, data });
        setGood({ user: key.split(':')[0], data });
      },
      (e: Error) => live && setResult({ key, error: e.message }),
    );
    return () => {
      live = false;
    };
  }, [key]);

  // FSA-697: refresh in the background every config.reload_seconds (C5 key, default 60 s), so a flag change
  // shows without a new build or a new login.
  const reloadSeconds = good?.data.limits['config.reload_seconds'];
  useEffect(() => {
    if (session !== 'authed' || !reloadSeconds) return;
    const t = setInterval(reload, Math.max(5, reloadSeconds) * 1000);
    return () => clearInterval(t);
  }, [session, reloadSeconds, reload]);

  const value = useMemo<RuntimeConfig>(() => {
    if (!key) return { ...EMPTY, reload };
    if (result?.key !== key) return good?.user === userKey ? { ...good.data, status: 'ready', reload } : { ...EMPTY, status: 'loading', reload };
    if (result.error) return { ...EMPTY, status: 'error', error: result.error, reload };
    return { ...result.data!, status: 'ready', reload };
  }, [key, result, reload, good, userKey]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useRuntimeConfig = (): RuntimeConfig => useContext(Ctx);
