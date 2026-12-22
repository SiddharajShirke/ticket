import createClient from 'openapi-fetch';
import type { paths } from './generated/schema';
import { getToken } from './token';

/**
 * host is the host only (e.g. http://localhost:8000). The contract's server path is /api/v1.
 * credentials: 'include' sends the httpOnly refresh_token cookie.
 */
let refresher: (() => Promise<unknown>) | null = null;
/** auth.ts registers how to get a new access token (avoids a circular import). */
export const setRefresher = (fn: () => Promise<unknown>) => {
  refresher = fn;
};

// These calls need no access token.
const NO_TOKEN = /\/auth\/(login|refresh|dev-login|passkey)/;

export const createApiClient = (host: string) => {
  const client = createClient<paths>({
    baseUrl: `${host.replace(/\/$/, '')}/api/v1`,
    credentials: 'include',
    // Look fetch up at call time, so a test or mock layer installed later is still used.
    fetch: (request) => globalThis.fetch(request),
  });
  client.use({
    async onRequest({ request }) {
      if (!NO_TOKEN.test(new URL(request.url).pathname)) {
        const t = getToken();
        // Refresh a little early so a request never goes out with an expired token.
        if (t && t.expiresAt - Date.now() < 30_000 && refresher) await refresher();
        const fresh = getToken();
        if (fresh) request.headers.set('Authorization', `Bearer ${fresh.value}`);
      }
      // Contract rule: every write sends an Idempotency-Key.
      if (request.method !== 'GET' && request.method !== 'HEAD' && !request.headers.has('Idempotency-Key')) {
        request.headers.set('Idempotency-Key', crypto.randomUUID());
      }
      return request;
    },
  });
  return client;
};

export const api = createApiClient(import.meta.env.VITE_API_URL ?? '');
