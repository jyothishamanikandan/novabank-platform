import { useState } from 'react';
import { FiBell, FiChevronsLeft, FiChevronsRight, FiLogOut, FiMenu, FiSearch } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { DEMO_CUSTOMER } from '../../data/demoData';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../common/StatusBadge';

export interface TopbarProps {
  pageTitle: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
}

export function Topbar({ pageTitle, collapsed, onToggleCollapse, onOpenMobile }: TopbarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const { notify } = useToast();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const displayName = user?.profile
    ? `${user.profile.firstName} ${user.profile.lastName}`
    : user?.email ?? DEMO_CUSTOMER.fullName;
  const initials = user?.profile
    ? `${user.profile.firstName[0] ?? ''}${user.profile.lastName[0] ?? ''}`.toUpperCase()
    : DEMO_CUSTOMER.initials;
  const roleLabel = user ? (user.role === 'ADMIN' ? 'Administrator' : 'Customer') : DEMO_CUSTOMER.tier;

  const handleLogout = async () => {
    await logout();
    notify({ tone: 'info', title: 'Signed out', message: 'Your session has been securely ended.' });
    navigate('/login', { replace: true });
  };

  return (
    <header className="nb-topbar d-flex align-items-center justify-content-between px-3 px-md-4 gap-3">
      <div className="d-flex align-items-center gap-2 min-w-0">
        <button
          type="button"
          className="btn btn-sm btn-nb-ghost d-lg-none p-2"
          aria-label="Open navigation menu"
          onClick={onOpenMobile}
        >
          <FiMenu size={20} />
        </button>

        <button
          type="button"
          className="btn btn-sm btn-nb-ghost d-none d-lg-inline-flex p-2"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggleCollapse}
        >
          {collapsed ? <FiChevronsRight size={19} /> : <FiChevronsLeft size={19} />}
        </button>

        <h1 className="h6 fw-bold mb-0 text-truncate" style={{ color: 'var(--nb-navy)' }}>
          {pageTitle}
        </h1>
      </div>

      <div className="d-flex align-items-center gap-2 gap-md-3">
        <div className="nb-input-icon-wrap d-none d-md-block" style={{ width: 240 }}>
          <span className="nb-input-icon-left">
            <FiSearch size={15} />
          </span>
          <input
            type="search"
            className="form-control form-control-sm nb-form-control nb-input-has-left"
            placeholder="Search transactions..."
            aria-label="Quick search"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                notify({
                  tone: 'info',
                  title: 'Quick search ready',
                  message: `Filtered demo query: "${e.currentTarget.value.trim()}"`,
                });
              }
            }}
          />
        </div>

        <span className="d-none d-xl-inline-flex">
          <StatusBadge label="Simulated Data" tone="gold" dot />
        </span>

        <div className="position-relative">
          <button
            type="button"
            className="btn btn-sm btn-nb-ghost position-relative p-2 rounded-circle"
            aria-label="Notifications"
            aria-expanded={notifOpen}
            onClick={() => setNotifOpen((prev) => !prev)}
          >
            <FiBell size={19} />
            <span
              className="position-absolute top-0 start-100 translate-middle p-1 rounded-circle"
              style={{ backgroundColor: 'var(--nb-gold)', transform: 'translate(-90%, 25%)' }}
            />
          </button>

          {notifOpen && (
            <div
              className="nb-card position-absolute end-0 mt-2 p-3"
              style={{ width: 300, zIndex: 1050, boxShadow: 'var(--nb-shadow-md)' }}
            >
              <div className="d-flex align-items-center justify-content-between mb-2">
                <strong className="small">Notifications</strong>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none small"
                  onClick={() => {
                    setNotifOpen(false);
                    notify({ tone: 'success', title: 'All caught up', message: 'Notifications marked as read.' });
                  }}
                >
                  Mark read
                </button>
              </div>
              <div className="small border-top pt-2 d-flex flex-column gap-2">
                <div>
                  <div className="fw-semibold">Payroll deposit received</div>
                  <div className="text-muted">+$5,125.00 in Everyday Checking · Dec 19</div>
                </div>
                <div className="border-top pt-2">
                  <div className="fw-semibold">Virtual card ready</div>
                  <div className="text-muted">Mastercard ending in 7319 is active.</div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="d-flex align-items-center gap-2 ps-2 border-start">
          <div
            className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold small flex-shrink-0"
            style={{
              width: 36,
              height: 36,
              backgroundColor: 'var(--nb-navy)',
              color: '#ffffff',
              border: '2px solid var(--nb-gold)',
            }}
          >
            {initials}
          </div>
          <div className="d-none d-sm-block lh-sm">
            <div className="small fw-semibold">{displayName}</div>
            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
              {roleLabel}
            </div>
          </div>
          {isAuthenticated && (
            <button
              type="button"
              className="btn btn-sm btn-nb-ghost p-2 ms-1"
              title="Sign out"
              aria-label="Sign out"
              onClick={() => void handleLogout()}
            >
              <FiLogOut size={17} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
