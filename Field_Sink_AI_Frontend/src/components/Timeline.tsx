import type { ReactNode } from 'react';
import { Icon } from './Icon';

export interface TimelineItem {
  id: string;
  title: ReactNode;
  meta?: ReactNode;
  body?: ReactNode;
  icon?: string;
  tone?: string;
}

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="fs-timeline">
      {items.map((i) => (
        <li key={i.id}>
          <span className="fs-tl-dot" style={i.tone ? { background: `var(--${i.tone}-50)`, color: `var(--${i.tone})` } : undefined}>
            <Icon name={i.icon ?? 'check'} size={11} strokeWidth={2.4} />
          </span>
          <div className="fs-tl-title">{i.title}</div>
          {i.meta ? <div className="fs-tl-meta">{i.meta}</div> : null}
          {i.body ? <div className="fs-tl-body">{i.body}</div> : null}
        </li>
      ))}
    </ol>
  );
}
