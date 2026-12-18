import type { RouteEntry } from './routes.registry';
import type { NavEntry } from './nav.registry';

export type Flags = Record<string, boolean>;

/** A route is on when it has no flag, or its flag is true in the runtime config. */
export function enabledRoutes(entries: RouteEntry[], flags: Flags): RouteEntry[] {
  return entries.filter((e) => !e.flag || flags[e.flag] === true);
}

/** Roles are read from the registry, never from a fixed list. */
export function rolesOf(entries: RouteEntry[]): string[] {
  return [...new Set(entries.map((e) => e.role))];
}

export function homePathFor(entries: RouteEntry[], role: string): string | undefined {
  return entries.find((e) => e.role === role)?.path;
}

export function navFor(nav: NavEntry[], entries: RouteEntry[], role: string): NavEntry[] {
  const paths = new Set(entries.filter((e) => e.role === role).map((e) => e.path));
  return nav.filter((n) => n.role === role && paths.has(n.path));
}
