import { useMemo, useState } from 'react';
import {
  FiArrowDownLeft,
  FiArrowUpRight,
  FiCreditCard,
  FiDownload,
  FiPlus,
  FiRepeat,
  FiSearch,
  FiTrendingUp,
  FiUsers,
} from 'react-icons/fi';
import { AccountCard } from '../../components/banking/AccountCard';
import { VirtualCard } from '../../components/banking/VirtualCard';
import { CashFlowChart, SpendingBreakdownChart } from '../../components/charts/DashboardCharts';
import {
  AlertBanner,
  Button,
  Card,
  DataTable,
  FormInput,
  FormSelect,
  StatCard,
  StatusBadge,
  type TableColumn,
} from '../../components/common';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  DEMO_ACCOUNTS,
  DEMO_CARDS,
  DEMO_CASH_FLOW,
  DEMO_CUSTOMER,
  DEMO_SPENDING_BREAKDOWN,
  DEMO_TRANSACTIONS,
  type DemoTransaction,
} from '../../data/demoData';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function CustomerDashboardPage() {
  const { notify } = useToast();
  const { user } = useAuth();
  const greetingName = user?.profile?.firstName ?? DEMO_CUSTOMER.firstName;
  const [selectedCardIdx, setSelectedCardIdx] = useState(0);
  const [search, setSearch] = useState('');
  const [directionFilter, setDirectionFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const totalBalance = useMemo(
    () => DEMO_ACCOUNTS.reduce((sum, acc) => sum + acc.balance, 0),
    []
  );

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DEMO_TRANSACTIONS.filter((tx) => {
      const matchesSearch =
        !q ||
        tx.counterparty.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q) ||
        tx.reference.toLowerCase().includes(q);
      const matchesDirection = directionFilter === 'ALL' || tx.direction === directionFilter;
      const matchesCategory = categoryFilter === 'ALL' || tx.category === categoryFilter;
      return matchesSearch && matchesDirection && matchesCategory;
    });
  }, [search, directionFilter, categoryFilter]);

  const columns: TableColumn<DemoTransaction>[] = [
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      sortValue: (row) => row.date,
      render: (row) => <span className="text-muted tabular-nums text-nowrap">{formatDate(row.date)}</span>,
    },
    {
      key: 'counterparty',
      header: 'Description',
      sortable: true,
      sortValue: (row) => row.counterparty,
      render: (row) => (
        <div className="d-flex align-items-center gap-2">
          <span
            className="rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: 34,
              height: 34,
              backgroundColor: row.direction === 'CREDIT' ? 'var(--nb-success-bg)' : 'var(--nb-navy-tint)',
              color: row.direction === 'CREDIT' ? 'var(--nb-success)' : 'var(--nb-navy)',
            }}
          >
            {row.direction === 'CREDIT' ? <FiArrowDownLeft size={15} /> : <FiArrowUpRight size={15} />}
          </span>
          <div>
            <div className="fw-semibold text-dark">{row.counterparty}</div>
            <div className="small text-muted">{row.description}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortable: true,
      sortValue: (row) => row.category,
      render: (row) => <StatusBadge label={row.category} tone="neutral" />,
    },
    {
      key: 'account',
      header: 'Account',
      render: (row) => <span className="small text-muted">{row.account}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (row) => row.status,
      render: (row) => (
        <StatusBadge
          label={row.status}
          tone={row.status === 'Completed' ? 'success' : 'warning'}
          dot
        />
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortable: true,
      sortValue: (row) => (row.direction === 'CREDIT' ? row.amount : -row.amount),
      render: (row) => (
        <span
          className={`fw-bold tabular-nums text-nowrap ${
            row.direction === 'CREDIT' ? 'text-success' : 'text-dark'
          }`}
        >
          {row.direction === 'CREDIT' ? '+' : '-'}
          {formatCurrency(row.amount)}
        </span>
      ),
    },
  ];

  const activeCard = DEMO_CARDS[selectedCardIdx];

  return (
    <AppShell pageTitle="Customer Dashboard">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="h4 fw-bold mb-1" style={{ color: 'var(--nb-navy)' }}>
            Good afternoon, {greetingName}
          </h2>
          <p className="text-muted small mb-0">
            Here is your fictional portfolio overview across {DEMO_ACCOUNTS.length} active accounts.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Button
            variant="outline-navy"
            leftIcon={<FiDownload size={16} />}
            onClick={() =>
              notify({
                tone: 'info',
                title: 'Statement preview ready',
                message: 'PDF/CSV exports will be connected in Phase 4.',
              })
            }
          >
            Statements
          </Button>
          <Button
            variant="outline-navy"
            leftIcon={<FiUsers size={16} />}
            onClick={() =>
              notify({
                tone: 'info',
                title: 'Beneficiaries module',
                message: 'Saved payees CRUD will be connected to PostgreSQL next.',
              })
            }
          >
            Add Payee
          </Button>
          <Button
            variant="gold"
            leftIcon={<FiRepeat size={16} />}
            onClick={() =>
              notify({
                tone: 'success',
                title: 'Transfer workflow preview',
                message: 'Atomic simulated transfers launch in the Transfers phase.',
              })
            }
          >
            New Transfer
          </Button>
        </div>
      </div>

      <AlertBanner
        tone="info"
        className="mb-4"
        title="Simulated Portfolio Dashboard"
        message="All balances, cards, and transactions shown below use fictional demo data for UI/architecture review."
      />

      {/* KPI Row */}
      <div className="row g-3 g-md-4 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Total Balance"
            value={formatCurrency(totalBalance)}
            icon={<FiTrendingUp size={20} />}
            accent="navy"
            trendLabel="+6.4%"
            trendDirection="up"
            helperText="vs last month"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Monthly Income"
            value={formatCurrency(10250)}
            icon={<FiArrowDownLeft size={20} />}
            accent="success"
            trendLabel="+6.3%"
            trendDirection="up"
            helperText="December"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Monthly Spending"
            value={formatCurrency(4780)}
            icon={<FiArrowUpRight size={20} />}
            accent="gold"
            trendLabel="-7.9%"
            trendDirection="down"
            helperText="lower spend"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Active Cards"
            value={`${DEMO_CARDS.length} Cards`}
            icon={<FiCreditCard size={20} />}
            accent="navy"
            helperText="1 Debit · 1 Virtual"
          />
        </div>
      </div>

      {/* Charts Row */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-xl-8">
          <Card
            title="Cash Flow Overview"
            subtitle="6-month income vs. expenses (simulated USD)"
            headerAction={
              <div className="d-flex align-items-center gap-3 small text-muted">
                <span className="d-inline-flex align-items-center gap-1">
                  <span style={{ width: 10, height: 10, borderRadius: 99, backgroundColor: '#102B52', display: 'inline-block' }} />
                  Income
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                  <span style={{ width: 10, height: 10, borderRadius: 99, backgroundColor: '#C9A24B', display: 'inline-block' }} />
                  Expenses
                </span>
              </div>
            }
          >
            <CashFlowChart data={DEMO_CASH_FLOW} />
          </Card>
        </div>

        <div className="col-12 col-xl-4">
          <Card title="Spending Breakdown" subtitle="December categories">
            <SpendingBreakdownChart data={DEMO_SPENDING_BREAKDOWN} />
          </Card>
        </div>
      </div>

      {/* Accounts & Cards Row */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-xl-8">
          <Card
            title="Your Accounts"
            subtitle="Click any account to inspect its demo summary"
            headerAction={
              <Button
                variant="outline-navy"
                size="sm"
                leftIcon={<FiPlus size={14} />}
                onClick={() =>
                  notify({
                    tone: 'info',
                    title: 'Open simulated account',
                    message: 'Account creation will persist to PostgreSQL in Phase 2.',
                  })
                }
              >
                New Account
              </Button>
            }
          >
            <div className="row g-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <div className="col-12 col-md-6 col-xxl-4" key={acc.id}>
                  <AccountCard
                    account={acc}
                    onSelect={(selected) =>
                      notify({
                        tone: 'info',
                        title: selected.nickname,
                        message: `${selected.accountType} ${selected.maskedNumber} · Available ${formatCurrency(selected.balance)}`,
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="col-12 col-xl-4">
          <Card
            title="My Cards"
            subtitle="Masked previews only"
            headerAction={
              <div className="btn-group btn-group-sm" role="group" aria-label="Select card">
                {DEMO_CARDS.map((card, idx) => (
                  <button
                    key={card.id}
                    type="button"
                    className={`btn ${idx === selectedCardIdx ? 'btn-nb-navy' : 'btn-outline-secondary'}`}
                    onClick={() => setSelectedCardIdx(idx)}
                  >
                    •••• {card.lastFour}
                  </button>
                ))}
              </div>
            }
          >
            <VirtualCard card={activeCard} />
            <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top small">
              <div>
                <div className="text-muted">Daily limit</div>
                <div className="fw-bold tabular-nums">{formatCurrency(activeCard.dailyLimit)}</div>
              </div>
              <StatusBadge label={activeCard.status === 'ACTIVE' ? 'Active' : 'Frozen'} tone="success" dot />
            </div>
          </Card>
        </div>
      </div>

      {/* Transactions Table */}
      <Card
        title="Recent Transactions"
        subtitle={`Showing ${filteredTransactions.length} of ${DEMO_TRANSACTIONS.length} demo entries`}
        paddingClass="p-0"
        headerAction={
          <div className="d-flex flex-wrap gap-2">
            <div style={{ width: 200 }}>
              <FormInput
                placeholder="Search merchant or ref..."
                leftIcon={<FiSearch size={14} />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search transactions"
              />
            </div>
            <div style={{ width: 130 }}>
              <FormSelect
                value={directionFilter}
                onChange={(e) => setDirectionFilter(e.target.value)}
                aria-label="Filter by direction"
                options={[
                  { label: 'All Types', value: 'ALL' },
                  { label: 'Income', value: 'CREDIT' },
                  { label: 'Expenses', value: 'DEBIT' },
                ]}
              />
            </div>
            <div style={{ width: 145 }}>
              <FormSelect
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                options={[
                  { label: 'All Categories', value: 'ALL' },
                  { label: 'Deposit', value: 'Deposit' },
                  { label: 'Transfer', value: 'Transfer' },
                  { label: 'Utilities', value: 'Utilities' },
                  { label: 'Dining', value: 'Dining' },
                  { label: 'Travel', value: 'Travel' },
                  { label: 'Card', value: 'Card' },
                ]}
              />
            </div>
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={filteredTransactions}
          rowKey={(row) => row.id}
          initialSortKey="date"
          initialSortDirection="desc"
        />
      </Card>
    </AppShell>
  );
}
