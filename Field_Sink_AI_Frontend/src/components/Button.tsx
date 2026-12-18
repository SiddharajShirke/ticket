import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'subtle' | 'danger' | 'danger-outline';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  busy?: boolean;
  /** Icon name shown before the label. */
  icon?: string;
  /** Icon name shown after the label. */
  iconRight?: string;
  /** Full width only where it genuinely makes sense (mobile form actions). */
  block?: boolean;
  children?: ReactNode;
}

/**
 * Button hierarchy: primary (one per area), secondary, ghost, subtle, danger.
 * Desktop height 38 px; touch devices get 44 px through CSS (pointer: coarse).
 */
export function Button({ variant = 'primary', size = 'md', busy = false, icon, iconRight, block, disabled, className = '', children, type = 'button', ...rest }: Props) {
  const cls = ['fs-btn', `fs-btn-${variant}`, size !== 'md' ? `fs-btn-${size}` : '', block ? 'fs-btn-block' : '', className].filter(Boolean).join(' ');
  const iconSize = size === 'sm' ? 15 : 17;
  return (
    <button type={type} {...rest} disabled={disabled || busy} aria-busy={busy || undefined} className={cls}>
      {busy ? <span className="fs-spinner" aria-hidden="true" /> : icon ? <Icon name={icon} size={iconSize} /> : null}
      {children != null ? <span className="fs-btn-label">{children}</span> : null}
      {iconRight && !busy ? <Icon name={iconRight} size={iconSize} /> : null}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  label: string;
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
}

/** Square icon-only button. label is required for screen readers and shown as a tooltip. */
export function IconButton({ icon, label, variant = 'ghost', size = 'md', className = '', type = 'button', ...rest }: IconButtonProps) {
  return (
    <button type={type} aria-label={label} title={label} {...rest} className={`fs-btn fs-btn-icon fs-btn-${variant} ${size === 'sm' ? 'fs-btn-sm' : ''} ${className}`}>
      <Icon name={icon} size={size === 'sm' ? 15 : 18} />
    </button>
  );
}
