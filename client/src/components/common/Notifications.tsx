import type { ReactNode } from 'react';
import { FiAlertTriangle, FiCheckCircle, FiInbox, FiInfo, FiX, FiXCircle } from 'react-icons/fi';

export type NotificationTone = 'info' | 'success' | 'warning' | 'danger';

export interface AlertBannerProps {
  tone?: NotificationTone;
  title?: string;
  message: string;
  dismissible?: boolean;
  onDismiss?: () => void;
  className?: string;
}

const toneMeta: Record<
  NotificationTone,
  { bg: string; border: string; color: string; Icon: typeof FiInfo }
> = {
  info: {
    bg: 'var(--nb-info-bg)',
    border: '#bfdbfe',
    color: 'var(--nb-info)',
    Icon: FiInfo,
  },
  success: {
    bg: 'var(--nb-success-bg)',
    border: '#bbf7d0',
    color: 'var(--nb-success)',
    Icon: FiCheckCircle,
  },
  warning: {
    bg: 'var(--nb-warning-bg)',
    border: '#f3d999',
    color: '#8a6112',
    Icon: FiAlertTriangle,
  },
  danger: {
    bg: 'var(--nb-danger-bg)',
    border: '#fecaca',
    color: 'var(--nb-danger)',
    Icon: FiXCircle,
  },
};

export function AlertBanner({
  tone = 'info',
  title,
  message,
  dismissible = false,
  onDismiss,
  className = '',
}: AlertBannerProps) {
  const { bg, border, color, Icon } = toneMeta[tone];

  return (
    <div
      role="alert"
      className={`d-flex align-items-start gap-3 rounded-3 px-3 py-3 ${className}`}
      style={{ backgroundColor: bg, border: `1px solid ${border}` }}
    >
      <Icon size={18} className="flex-shrink-0 mt-1" style={{ color }} />
      <div className="flex-grow-1 small" style={{ color: 'var(--nb-text)' }}>
        {title && <strong className="d-block mb-1">{title}</strong>}
        <span>{message}</span>
      </div>
      {dismissible && onDismiss && (
        <button
          type="button"
          className="btn btn-sm btn-nb-ghost p-1"
          aria-label="Dismiss notification"
          onClick={onDismiss}
        >
          <FiX size={16} />
        </button>
      )}
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="text-center py-5 px-3">
      <div
        className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle"
        style={{ width: 56, height: 56, backgroundColor: 'var(--nb-navy-tint)', color: 'var(--nb-navy)' }}
      >
        {icon ?? <FiInbox size={24} />}
      </div>
      <h3 className="h6 fw-semibold mb-1">{title}</h3>
      <p className="text-muted small mb-3 mx-auto" style={{ maxWidth: 360 }}>
        {description}
      </p>
      {action}
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="d-flex align-items-center justify-content-center gap-2 py-4 text-muted small">
      <span className="spinner-border spinner-border-sm" role="status" style={{ color: 'var(--nb-navy)' }} />
      <span>{label}</span>
    </div>
  );
}
