import {
  FiActivity,
  FiCreditCard,
  FiFileText,
  FiHelpCircle,
  FiHome,
  FiLayers,
  FiList,
  FiRepeat,
  FiShield,
  FiUser,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { NavLink } from 'react-router-dom';

interface NavItem {
  label: string;
  to: string;
  icon: typeof FiHome;
}

const mainNav: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: FiHome },
  { label: 'Accounts', to: '/accounts', icon: FiLayers },
  { label: 'Transfers', to: '/transfers', icon: FiRepeat },
  { label: 'Beneficiaries', to: '/beneficiaries', icon: FiUsers },
  { label: 'Transactions', to: '/transactions', icon: FiList },
  { label: 'Statements', to: '/statements', icon: FiFileText },
  { label: 'Cards', to: '/cards', icon: FiCreditCard },
];

const accountNav: NavItem[] = [
  { label: 'Profile', to: '/profile', icon: FiUser },
  { label: 'FAQ Assistant', to: '/faq', icon: FiHelpCircle },
  { label: 'UI Components', to: '/components', icon: FiActivity },
];

export interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ collapsed, mobileOpen, onCloseMobile }: SidebarProps) {
  const renderItems = (items: NavItem[]) =>
    items.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onCloseMobile}
          title={collapsed ? item.label : undefined}
          className={({ isActive }) => `nb-nav-link ${isActive ? 'active' : ''}`}
        >
          <Icon size={18} className="nb-nav-icon flex-shrink-0" />
          {!collapsed && <span>{item.label}</span>}
        </NavLink>
      );
    });

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className={`nb-sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-mobile-open' : ''}`}
    >
      <div className="nb-sidebar-brand justify-content-between">
        <NavLink to="/" className="d-flex align-items-center gap-2 text-decoration-none text-white" onClick={onCloseMobile}>
          <span className="nb-brand-mark">N</span>
          {!collapsed && (
            <div className="lh-1">
              <div className="fw-bold fs-6">NovaBank</div>
              <small style={{ color: 'rgba(201,162,75,0.9)', fontSize: '0.68rem', letterSpacing: '0.06em' }}>
                PRIVATE DIGITAL
              </small>
            </div>
          )}
        </NavLink>
        <button
          type="button"
          className="btn btn-sm text-white-50 d-lg-none p-1"
          aria-label="Close navigation menu"
          onClick={onCloseMobile}
        >
          <FiX size={20} />
        </button>
      </div>

      <nav className="flex-grow-1 overflow-y-auto py-2">
        {!collapsed && <div className="nb-nav-section-label">Banking</div>}
        {renderItems(mainNav)}
        {!collapsed && <div className="nb-nav-section-label mt-2">Workspace</div>}
        {renderItems(accountNav)}
      </nav>

      <div className="p-3 border-top border-light border-opacity-10">
        {collapsed ? (
          <div className="d-flex justify-content-center" title="Simulated Portfolio Environment">
            <FiShield size={18} style={{ color: 'var(--nb-gold)' }} />
          </div>
        ) : (
          <div
            className="rounded-3 p-3 small"
            style={{ backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(201,162,75,0.28)' }}
          >
            <div className="d-flex align-items-center gap-2 fw-semibold text-white mb-1">
              <FiShield size={15} style={{ color: 'var(--nb-gold)' }} />
              <span>Simulation Mode</span>
            </div>
            <p className="mb-0" style={{ color: 'rgba(255,255,255,0.68)', fontSize: '0.75rem' }}>
              Fictional customer data &amp; balances for portfolio demos only.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
