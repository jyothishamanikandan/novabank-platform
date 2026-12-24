import { FiBriefcase, FiCreditCard, FiTrendingUp } from 'react-icons/fi';
import type { DashboardAccount } from '../../types/dashboard';
import { formatCurrency } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

export interface AccountCardProps {
  account: DashboardAccount;
  onSelect?: (account: DashboardAccount) => void;
}

export function AccountCard({ account, onSelect }: AccountCardProps) {
  const Icon =
    account.accountType === 'SAVINGS'
      ? FiTrendingUp
      : account.accountType === 'BUSINESS'
        ? FiBriefcase
        : FiCreditCard;

  return (
    <div
      className="nb-card nb-card-hover p-3 h-100 d-flex flex-column justify-content-between"
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onClick={onSelect ? () => onSelect(account) : undefined}
      onKeyDown={
        onSelect
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(account);
              }
            }
          : undefined
      }
      style={{ cursor: onSelect ? 'pointer' : 'default' }}
    >
      <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
        <div className="d-flex align-items-center gap-2">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
            style={{ width: 38, height: 38, backgroundColor: 'var(--nb-navy-tint)', color: 'var(--nb-navy)' }}
          >
            <Icon size={18} />
          </span>
          <div>
            <div className="fw-semibold small">{account.nickname}</div>
            <div className="text-muted tabular-nums" style={{ fontSize: '0.75rem' }}>
              {account.accountType} · {account.maskedNumber}
            </div>
          </div>
        </div>
        <StatusBadge
          label={
            account.status === 'ACTIVE'
              ? 'Active'
              : account.status === 'FROZEN'
                ? 'Frozen'
                : 'Closed'
          }
          tone={
            account.status === 'ACTIVE'
              ? 'success'
              : account.status === 'FROZEN'
                ? 'warning'
                : 'neutral'
          }
          dot
        />
      </div>

      <div className="d-flex align-items-end justify-content-between">
        <div>
          <div className="text-muted" style={{ fontSize: '0.72rem' }}>
            Available Balance
          </div>
          <div className="fs-5 fw-bold tabular-nums" style={{ color: 'var(--nb-navy)' }}>
            {formatCurrency(account.balance, account.currency)}
          </div>
        </div>
        <div className="text-end text-muted" style={{ fontSize: '0.72rem' }}>
          Daily limit
          <div className="fw-semibold tabular-nums text-dark">
            {formatCurrency(account.dailyLimit, account.currency)}
          </div>
        </div>
      </div>
    </div>
  );
}
