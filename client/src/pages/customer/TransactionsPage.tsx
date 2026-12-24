import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import { getAccounts } from '../../api/accountsApi';
import { extractApiErrorMessage } from '../../api/client';
import { getTransactions } from '../../api/transactionsApi';
import {
  AlertBanner,
  Button,
  Card,
  DataTable,
  FormInput,
  FormSelect,
  StatusBadge,
  type TableColumn,
} from '../../components/common';
import { AppShell } from '../../components/layout/AppShell';
import type { CustomerAccount } from '../../types/accounts';
import type {
  Transaction,
  TransactionCategory,
  TransactionDirection,
  TransactionsPage as TransactionsPageData,
} from '../../types/transactions';
import { formatCurrency, formatDate } from '../../utils/formatters';

const TRANSACTION_CATEGORIES: TransactionCategory[] = [
  'TRANSFER',
  'DEPOSIT',
  'PAYMENT',
  'CARD',
  'FEE',
  'ADJUSTMENT',
];

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100].map((value) => ({
  label: String(value),
  value: String(value),
}));

function dateBound(value: string, endOfDay = false): string | undefined {
  if (!value) return undefined;
  return `${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`;
}

export function TransactionsPage() {
  const [accounts, setAccounts] = useState<CustomerAccount[]>([]);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
  const [accountId, setAccountId] = useState('');
  const [direction, setDirection] = useState('');
  const [category, setCategory] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [retryKey, setRetryKey] = useState(0);
  const [transactionsPage, setTransactionsPage] = useState<TransactionsPageData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    setIsLoadingAccounts(true);
    setAccountError(null);
    try {
      setAccounts(await getAccounts());
    } catch (requestError) {
      setAccountError(
        extractApiErrorMessage(requestError, 'Unable to load accounts for filtering.')
      );
    } finally {
      setIsLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const query = useMemo(
    () => ({
      page,
      limit,
      ...(accountId ? { accountId } : {}),
      ...(direction ? { direction: direction as TransactionDirection } : {}),
      ...(category ? { category: category as TransactionCategory } : {}),
      ...(dateBound(fromDate) ? { fromDate: dateBound(fromDate) } : {}),
      ...(dateBound(toDate, true) ? { toDate: dateBound(toDate, true) } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    }),
    [accountId, category, direction, fromDate, limit, page, search, toDate]
  );

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    getTransactions(query)
      .then((result) => {
        if (active) setTransactionsPage(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            extractApiErrorMessage(
              requestError,
              'Unable to load transactions. Please try again.'
            )
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, retryKey]);

  const updateFilter = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setAccountId('');
    setDirection('');
    setCategory('');
    setFromDate('');
    setToDate('');
    setSearch('');
    setPage(1);
  };

  const columns: TableColumn<Transaction>[] = [
    {
      key: 'occurredAt',
      header: 'Date',
      sortable: true,
      sortValue: (transaction) => transaction.occurredAt,
      render: (transaction) => (
        <span className="text-muted tabular-nums text-nowrap">
          {formatDate(transaction.occurredAt)}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      sortable: true,
      sortValue: (transaction) => transaction.description,
      render: (transaction) => (
        <div>
          <div className="fw-semibold text-dark">{transaction.description}</div>
          <div className="small text-muted">{transaction.counterpartyName}</div>
        </div>
      ),
    },
    {
      key: 'account',
      header: 'Account',
      sortable: true,
      sortValue: (transaction) => transaction.accountNickname,
      render: (transaction) => (
        <div>
          <div className="fw-medium">{transaction.accountNickname}</div>
          <div className="small text-muted tabular-nums">{transaction.maskedAccountNumber}</div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortable: true,
      sortValue: (transaction) => transaction.category,
      render: (transaction) => <StatusBadge label={transaction.category} tone="neutral" />,
    },
    {
      key: 'direction',
      header: 'Direction',
      render: (transaction) => (
        <StatusBadge
          label={transaction.direction === 'CREDIT' ? 'Credit · Incoming' : 'Debit · Outgoing'}
          tone={transaction.direction === 'CREDIT' ? 'success' : 'warning'}
          dot
        />
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortable: true,
      sortValue: (transaction) =>
        transaction.direction === 'CREDIT' ? transaction.amount : -transaction.amount,
      render: (transaction) => (
        <span
          className={`fw-bold tabular-nums text-nowrap ${
            transaction.direction === 'CREDIT' ? 'text-success' : 'text-dark'
          }`}
        >
          {transaction.direction === 'CREDIT' ? '+' : '-'}
          {formatCurrency(transaction.amount, transaction.currency)}
        </span>
      ),
    },
    {
      key: 'balanceAfter',
      header: 'Balance After',
      align: 'right',
      sortable: true,
      sortValue: (transaction) => transaction.balanceAfter,
      render: (transaction) => (
        <span className="tabular-nums text-nowrap">
          {formatCurrency(transaction.balanceAfter, transaction.currency)}
        </span>
      ),
    },
    {
      key: 'referenceNumber',
      header: 'Reference',
      sortable: true,
      sortValue: (transaction) => transaction.referenceNumber,
      render: (transaction) => (
        <span className="small text-muted font-monospace">{transaction.referenceNumber}</span>
      ),
    },
  ];

  const meta = transactionsPage?.meta;
  const firstItem = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const lastItem = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;
  const accountOptions = accounts.map((account) => ({
    label: `${account.nickname} · ${account.maskedNumber}`,
    value: account.id,
  }));
  const directionOptions = [
    { label: 'Credit · Incoming', value: 'CREDIT' },
    { label: 'Debit · Outgoing', value: 'DEBIT' },
  ];

  return (
    <AppShell pageTitle="Transactions">
      <div className="mb-4">
        <h2 className="h4 fw-bold mb-1" style={{ color: 'var(--nb-navy)' }}>
          Transaction History
        </h2>
        <p className="text-muted small mb-0">
          Search and review activity across your NovaBank accounts.
        </p>
      </div>

      {accountError && (
        <div className="mb-3">
          <AlertBanner tone="danger" title="Account filters unavailable" message={accountError} />
          <div className="mt-2">
            <Button
              variant="outline-navy"
              onClick={() => void loadAccounts()}
              disabled={isLoadingAccounts}
            >
              {isLoadingAccounts ? 'Retrying...' : 'Retry accounts'}
            </Button>
          </div>
        </div>
      )}

      <Card title="Filter transactions" className="mb-4">
        <div className="row g-3">
          <div className="col-12 col-md-6 col-xl-4">
            <FormInput
              placeholder="Search description, counterparty or reference..."
              leftIcon={<FiSearch size={14} />}
              value={search}
              onChange={(event) => updateFilter(setSearch, event.target.value)}
              aria-label="Search transactions"
            />
          </div>
          <div className="col-12 col-md-6 col-xl-4">
            <FormSelect
              value={accountId}
              onChange={(event) => updateFilter(setAccountId, event.target.value)}
              aria-label="Filter by account"
              placeholder={isLoadingAccounts ? 'Loading accounts...' : 'All accounts'}
              options={accountOptions}
              disabled={isLoadingAccounts || Boolean(accountError)}
            />
          </div>
          <div className="col-12 col-md-6 col-xl-4">
            <FormSelect
              value={direction}
              onChange={(event) => updateFilter(setDirection, event.target.value)}
              aria-label="Filter by direction"
              placeholder="All directions"
              options={directionOptions}
            />
          </div>
          <div className="col-12 col-md-6 col-xl-3">
            <FormSelect
              value={category}
              onChange={(event) => updateFilter(setCategory, event.target.value)}
              aria-label="Filter by category"
              placeholder="All categories"
              options={TRANSACTION_CATEGORIES.map((value) => ({ label: value, value }))}
            />
          </div>
          <div className="col-12 col-md-6 col-xl-3">
            <FormInput
              type="date"
              value={fromDate}
              onChange={(event) => updateFilter(setFromDate, event.target.value)}
              aria-label="From date"
            />
          </div>
          <div className="col-12 col-md-6 col-xl-3">
            <FormInput
              type="date"
              value={toDate}
              onChange={(event) => updateFilter(setToDate, event.target.value)}
              aria-label="To date"
            />
          </div>
          <div className="col-12 col-md-6 col-xl-3 d-flex align-items-end">
            <Button variant="outline-navy" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        </div>
      </Card>

      {error && (
        <div className="mb-3">
          <AlertBanner tone="danger" title="Transactions unavailable" message={error} />
          <div className="mt-2">
            <Button
              variant="outline-navy"
              onClick={() => setRetryKey((current) => current + 1)}
              disabled={isLoading}
            >
              {isLoading ? 'Retrying...' : 'Retry'}
            </Button>
          </div>
        </div>
      )}

      {(transactionsPage || !error) && (
        <Card
          title="Transactions"
          subtitle={
            meta
              ? `Showing ${firstItem}–${lastItem} of ${meta.total}`
              : 'Loading transaction history'
          }
          paddingClass="p-0"
          footer={
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex align-items-center gap-2 small text-muted">
                <span>Rows per page</span>
                <FormSelect
                  value={String(limit)}
                  onChange={(event) => {
                    setLimit(Number(event.target.value));
                    setPage(1);
                  }}
                  aria-label="Rows per page"
                  options={PAGE_SIZE_OPTIONS}
                  containerClassName="mb-0"
                />
                <span>
                  Page {meta?.totalPages ? meta.page : 0} of {meta?.totalPages ?? 0}
                </span>
              </div>
              <div className="d-flex gap-2">
                <Button
                  variant="outline-navy"
                  size="sm"
                  disabled={!meta || meta.page <= 1 || isLoading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline-navy"
                  size="sm"
                  disabled={!meta || meta.page >= meta.totalPages || isLoading}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          }
        >
          <DataTable
            columns={columns}
            data={transactionsPage?.data ?? []}
            rowKey={(transaction) => transaction.id}
            loading={isLoading}
            initialSortKey="occurredAt"
            initialSortDirection="desc"
            emptyTitle={transactionsPage?.meta.total === 0 ? 'No transactions yet' : 'No results'}
            emptyDescription={
              transactionsPage?.meta.total === 0
                ? 'Transactions will appear here when activity is recorded.'
                : 'Try adjusting your search or filters.'
            }
          />
        </Card>
      )}
    </AppShell>
  );
}
