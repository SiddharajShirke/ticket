import { Odometer } from './Odometer';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icon';

export function PageHeader({ eyebrow, title, description, actions, back }: { eyebrow?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: { to: string; label: string } }) {
  return (
    <div className="fs-stack-sm">
      {back ? (
        <Link to={back.to} className="fs-back">
          <Icon name="arrowLeft" size={15} /> {back.label}
        </Link>
      ) : null}
      <div className="fs-page-header">
        <div style={{ minWidth: 0 }}>
          {eyebrow ? <p className="fs-eyebrow">{eyebrow}</p> : null}
          <h1 className="fs-h1">{title}</h1>
          {description ? <p className="fs-muted">{description}</p> : null}
        </div>
        {actions ? <div className="fs-page-actions">{actions}</div> : null}
      </div>
    </div>
  );
}

export function Notice({ tone = 'info', title, children, icon, action }: { tone?: 'info' | 'warning' | 'danger' | 'success' | 'neutral'; title?: ReactNode; children?: ReactNode; icon?: string; action?: ReactNode }) {
  const defaultIcon = tone === 'success' ? 'checkCircle' : tone === 'danger' || tone === 'warning' ? 'alert' : 'info';
  return (
    <div className={`fs-notice fs-notice-${tone}`} role={tone === 'danger' ? 'alert' : undefined}>
      <Icon name={icon ?? defaultIcon} size={18} className="fs-notice-icon" />
      <div style={{ flex: 1, minWidth: 0 }}>
        {title ? <strong>{title}</strong> : null}
        {children ? <div>{children}</div> : null}
      </div>
      {action}
    </div>
  );
}

const STAT_TONES: Record<string, [string, string]> = {
  brand: ['var(--brand-50)', 'var(--brand)'],
  info: ['var(--blue-50)', 'var(--blue)'],
  warning: ['var(--amber-50)', 'var(--amber)'],
  danger: ['var(--red-50)', 'var(--red)'],
  success: ['var(--green-50)', 'var(--green)'],
  violet: ['var(--violet-50)', 'var(--violet)'],
};

export function StatTile({ label, value, foot, icon, tone = 'brand', onClick }: { label: string; value: ReactNode; foot?: ReactNode; icon?: string; tone?: string; onClick?: () => void }) {
  const [bg, fg] = STAT_TONES[tone] ?? STAT_TONES.brand;
  const inner = (
    <>
      <span className="fs-stat-label">
        {icon ? (
          <span className="fs-stat-icon" style={{ background: bg, color: fg }}>
            <Icon name={icon} size={15} />
          </span>
        ) : null}
        {label}
      </span>
      <span className="fs-stat-value">{typeof value === 'number' ? <Odometer value={value} /> : value}</span>
      {foot ? <span className="fs-stat-foot">{foot}</span> : null}
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className="fs-card fs-stat fs-card-interactive" style={{ textAlign: 'left', border: '1px solid var(--line)' }}>
      {inner}
    </button>
  ) : (
    <div className="fs-card fs-stat">{inner}</div>
  );
}

export interface StepDef {
  key: string;
  title: string;
  hint?: string;
}

export function Stepper({ steps, current, label }: { steps: StepDef[]; current: number; label: string }) {
  return (
    <ol className="fs-stepper" aria-label={label} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li key={s.key} className="fs-step" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="fs-step-dot">{state === 'done' ? <Icon name="check" size={14} strokeWidth={2.6} /> : i + 1}</span>
            <span className="fs-step-text">
              <strong>{s.title}</strong>
              {s.hint ? <small>{s.hint}</small> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search', label = 'Search' }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string }) {
  return (
    <div className="fs-search" style={{ minWidth: 220 }}>
      <Icon name="search" size={16} />
      <input className="fs-input" type="search" aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function Avatar({ name, size = 34 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  return (
    <span className="fs-avatar" style={{ width: size, height: size, flexBasis: size }} aria-hidden="true">
      {initials || '?'}
    </span>
  );
}

/** Small key/value grid used in headers and detail drawers. */
export function KeyValues({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="fs-kv" style={{ margin: 0 }}>
      {items.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}
