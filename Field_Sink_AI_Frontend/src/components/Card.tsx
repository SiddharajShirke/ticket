import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';

interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: string;
  actions?: ReactNode;
  footer?: ReactNode;
  /** Body padding. Set false for tables and lists that bring their own. */
  padded?: boolean;
  interactive?: boolean;
  children?: ReactNode;
}

export function Card({ title, subtitle, icon, actions, footer, padded = true, interactive, className = '', children, ...rest }: Props) {
  const hasHead = title != null || actions != null;
  return (
    <section {...rest} className={`fs-card ${interactive ? 'fs-card-interactive' : ''} ${className}`}>
      {hasHead ? (
        <header className="fs-card-head">
          <div className="fs-row" style={{ alignItems: 'flex-start', minWidth: 0 }}>
            {icon ? (
              <span className="fs-card-title-icon">
                <Icon name={icon} size={17} />
              </span>
            ) : null}
            <div style={{ minWidth: 0 }}>
              {title != null ? <h2 className="fs-h2">{title}</h2> : null}
              {subtitle ? <p className="fs-muted">{subtitle}</p> : null}
            </div>
          </div>
          {actions ? <div className="fs-row">{actions}</div> : null}
        </header>
      ) : null}
      {children != null ? <div className={padded ? (hasHead ? 'fs-card-body' : 'fs-card-pad') : ''}>{children}</div> : null}
      {footer ? <footer className="fs-card-foot">{footer}</footer> : null}
    </section>
  );
}
