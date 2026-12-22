import { FiAlertCircle, FiCheckCircle, FiDatabase, FiShield } from 'react-icons/fi';

interface StatusBadgeProps {
  label: string;
  tone: 'navy' | 'gold' | 'success' | 'warning' | 'danger' | 'neutral';
}

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  const classMap: Record<StatusBadgeProps['tone'], string> = {
    navy: 'bg-primary text-white',
    gold: 'nb-badge-gold',
    success: 'bg-success-subtle text-success border border-success-subtle',
    warning: 'bg-warning-subtle text-warning border border-warning-subtle',
    danger: 'bg-danger-subtle text-danger border border-danger-subtle',
    neutral: 'bg-light text-secondary border',
  };

  return <span className={`badge rounded-pill px-3 py-2 fw-semibold ${classMap[tone]}`}>{label}</span>;
}

export function FoundationChecklist() {
  const items = [
    {
      icon: FiShield,
      title: 'Express + TypeScript API',
      detail: 'Helmet, CORS, request IDs, Zod validation, centralized error envelope, and Swagger UI at /api/docs.',
    },
    {
      icon: FiDatabase,
      title: 'PostgreSQL + Prisma Schema',
      detail: 'DECIMAL(15, 2) monetary fields, double-entry ledger relations, refresh tokens, cards, audit logs, and FAQ items.',
    },
    {
      icon: FiCheckCircle,
      title: 'Navy, White & Gold Design System',
      detail: 'Bootstrap 5 foundation with custom tokens, tabular numerals, and reusable UI primitives.',
    },
    {
      icon: FiAlertCircle,
      title: 'Simulation Safety Notice',
      detail: 'Portfolio demonstration only. Uses fictional customers and simulated balances — no real banking integrations.',
    },
  ];

  return (
    <div className="row g-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div className="col-md-6" key={item.title}>
            <div className="nb-card h-100 p-4">
              <div className="d-flex align-items-start gap-3">
                <div
                  className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                  style={{
                    width: 42,
                    height: 42,
                    backgroundColor: 'var(--nb-gold-soft)',
                    color: 'var(--nb-navy)',
                  }}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <h3 className="h6 fw-semibold mb-1">{item.title}</h3>
                  <p className="text-muted small mb-0">{item.detail}</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
