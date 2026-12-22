import type { ReactNode } from 'react';
import { FiArrowDownRight, FiArrowUpRight } from 'react-icons/fi';

export interface CardProps {
  title?: string;
  subtitle?: string;
  headerAction?: ReactNode;
  footer?: ReactNode;
  hoverable?: boolean;
  paddingClass?: string;
  className?: string;
  children: ReactNode;
}

export function Card({
  title,
  subtitle,
  headerAction,
  footer,
  hoverable = false,
  paddingClass = 'p-4',
  className = '',
  children,
}: CardProps) {
  const hasHeader = Boolean(title || subtitle || headerAction);

  return (
    <section className={`nb-card ${hoverable ? 'nb-card-hover' : ''} ${className}`}>
      {hasHeader && (
        <header className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-4 pt-4 pb-3 border-bottom border-light-subtle">
          <div>
            {title && <h2 className="h6 fw-semibold mb-0 text-dark">{title}</h2>}
            {subtitle && <p className="small text-muted mb-0 mt-1">{subtitle}</p>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </header>
      )}
      <div className={paddingClass}>{children}</div>
      {footer && <footer className="px-4 py-3 border-top border-light-subtle bg-light-subtle rounded-bottom-3">{footer}</footer>}
    </section>
  );
}

export interface StatCardProps {
  label: string;
  value: string;
  icon: ReactNode;
  trendLabel?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
  accent?: 'navy' | 'gold' | 'success';
  helperText?: string;
}

export function StatCard({
  label,
  value,
  icon,
  trendLabel,
  trendDirection = 'neutral',
  accent = 'navy',
  helperText,
}: StatCardProps) {
  const iconBgMap = {
    navy: { bg: 'var(--nb-navy-tint)', color: 'var(--nb-navy)' },
    gold: { bg: 'var(--nb-gold-soft)', color: '#8a6619' },
    success: { bg: 'var(--nb-success-bg)', color: 'var(--nb-success)' },
  };
  const palette = iconBgMap[accent];

  const trendColor =
    trendDirection === 'up'
      ? 'text-success'
      : trendDirection === 'down'
        ? 'text-danger'
        : 'text-muted';

  return (
    <div className="nb-card nb-card-hover p-4 h-100 d-flex flex-column justify-content-between">
      <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
        <span className="small fw-medium text-muted">{label}</span>
        <span
          className="d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
          style={{ width: 40, height: 40, backgroundColor: palette.bg, color: palette.color }}
        >
          {icon}
        </span>
      </div>
      <div>
        <div className="fs-4 fw-bold tabular-nums mb-1" style={{ color: 'var(--nb-navy)' }}>
          {value}
        </div>
        {(trendLabel || helperText) && (
          <div className="d-flex flex-wrap align-items-center gap-2 small">
            {trendLabel && (
              <span className={`d-inline-flex align-items-center gap-1 fw-semibold ${trendColor}`}>
                {trendDirection === 'up' && <FiArrowUpRight size={14} />}
                {trendDirection === 'down' && <FiArrowDownRight size={14} />}
                {trendLabel}
              </span>
            )}
            {helperText && <span className="text-muted">{helperText}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
