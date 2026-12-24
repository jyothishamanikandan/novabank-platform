import { FiWifi } from 'react-icons/fi';
import type { DashboardCard } from '../../types/dashboard';

export interface VirtualCardProps {
  card: Pick<
    DashboardCard,
    'cardType' | 'maskedNumber' | 'cardholderName' | 'expiry' | 'brand' | 'variant'
  >;
}

export function VirtualCard({ card }: VirtualCardProps) {
  return (
    <div className={`nb-bank-card ${card.variant === 'gold' ? 'nb-bank-card-gold' : ''}`}>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <div className="d-flex align-items-center gap-2">
          <div className="nb-card-chip" aria-hidden="true" />
          <FiWifi size={18} style={{ opacity: 0.78, transform: 'rotate(90deg)' }} />
        </div>
        <span className="small fw-semibold text-uppercase" style={{ letterSpacing: '0.09em', color: 'var(--nb-gold)' }}>
          {card.cardType}
        </span>
      </div>

      <div className="fs-6 fw-semibold tabular-nums mb-4" style={{ letterSpacing: '0.16em' }}>
        {card.maskedNumber}
      </div>

      <div className="d-flex align-items-end justify-content-between gap-2">
        <div>
          <div style={{ fontSize: '0.62rem', opacity: 0.65, letterSpacing: '0.08em' }}>CARDHOLDER</div>
          <div className="small fw-semibold">{card.cardholderName}</div>
        </div>
        <div>
          <div style={{ fontSize: '0.62rem', opacity: 0.65, letterSpacing: '0.08em' }}>EXPIRES</div>
          <div className="small fw-semibold tabular-nums">{card.expiry}</div>
        </div>
        <div className="fw-bold fst-italic" style={{ letterSpacing: '0.04em' }}>
          {card.brand}
        </div>
      </div>
    </div>
  );
}
