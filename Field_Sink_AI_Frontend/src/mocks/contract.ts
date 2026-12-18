/* eslint-disable @typescript-eslint/no-explicit-any -- the OpenAPI file is read as untyped data */
// Reads the read-only contract files in contracts/. Nothing here is copied into code.
import { parse } from 'yaml';
import specText from '../../contracts/openapi/fieldserve.v1.yaml?raw';
import registryText from '../../contracts/registry.yml?raw';
import statesText from '../../contracts/states.yml?raw';

export interface Operation {
  /** "GET /tickets/{id}" (path without the /api/v1 server prefix) */
  key: string;
  method: string;
  path: string;
  operationId: string;
  /** x-roles: roles allowed to call it. Empty = no role needed. */
  roles: string[];
  /** true when the operation has security: [] (no login needed) */
  isPublic: boolean;
  /** true when it authenticates with the refresh cookie instead of the access token */
  usesRefreshCookie: boolean;
  /** documented HTTP status codes */
  statuses: number[];
}

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const spec: any = parse(specText);

export const operations: Operation[] = Object.entries<Record<string, any>>(spec.paths).flatMap(([path, item]) =>
  METHODS.filter((m) => item[m]).map((m) => {
    const op = item[m];
    const security: Record<string, unknown>[] | undefined = op.security;
    return {
      key: `${m.toUpperCase()} ${path}`,
      method: m.toUpperCase(),
      path,
      operationId: op.operationId as string,
      roles: (op['x-roles'] ?? []) as string[],
      isPublic: Array.isArray(security) && security.length === 0,
      usesRefreshCookie: Array.isArray(security) && security.some((s) => 'refreshCookie' in s),
      statuses: Object.keys(op.responses).map(Number),
    };
  }),
);

/**
 * MOCK MODE ONLY: simulates the proposed contract change CC-002 (README_M4_PRIYANSHU.md §5.3):
 * the product has three roles, so every operation whose x-roles names `admin` but not `lead` also allows `lead`.
 * The real C1 file is not changed. Turn it off with VITE_MOCK_PROPOSED_LEAD_ADMIN=false to see the
 * frontend's "permission not granted by the API yet" state that the real backend will show until CC-002 lands.
 */
export const proposedLeadAdmin = import.meta.env.VITE_MOCK_PROPOSED_LEAD_ADMIN !== 'false';
if (proposedLeadAdmin) {
  for (const op of operations) if (op.roles.includes('admin') && !op.roles.includes('lead')) op.roles.push('lead');
}

export const contractVersion: string = spec.info.version;

interface RegistryKey {
  type: string;
  default: unknown;
  min?: number | null;
  max?: number | null;
}
const registry = parse(registryText) as { keys: Record<string, RegistryKey> };
export const registryKeys = registry.keys;

/** GET /config/runtime built from the registry file. A key with no default is left out, never invented. */
export function runtimeConfig(overrides: ReadonlyMap<string, { value: unknown }> = new Map()) {
  const flags: Record<string, boolean> = {};
  const limits: Record<string, number> = {};
  for (const [key, def] of Object.entries(registryKeys)) {
    const value = overrides.has(key) ? overrides.get(key)!.value : def.default;
    if (value === null || value === undefined) continue;
    if (key.startsWith('flags.') && typeof value === 'boolean') flags[key.slice(6)] = value;
    else if (!key.startsWith('flags.') && typeof value === 'number') limits[key] = value;
  }
  const langs = overrides.get('languages.supported')?.value ?? registryKeys['languages.supported']?.default;
  return { flags, languages: Array.isArray(langs) ? (langs as string[]) : [], limits };
}

/** Ticket states, read from states.yml (never hard-coded). */
export const stateNames: string[] = (parse(statesText) as { states: { name: string }[] }).states.map((s) => s.name);
