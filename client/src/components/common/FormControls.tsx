import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

interface BaseFieldProps {
  label?: string;
  helperText?: string;
  error?: string;
  requiredMark?: boolean;
  containerClassName?: string;
}

export interface FormInputProps extends InputHTMLAttributes<HTMLInputElement>, BaseFieldProps {
  leftIcon?: ReactNode;
}

export function FormInput({
  label,
  helperText,
  error,
  requiredMark,
  leftIcon,
  id,
  className = '',
  containerClassName = '',
  ...props
}: FormInputProps) {
  const inputId = id ?? props.name;
  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={inputId} className="form-label small fw-semibold mb-1" style={{ color: 'var(--nb-text)' }}>
          {label}
          {requiredMark && <span className="text-danger ms-1">*</span>}
        </label>
      )}
      <div className="nb-input-icon-wrap">
        {leftIcon && <span className="nb-input-icon-left">{leftIcon}</span>}
        <input
          id={inputId}
          className={`form-control nb-form-control ${leftIcon ? 'nb-input-has-left' : ''} ${error ? 'is-invalid' : ''} ${className}`}
          aria-invalid={Boolean(error)}
          {...props}
        />
      </div>
      {error ? (
        <div className="invalid-feedback d-block small mt-1">{error}</div>
      ) : helperText ? (
        <div className="form-text small text-muted mt-1">{helperText}</div>
      ) : null}
    </div>
  );
}

export interface SelectOption {
  label: string;
  value: string;
}

export interface FormSelectProps extends SelectHTMLAttributes<HTMLSelectElement>, BaseFieldProps {
  options: SelectOption[];
  placeholder?: string;
}

export function FormSelect({
  label,
  helperText,
  error,
  requiredMark,
  options,
  placeholder,
  id,
  className = '',
  containerClassName = '',
  ...props
}: FormSelectProps) {
  const selectId = id ?? props.name;
  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={selectId} className="form-label small fw-semibold mb-1" style={{ color: 'var(--nb-text)' }}>
          {label}
          {requiredMark && <span className="text-danger ms-1">*</span>}
        </label>
      )}
      <select
        id={selectId}
        className={`form-select nb-form-select ${error ? 'is-invalid' : ''} ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? (
        <div className="invalid-feedback d-block small mt-1">{error}</div>
      ) : helperText ? (
        <div className="form-text small text-muted mt-1">{helperText}</div>
      ) : null}
    </div>
  );
}

export interface FormTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, BaseFieldProps {}

export function FormTextarea({
  label,
  helperText,
  error,
  requiredMark,
  id,
  className = '',
  containerClassName = '',
  rows = 3,
  ...props
}: FormTextareaProps) {
  const textareaId = id ?? props.name;
  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={textareaId} className="form-label small fw-semibold mb-1" style={{ color: 'var(--nb-text)' }}>
          {label}
          {requiredMark && <span className="text-danger ms-1">*</span>}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        className={`form-control nb-form-control ${error ? 'is-invalid' : ''} ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error ? (
        <div className="invalid-feedback d-block small mt-1">{error}</div>
      ) : helperText ? (
        <div className="form-text small text-muted mt-1">{helperText}</div>
      ) : null}
    </div>
  );
}

export interface FormSwitchProps {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function FormSwitch({ id, label, description, checked, onChange, disabled }: FormSwitchProps) {
  return (
    <div className="form-check form-switch d-flex align-items-start justify-content-between ps-0 gap-3">
      <div>
        <label className="form-check-label fw-medium small d-block" htmlFor={id} style={{ color: 'var(--nb-text)' }}>
          {label}
        </label>
        {description && <span className="small text-muted">{description}</span>}
      </div>
      <input
        className="form-check-input ms-0 flex-shrink-0"
        type="checkbox"
        role="switch"
        id={id}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        style={{ width: '2.5em', height: '1.35em', cursor: disabled ? 'not-allowed' : 'pointer' }}
      />
    </div>
  );
}
