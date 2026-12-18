import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | null;
  hint?: ReactNode;
}

export function FormField({ label, error, hint, className = '', ...input }: Props) {
  const id = useId();
  const note = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className="fs-field">
      <label htmlFor={id} className="fs-label">
        {label}
      </label>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={note} {...input} className={`fs-input ${className}`} />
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

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: { value: string; label: string }[];
  hint?: ReactNode;
}

export function Select({ label, options, hint, className = '', ...rest }: SelectProps) {
  const id = useId();
  return (
    <div className="fs-field">
      <label htmlFor={id} className="fs-label">
        {label}
      </label>
      <select id={id} {...rest} className={`fs-select ${className}`}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint ? <p className="fs-hint">{hint}</p> : null}
    </div>
  );
}
