import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { getDashboardSummary } from '../../api/dashboardApi';
import { extractApiErrorMessage } from '../../api/client';
import { AccountCard } from '../../components/banking/AccountCard';
import { VirtualCard } from '../../components/banking/VirtualCard';
import { CashFlowChart, SpendingBreakdownChart } from '../../components/charts/DashboardCharts';
import {
  AlertBanner,
  Button,
  Card,
  DataTable,
  EmptyState,
  FormInput,
  FormSelect,
  LoadingSpinner,
  StatCard,
  StatusBadge,
  type TableColumn,
} from '../../components/common';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { DashboardSummary, DashboardTransaction } from '../../types/dashboard';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function CustomerDashboardPage() {
  const { notify } = useToast();
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [directionFilter, setDirectionFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const summary = await getDashboardSummary();
      setDashboard(summary);
    } catch (requestError) {
      setError(
        extractApiErrorMessage(requestError, 'Unable to load your dashboard. Please try again.')
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const filteredTransactions = useMemo(() => {
    if (!dashboard) return [];
    const q = search.trim().toLowerCase();
    return dashboard.recentTransactions.filter((tx) => {
      const matchesSearch =
        !q ||
        tx.counterparty.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q) ||
        tx.reference.toLowerCase().includes(q);
      const matchesDirection = directionFilter === 'ALL' || tx.direction === directionFilter;
      const matchesCategory = categoryFilter === 'ALL' || tx.category === categoryFilter;
      return matchesSearch && matchesDirection && matchesCategory;
    });
  }, [dashboard, search, directionFilter, categoryFilter]);

  const columns: TableColumn<DashboardTransaction>[] = [
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      sortValue: (row) => row.date,
      render: (row) => (
        <span className="text-muted tabular-nums text-nowrap">{formatDate(row.date)}</span>
      ),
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
              backgroundColor:
                row.direction === 'CREDIT' ? 'var(--nb-success-bg)' : 'var(--nb-navy-tint)',
              color: row.direction === 'CREDIT' ? 'var(--nb-success)' : 'var(--nb-navy)',
            }}
          >
            {row.direction === 'CREDIT' ? (
              <FiArrowDownLeft size={15} />
            ) : (
              <FiArrowUpRight size={15} />
            )}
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
      render: (row) => <StatusBadge label={row.status} tone="success" dot />,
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
          {formatCurrency(row.amount, dashboard?.totals.currency)}
        </span>
      ),
    },
  ];

  const activeCard = dashboard?.cards.find((card) => card.id === selectedCardId) ?? dashboard?.cards[0];
  const activeCardAccount = activeCard
    ? dashboard?.accounts.find((account) => account.id === activeCard.accountId)
    : undefined;
  const debitCardCount = dashboard?.cards.filter((card) => card.cardType === 'DEBIT').length ?? 0;
  const virtualCardCount =
    dashboard?.cards.filter((card) => card.cardType === 'VIRTUAL').length ?? 0;
  const greetingName = user?.profile?.firstName;

  return (
    <AppShell pageTitle="Customer Dashboard">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="h4 fw-bold mb-1" style={{ color: 'var(--nb-navy)' }}>
            Good afternoon{greetingName ? `, ${greetingName}` : ''}
          </h2>
          <p className="text-muted small mb-0">
            {dashboard
              ? `Here is your portfolio overview across ${dashboard.totals.activeAccountsCount} active account${dashboard.totals.activeAccountsCount === 1 ? '' : 's'}.`
              : 'Your account overview.'}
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

      {isLoading && !dashboard && <LoadingSpinner label="Loading your dashboard..." />}

      {error && (
        <div className="mb-4">
          <AlertBanner tone="danger" title="Dashboard unavailable" message={error} />
          <div className="mt-2">
            <Button variant="outline-navy" onClick={() => void loadDashboard()} disabled={isLoading}>
              {isLoading ? 'Retrying...' : 'Retry'}
            </Button>
          </div>
        </div>
      )}

      {dashboard && (
        <>
          <AlertBanner
            tone="info"
            className="mb-4"
            title="Simulated Portfolio Dashboard"
            message="Balances, cards, and transaction activity are loaded from your NovaBank account."
          />

          <div className="row g-3 g-md-4 mb-4">
            <div className="col-12 col-sm-6 col-xl-3">
              <StatCard
                label="Total Balance"
                value={formatCurrency(dashboard.totals.totalBalance, dashboard.totals.currency)}
                icon={<FiTrendingUp size={20} />}
                accent="navy"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <StatCard
                label="Monthly Income"
                value={formatCurrency(dashboard.totals.monthlyIncome, dashboard.totals.currency)}
                icon={<FiArrowDownLeft size={20} />}
                accent="success"
                helperText="This month"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <StatCard
                label="Monthly Spending"
                value={formatCurrency(dashboard.totals.monthlyExpenses, dashboard.totals.currency)}
                icon={<FiArrowUpRight size={20} />}
                accent="gold"
                helperText="This month"
              />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <StatCard
                label="Active Cards"
                value={`${dashboard.totals.activeCardsCount} Cards`}
                icon={<FiCreditCard size={20} />}
                accent="navy"
                helperText={
                  dashboard.cards.length
                    ? `${debitCardCount} Debit · ${virtualCardCount} Virtual`
                    : 'No cards issued'
                }
              />
            </div>
          </div>

          <div className="row g-4 mb-4">
            <div className="col-12 col-xl-8">
              <Card
                title="Cash Flow Overview"
                subtitle={`${dashboard.cashFlowSeries.length}-month income vs. expenses · ${dashboard.totals.currency}`}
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
                {dashboard.cashFlowSeries.length > 0 ? (
                  <CashFlowChart
                    data={dashboard.cashFlowSeries}
                    currency={dashboard.totals.currency}
                  />
                ) : (
                  <EmptyState
                    title="No cash flow data"
                    description="There is no cash flow history to chart yet."
                  />
                )}
              </Card>
            </div>

            <div className="col-12 col-xl-4">
              <Card title="Spending Breakdown" subtitle="This month's categories">
                {dashboard.spendingBreakdown.length > 0 ? (
                  <SpendingBreakdownChart
                    data={dashboard.spendingBreakdown}
                    currency={dashboard.totals.currency}
                  />
                ) : (
                  <EmptyState
                    title="No spending this month"
                    description="Transactions will appear here when spending is recorded."
                  />
                )}
              </Card>
            </div>
          </div>

          <div className="row g-4 mb-4">
            <div className="col-12 col-xl-8">
              <Card
                title="Your Accounts"
                subtitle="Select an account to inspect its summary"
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
                {dashboard.accounts.length > 0 ? (
                  <div className="row g-3">
                    {dashboard.accounts.map((account) => (
                      <div className="col-12 col-md-6 col-xxl-4" key={account.id}>
                        <AccountCard
                          account={account}
                          onSelect={(selected) =>
                            notify({
                              tone: 'info',
                              title: selected.nickname,
                              message: `${selected.accountType} ${selected.maskedNumber} · Available ${formatCurrency(selected.balance, selected.currency)}`,
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="No accounts yet"
                    description="Your accounts will appear here when they are available."
                  />
                )}
              </Card>
            </div>

            <div className="col-12 col-xl-4">
              <Card
                title="My Cards"
                subtitle="Masked previews only"
                headerAction={
                  dashboard.cards.length > 0 ? (
                    <div className="btn-group btn-group-sm" role="group" aria-label="Select card">
                      {dashboard.cards.map((card) => (
                        <button
                          key={card.id}
                          type="button"
                          className={`btn ${
                            card.id === (activeCard?.id ?? null)
                              ? 'btn-nb-navy'
                              : 'btn-outline-secondary'
                          }`}
                          onClick={() => setSelectedCardId(card.id)}
                        >
                          •••• {card.lastFour}
                        </button>
                      ))}
                    </div>
                  ) : null
                }
              >
                {activeCard ? (
                  <>
                    <VirtualCard card={activeCard} />
                    <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top small">
                      <div>
                        <div className="text-muted">Daily limit</div>
                        <div className="fw-bold tabular-nums">
                          {formatCurrency(
                            activeCard.dailyLimit,
                            activeCardAccount?.currency ?? dashboard.totals.currency
                          )}
                        </div>
                      </div>
                      <StatusBadge
                        label={activeCard.status === 'ACTIVE' ? 'Active' : 'Frozen'}
                        tone={activeCard.status === 'ACTIVE' ? 'success' : 'warning'}
                        dot
                      />
                    </div>
                  </>
                ) : (
                  <EmptyState
                    title="No cards yet"
                    description="Cards linked to your accounts will appear here."
                    icon={<FiCreditCard size={24} />}
                  />
                )}
              </Card>
            </div>
          </div>

          <Card
            title="Recent Transactions"
            subtitle={`Showing ${filteredTransactions.length} of ${dashboard.recentTransactions.length} transactions`}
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
                      { label: 'Transfer', value: 'TRANSFER' },
                      { label: 'Deposit', value: 'DEPOSIT' },
                      { label: 'Payment', value: 'PAYMENT' },
                      { label: 'Card', value: 'CARD' },
                      { label: 'Fee', value: 'FEE' },
                      { label: 'Adjustment', value: 'ADJUSTMENT' },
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
              loading={isLoading}
              emptyTitle={
                dashboard.recentTransactions.length === 0
                  ? 'No transactions yet'
                  : 'No matching transactions'
              }
              emptyDescription={
                dashboard.recentTransactions.length === 0
                  ? 'Recent activity will appear here when transactions are recorded.'
                  : 'Try adjusting your search or filter criteria.'
              }
            />
          </Card>
        </>
      )}
    </AppShell>
  );
}
