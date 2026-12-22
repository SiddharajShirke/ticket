import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { components } from '../../api/generated/schema';
import * as auth from '../../api/auth';
import { clearCache } from '../../lib/offline/storage';

type Me = components['schemas']['Me'];

export interface SessionValue {
  /** loading = checking the refresh cookie; anon = logged out; authed = logged in */
  status: 'loading' | 'anon' | 'authed';
  role: string | null;
  user: Me | null;
  /** operationIds this user may call (from GET /me). Guards use the route registry; this is for finer checks. */
  permissions: string[];
  devLogin: (role: string) => Promise<void>;
  /** Email + password or phone. Resolves with the role the server assigned. */
  login: (identifier: string, password: string) => Promise<string>;
  /** The passkey step finished: the session it returned starts here. Resolves with the role. */
  completePasskey: (session: components['schemas']['TokenResponse']) => Promise<string>;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

interface Props {
  children: ReactNode;
  /** Try the httpOnly refresh cookie on start (the app does; most tests do not). */
  restore?: boolean;
  /** Test helper: start already logged in as this role. */
  initialRole?: string | null;
}

/** Session state is in memory only. No token and no role is written to any browser storage. */
export function SessionProvider({ children, restore = false, initialRole = null }: Props) {
  const [status, setStatus] = useState<SessionValue['status']>(initialRole ? 'authed' : restore ? 'loading' : 'anon');
  const [role, setRole] = useState<string | null>(initialRole);
  const [user, setUser] = useState<Me | null>(null);

  const finish = useCallback(async (tokenRole: string) => {
    const me = await auth.fetchMe();
    setUser(me);
    setRole(tokenRole);
    setStatus('authed');
  }, []);

  // Test helper path: already "logged in" by role; load GET /me for permissions if a token is present.
  useEffect(() => {
    if (!initialRole) return;
    let live = true;
    auth
      .fetchMe()
      .then((me) => live && setUser(me))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [initialRole]);

  useEffect(() => {
    if (!restore || initialRole) return;
    let live = true;
    void (async () => {
      const t = await auth.refreshSession();
      if (!live) return;
      if (!t) return setStatus('anon');
      try {
        await finish(t.role);
      } catch {
        if (live) setStatus('anon');
      }
    })();
    return () => {
      live = false;
    };
  }, [restore, initialRole, finish]);

  const value = useMemo<SessionValue>(
    () => ({
      status,
      role,
      user,
      permissions: user?.permissions ?? [],
      devLogin: async (r) => finish((await auth.devLogin(r)).role),
      login: async (id, pw) => {
        const t = await auth.passwordLogin(id, pw);
        await finish(t.role);
        return t.role;
      },
      completePasskey: async (session) => {
        const t = auth.keepSession(session);
        await finish(t.role);
        return t.role;
      },
      logout: async () => {
        try {
          await auth.logout();
        } finally {
          clearCache();
          setUser(null);
          setRole(null);
          setStatus('anon');
        }
      },
    }),
    [status, role, user, finish],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
