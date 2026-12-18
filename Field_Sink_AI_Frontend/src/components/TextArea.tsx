import { useId, type ReactNode, type TextareaHTMLAttributes } from 'react';

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string | null;
  hint?: ReactNode;
}

/** A labelled multi-line box. Same look and rules as FormField. */
export function TextArea({ label, error, hint, className = '', ...input }: Props) {
  const id = useId();
  const note = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className="fs-field">
      <label htmlFor={id} className="fs-label">
        {label}
      </label>
      <textarea id={id} rows={5} aria-invalid={error ? true : undefined} aria-describedby={note} {...input} className={`fs-textarea ${className}`} />
      {error ? (
        <p id={`${id}-err`} role="alert" className="fs-error-text">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="fs-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
