export type BadgeTone = 'navy' | 'gold' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

const badgeStyles: Record<BadgeTone, string> = {
  navy: 'text-white',
  gold: 'nb-badge-gold',
  success: 'bg-success-subtle text-success border border-success-subtle',
  warning: 'bg-warning-subtle text-warning border border-warning-subtle',
  danger: 'bg-danger-subtle text-danger border border-danger-subtle',
  info: 'bg-primary-subtle text-primary border border-primary-subtle',
  neutral: 'bg-light text-secondary border',
};

const dotColors: Record<BadgeTone, string> = {
  navy: '#ffffff',
  gold: '#c9a24b',
  success: '#15803d',
  warning: '#a16207',
  danger: '#b91c1c',
  info: '#1d4ed8',
  neutral: '#64748b',
};

export function StatusBadge({ label, tone = 'neutral', dot = false, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`badge rounded-pill px-2 py-1 d-inline-flex align-items-center gap-1 fw-semibold ${badgeStyles[tone]} ${className}`}
      style={{
        fontSize: '0.73rem',
        letterSpacing: '0.01em',
        ...(tone === 'navy' ? { backgroundColor: 'var(--nb-navy)' } : {}),
      }}
    >
      {dot && (
        <span
          aria-hidden="true"
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            backgroundColor: dotColors[tone],
          }}
        />
      )}
      {label}
    </span>
  );
}
