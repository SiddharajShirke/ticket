import type { components } from './generated/schema';
import { api, setRefresher } from './client';
import { clearToken, setToken } from './token';

type S = components['schemas'];

/** An RFC 7807 error from the API (or a network failure). */
export class ApiProblem extends Error {
  constructor(
    public status: number,
    public title: string,
    public detail?: string,
  ) {
    super(detail ? `${title}: ${detail}` : title);
  }
}

function toProblem(error: unknown, response?: Response): ApiProblem {
  const e = (error ?? {}) as Partial<S['Problem']>;
  return new ApiProblem(e.status ?? response?.status ?? 0, e.title ?? 'Request failed', e.detail ?? undefined);
}

function keepToken(t: S['TokenResponse']): S['TokenResponse'] {
  setToken(t.access_token, t.expires_in);
  return t;
}

export async function devLogin(role: string) {
  const { data, error, response } = await api.POST('/auth/dev-login', { body: { role } });
  if (!data) throw toProblem(error, response);
  return keepToken(data);
}

/**
 * One form for everyone (D-023, D-051). The server takes the role from the account and checks the value that fits
 * it: the registered phone number for a customer, the password for staff. No one-time codes.
 */
export async function passwordLogin(email: string, secret: string) {
  const { data, error, response } = await api.POST('/auth/login', { body: { email, password: secret, phone: secret } });
  if (!data) throw toProblem(error, response);
  if (data.mfa_required && data.mfa_token) throw new PasskeyNeeded(data.mfa_token, !!data.enroll);
  return keepToken(data as S['TokenResponse']);
}

/** The password was right and the account must still confirm with a passkey (second step). */
export class PasskeyNeeded extends Error {
  constructor(
    public mfaToken: string,
    public enroll: boolean,
  ) {
    super('A passkey is needed to finish signing in');
  }
}

/** The passkey screen finished: keep the session it returns. */
export const keepSession = keepToken;

let refreshing: Promise<S['TokenResponse'] | null> | null = null;
/** New access token from the httpOnly refresh cookie. Returns null when there is no valid session. */
export function refreshSession(): Promise<S['TokenResponse'] | null> {
  refreshing ??= (async () => {
    try {
      const { data } = await api.POST('/auth/refresh');
      return data ? keepToken(data) : null;
    } catch {
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}
setRefresher(refreshSession);

export async function logout() {
  try {
    await api.POST('/auth/logout');
  } finally {
    clearToken();
  }
}

export async function fetchMe() {
  const { data, error, response } = await api.GET('/me');
  if (!data) throw toProblem(error, response);
  return data;
}

export async function fetchRuntimeConfig() {
  const { data, error, response } = await api.GET('/config/runtime');
  if (!data) throw toProblem(error, response);
  return data;
}
