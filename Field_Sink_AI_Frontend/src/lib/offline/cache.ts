/**
 * Read-through cache for the engineer's assigned jobs and visit packs (FSA-660: "Open job loads with no network").
 * Online: the API answer is returned and stored. Offline (or network failure): the last stored copy is returned,
 * marked stale so the UI can say so. Server errors (4xx/5xx) are NOT hidden by the cache.
 */
import { ApiProblem } from '../../api/auth';
import { read, write } from './storage';

export interface Cached<T> {
  data: T;
  stale: boolean;
  savedAt: number | null;
}

const isNetworkFailure = (e: unknown) => !(e instanceof ApiProblem) || e.status === 0;

export async function cached<T>(key: string, load: () => Promise<T>): Promise<Cached<T>> {
  try {
    const data = await load();
    write(`cache:${key}`, data, 'cache');
    return { data, stale: false, savedAt: Date.now() };
  } catch (e) {
    if (!isNetworkFailure(e)) throw e;
    const hit = read<T>(`cache:${key}`);
    if (!hit) throw e;
    return { data: hit.value, stale: true, savedAt: hit.at };
  }
}
