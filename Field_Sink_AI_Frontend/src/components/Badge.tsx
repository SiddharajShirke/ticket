import type { ReactNode } from 'react';

export type Tone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger' | 'violet' | 'critical';

/** Priority names map straight to a tone, so <Badge tone={ticket.priority}> works. */
const ALIASES: Record<string, Tone> = {
  critical: 'critical',
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
  good: 'success',
};

export function toneOf(tone: string | undefined): Tone {
  const t = (tone ?? '').toLowerCase();
  return (ALIASES[t] ?? (['neutral', 'brand', 'info', 'success', 'warning', 'danger', 'violet', 'critical'].includes(t) ? t : 'neutral')) as Tone;
}

/** The status pill. A ticket state has its own soft colour (tokens.css); everything else uses a tone. */
export function Badge({ children, tone = 'neutral', state, dot = false, title }: { children: ReactNode; tone?: string; state?: string; dot?: boolean; title?: string }) {
  return (
    <span title={title} className={`fs-badge fs-tone-${toneOf(tone)} ${state ? `fs-state-${state}` : ''} ${dot ? 'fs-badge-dot' : ''}`}>
      {children}
    </span>
  );
}
