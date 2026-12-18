/** Turns a state or status like "awaiting_review" into "Awaiting signoff". */
export function humanize(value: string | null | undefined): string {
  if (!value) return '';
  const s = value.replace(/[_-]+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export interface SlaClock {
  text: string;
  overdue: boolean;
  /** Under two hours left (or overdue). Used for the red/amber look. */
  urgent: boolean;
}

/** Time left until the SLA due time, e.g. "5 h 30 m left" or "Overdue by 20 m". */
export function slaClock(due: string | null | undefined, now: number = Date.now()): SlaClock | null {
  if (!due) return null;
  const ms = new Date(due).getTime() - now;
  if (Number.isNaN(ms)) return null;
  const mins = Math.floor(Math.abs(ms) / 60_000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  const span = d > 0 ? `${d} d ${h} h` : h > 0 ? `${h} h ${m} m` : `${m} m`;
  return ms < 0 ? { text: `Overdue by ${span}`, overdue: true, urgent: true } : { text: `${span} left`, overdue: false, urgent: ms < 2 * 3_600_000 };
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Not scheduled';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'Not scheduled' : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatHours(h: number | null | undefined): string {
  return h == null ? '—' : `${h} h`;
}

/** Money for display, e.g. "₹2,50,000". The amount always comes from the server, never from the UI. */
export function formatMoney(amount: number | null | undefined): string {
  if (amount == null) return '—';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

/** "5 min ago", "in 2 h", "3 d ago". */
export function relativeTime(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diff = t - now;
  const abs = Math.abs(diff);
  const m = Math.round(abs / 60_000);
  const span = m < 1 ? 'just now' : m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`;
  if (span === 'just now') return span;
  return diff < 0 ? `${span} ago` : `in ${span}`;
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Same calendar day in the user's time zone. */
export function isSameDay(iso: string | null | undefined, now: number = Date.now()): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const n = new Date(now);
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

export function errorMessage(e: unknown, fallback = 'Something went wrong. Please try again.'): string {
  return e instanceof Error && e.message ? e.message : fallback;
}
