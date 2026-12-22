import {
  FiArrowRight,
  FiBarChart2,
  FiCheckCircle,
  FiCreditCard,
  FiFileText,
  FiLock,
  FiRepeat,
  FiShield,
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { VirtualCard } from '../../components/banking/VirtualCard';
import { AlertBanner, Button, StatusBadge } from '../../components/common';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { DEMO_CARDS } from '../../data/demoData';
import { formatCurrency } from '../../utils/formatters';

const platformFeatures = [
  {
    icon: FiRepeat,
    title: 'Atomic Fund Transfers',
    description:
      'Simulated internal and beneficiary transfers executed inside transactional PostgreSQL locks with idempotency protection.',
  },
  {
    icon: FiCreditCard,
    title: 'Smart Card Controls',
    description:
      'Manage virtual and debit cards with masked previews, freeze/unfreeze controls, online toggles, and daily spend limits.',
  },
  {
    icon: FiBarChart2,
    title: 'Cash Flow Analytics',
    description:
      'Interactive income, expense, and category breakdowns designed for clarity on desktop, tablet, and mobile screens.',
  },
  {
    icon: FiFileText,
    title: 'Statements & History',
    description:
      'Searchable, sortable transaction ledgers with date-range summaries and CSV/PDF account statement export support.',
  },
];

const securityHighlights = [
  'Bcrypt password hashing & never-exposed credential fields',
  'Short-lived JWT access tokens + revocable httpOnly refresh cookies',
  'Role-based access control separating Customer and Admin workflows',
  'Zod validation on every REST route and PostgreSQL DECIMAL(15,2) ledgers',
];

export function LandingPage() {
  return (
    <div className="min-vh-100 d-flex flex-column bg-white">
      <PublicNavbar />

      <section className="nb-hero-panel py-5 py-lg-6">
        <div className="container py-4 py-lg-5">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div className="mb-3">
                <StatusBadge label="Simulated Portfolio Platform" tone="gold" dot />
              </div>
              <div className="nb-gold-accent-bar mb-3" />
              <h1 className="display-5 fw-bold mb-3" style={{ letterSpacing: '-0.02em', lineHeight: 1.15 }}>
                Modern digital banking built with institutional clarity.
              </h1>
              <p className="lead mb-4" style={{ color: 'rgba(255,255,255,0.78)', fontSize: '1.08rem' }}>
                NovaBank pairs a refined navy, white, and subtle gold interface with a clean full-stack TypeScript,
                Express, Prisma, and PostgreSQL architecture.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link to="/dashboard" className="text-decoration-none">
                  <Button variant="gold" size="lg" rightIcon={<FiArrowRight />}>
                    Explore Dashboard
                  </Button>
                </Link>
                <Link to="/components" className="text-decoration-none">
                  <Button
                    variant="outline-secondary"
                    size="lg"
                    className="text-white border-light border-opacity-50"
                  >
                    Browse UI Kit
                  </Button>
                </Link>
              </div>
              <div className="row g-3 mt-4 pt-2 border-top border-light border-opacity-10">
                <div className="col-4">
                  <div className="fs-4 fw-bold tabular-nums">14</div>
                  <div className="small text-white-50">Banking modules</div>
                </div>
                <div className="col-4">
                  <div className="fs-4 fw-bold tabular-nums">100%</div>
                  <div className="small text-white-50">TypeScript</div>
                </div>
                <div className="col-4">
                  <div className="fs-4 fw-bold tabular-nums">Demo</div>
                  <div className="small text-white-50">Fictional data</div>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div
                className="p-3 p-sm-4 rounded-4"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  backdropFilter: 'blur(8px)',
                }}
              >
                <div className="nb-card p-3 p-sm-4 text-dark">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                    <div>
                      <div className="small text-muted">Total Portfolio Balance</div>
                      <div className="fs-3 fw-bold tabular-nums" style={{ color: 'var(--nb-navy)' }}>
                        {formatCurrency(89581.25)}
                      </div>
                    </div>
                    <StatusBadge label="+6.4% MoM" tone="success" />
                  </div>

                  <div className="mb-3">
                    <VirtualCard card={DEMO_CARDS[0]} />
                  </div>

                  <div className="row g-2 small">
                    <div className="col-6">
                      <div className="rounded-3 p-2 px-3" style={{ backgroundColor: 'var(--nb-bg)' }}>
                        <div className="text-muted">Monthly Inflow</div>
                        <div className="fw-bold tabular-nums text-success">+{formatCurrency(10250)}</div>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="rounded-3 p-2 px-3" style={{ backgroundColor: 'var(--nb-bg)' }}>
                        <div className="text-muted">Monthly Outflow</div>
                        <div className="fw-bold tabular-nums" style={{ color: 'var(--nb-navy)' }}>
                          {formatCurrency(4780)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-5" style={{ backgroundColor: 'var(--nb-bg)' }}>
        <div className="container py-4">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: 620 }}>
            <div className="nb-gold-accent-bar mx-auto mb-3" />
            <h2 className="h3 fw-bold mb-2" style={{ color: 'var(--nb-navy)' }}>
              Built for everyday clarity and technical rigor
            </h2>
            <p className="text-muted mb-0">
              Every module uses a shared Bootstrap 5 design system and follows clean separation of concerns across
              frontend and backend layers.
            </p>
          </div>

          <div className="row g-4">
            {platformFeatures.map((feat) => {
              const Icon = feat.icon;
              return (
                <div className="col-md-6 col-lg-3" key={feat.title}>
                  <div className="nb-card nb-card-hover p-4 h-100">
                    <div className="nb-feature-icon mb-3">
                      <Icon size={21} />
                    </div>
                    <h3 className="h6 fw-semibold mb-2" style={{ color: 'var(--nb-navy)' }}>
                      {feat.title}
                    </h3>
                    <p className="small text-muted mb-0">{feat.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="security" className="py-5 bg-white">
        <div className="container py-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div className="d-inline-flex align-items-center gap-2 mb-3">
                <FiShield size={20} style={{ color: 'var(--nb-gold)' }} />
                <span className="small fw-semibold text-uppercase" style={{ color: 'var(--nb-navy)', letterSpacing: '0.07em' }}>
                  Engineering &amp; Safety Standards
                </span>
              </div>
              <h2 className="h3 fw-bold mb-3" style={{ color: 'var(--nb-navy)' }}>
                Security-first practices, zero real money at risk
              </h2>
              <p className="text-muted mb-4">
                NovaBank mirrors production fintech safeguards while operating strictly as an isolated simulation for
                software engineering portfolios and technical interviews.
              </p>
              <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                {securityHighlights.map((item) => (
                  <li key={item} className="d-flex align-items-start gap-2 small">
                    <FiCheckCircle size={17} className="flex-shrink-0 mt-1 text-success" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-lg-6">
              <div className="nb-card p-4 p-md-5" style={{ backgroundColor: 'var(--nb-navy-tint)', borderColor: 'var(--nb-border)' }}>
                <div className="d-flex align-items-center gap-3 mb-3">
                  <span
                    className="d-inline-flex align-items-center justify-content-center rounded-3"
                    style={{ width: 44, height: 44, backgroundColor: 'var(--nb-navy)', color: 'var(--nb-gold)' }}
                  >
                    <FiLock size={20} />
                  </span>
                  <div>
                    <h3 className="h6 fw-bold mb-0" style={{ color: 'var(--nb-navy)' }}>
                      Banking Simulation Notice
                    </h3>
                    <small className="text-muted">Portfolio Demonstration Only</small>
                  </div>
                </div>
                <AlertBanner
                  tone="warning"
                  message="All accounts, customer profiles, card numbers, and balances shown in NovaBank are entirely fictional. No real banking systems or payment networks are connected."
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="preview" className="py-5" style={{ backgroundColor: 'var(--nb-bg)' }}>
        <div className="container py-3">
          <div className="nb-hero-panel rounded-4 p-4 p-md-5 d-flex flex-wrap align-items-center justify-content-between gap-4">
            <div>
              <h2 className="h3 fw-bold mb-2">Explore the NovaBank interface</h2>
              <p className="mb-0 text-white-50">
                Inspect the responsive dashboard, interactive Recharts visualizations, sortable tables, and reusable
                UI design system.
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/dashboard" className="text-decoration-none">
                <Button variant="gold" size="lg" rightIcon={<FiArrowRight />}>
                  Launch Customer Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-auto py-4" style={{ backgroundColor: 'var(--nb-navy-deep)', color: 'rgba(255,255,255,0.72)' }}>
        <div className="container d-flex flex-wrap justify-content-between align-items-center gap-3 small">
          <div className="d-flex align-items-center gap-2">
            <span className="nb-brand-mark" style={{ width: 28, height: 28, fontSize: '0.85rem' }}>
              N
            </span>
            <span className="fw-semibold text-white">NovaBank</span>
          </div>
          <span>React · TypeScript · Bootstrap 5 · Express · Prisma · PostgreSQL</span>
          <span>Fictional demo data only</span>
        </div>
      </footer>
    </div>
  );
}
