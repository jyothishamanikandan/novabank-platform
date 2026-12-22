import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'navy' | 'gold' | 'outline-navy' | 'outline-secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  navy: 'btn-nb-navy',
  gold: 'btn-nb-gold',
  'outline-navy': 'btn-nb-outline-navy',
  'outline-secondary': 'btn-outline-secondary',
  ghost: 'btn-nb-ghost',
  danger: 'btn-danger',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'btn-sm px-3 py-1',
  md: 'px-3 py-2',
  lg: 'btn-lg px-4 py-2',
};

export function Button({
  variant = 'navy',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`btn d-inline-flex align-items-center justify-content-center gap-2 rounded-3 ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-100' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
