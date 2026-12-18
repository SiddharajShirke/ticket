/**
 * Durable local storage for offline use (FSA-660, FSA-713).
 *
 * - Never stores tokens or the role (session stays in memory, see api/token.ts).
 * - Crash-safe writes: value is written to "<key>~tmp" first, then committed; a leftover tmp is recovered on read.
 * - Quota guard: on QuotaExceededError the oldest cache entries are evicted and the write is retried once.
 * - Persistent storage is requested once so the browser is less likely to clear offline data.
 */
const PREFIX = 'fsa:';
const TMP = '~tmp';

function ls(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

interface Envelope<T> {
  v: T;
  at: number;
  kind: 'cache' | 'draft' | 'outbox';
}

function evictOldestCache(store: Storage, count = 5) {
  const entries: { key: string; at: number }[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (!k?.startsWith(`${PREFIX}cache:`)) continue;
    try {
      entries.push({ key: k, at: (JSON.parse(store.getItem(k) ?? '{}') as Envelope<unknown>).at ?? 0 });
    } catch {
      entries.push({ key: k, at: 0 });
    }
  }
  entries.sort((a, b) => a.at - b.at).slice(0, count).forEach((e) => store.removeItem(e.key));
}

export function write<T>(key: string, value: T, kind: Envelope<T>['kind'] = 'cache'): boolean {
  const store = ls();
  if (!store) return false;
  const full = PREFIX + key;
  const text = JSON.stringify({ v: value, at: Date.now(), kind } satisfies Envelope<T>);
  const attempt = () => {
    store.setItem(full + TMP, text);
    store.setItem(full, text);
    store.removeItem(full + TMP);
  };
  try {
    attempt();
    return true;
  } catch {
    try {
      store.removeItem(full + TMP);
      evictOldestCache(store);
      attempt();
      return true;
    } catch {
      return false;
    }
  }
}

export function read<T>(key: string): { value: T; at: number } | null {
  const store = ls();
  if (!store) return null;
  const full = PREFIX + key;
  let text = store.getItem(full);
  const tmp = store.getItem(full + TMP);
  if (!text && tmp) {
    // The app was killed between the two writes: recover the newer copy.
    text = tmp;
    try {
      store.setItem(full, tmp);
      store.removeItem(full + TMP);
    } catch {
      /* keep reading the tmp copy */
    }
  }
  if (!text) return null;
  try {
    const env = JSON.parse(text) as Envelope<T>;
    return { value: env.v, at: env.at };
  } catch {
    return null;
  }
}

export function remove(key: string) {
  const store = ls();
  store?.removeItem(PREFIX + key);
  store?.removeItem(PREFIX + key + TMP);
}

export function keys(prefix: string): string[] {
  const store = ls();
  if (!store) return [];
  const out: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k?.startsWith(PREFIX + prefix) && !k.endsWith(TMP)) out.push(k.slice(PREFIX.length));
  }
  return out;
}

let persistAsked = false;
/** Asks the browser to keep offline data (no prompt in most browsers). */
export async function requestPersistentStorage(): Promise<boolean> {
  if (persistAsked) return false;
  persistAsked = true;
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

/** Clears every cached API response (called on logout so the next user never sees them). */
export function clearCache() {
  keys('cache:').forEach(remove);
}
