import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface Props {
  /** Short heading. */
  title?: string;
  /** Explanation of why it is empty and what happens next. */
  message: ReactNode;
  icon?: string;
  action?: ReactNode;
  compact?: boolean;
}

/** Intentional empty state. Never "coming soon": always says why and what to do. */
export function Empty({ title, message, icon = 'layers', action, compact }: Props) {
  return (
    <div className="fs-empty" style={compact ? { padding: '22px 16px' } : undefined}>
      <span className="fs-empty-icon">
        <Icon name={icon} size={24} />
      </span>
      {title ? <h3>{title}</h3> : null}
      <p>{message}</p>
      {action}
    </div>
  );
}
