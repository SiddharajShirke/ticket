import type { components } from './generated/schema';
import { ApiProblem } from './auth';

/** Turns an openapi-fetch result into data, or throws an ApiProblem (RFC 7807). Use it in every screen. */
export function unwrap<T>(r: { data?: T; error?: unknown; response: Response }): T {
  if (r.data !== undefined) return r.data;
  const e = (r.error ?? {}) as Partial<components['schemas']['Problem']>;
  throw new ApiProblem(e.status ?? r.response?.status ?? 0, e.title ?? 'Request failed', e.detail ?? undefined);
}
