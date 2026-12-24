import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccounts } from '../api/accountsApi';
import { getTransactions } from '../api/transactionsApi';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { TransactionsPage } from '../pages/customer/TransactionsPage';
import { AppRouter } from '../routes/AppRouter';
import type { CustomerAccount } from '../types/accounts';
import type { Transaction, TransactionsPage as TransactionsPageData } from '../types/transactions';

vi.mock('../api/accountsApi', () => ({
  getAccounts: vi.fn(),
}));

vi.mock('../api/transactionsApi', () => ({
  getTransactions: vi.fn(),
}));

vi.mock('../api/authApi', () => ({
  refreshRequest: vi.fn().mockRejectedValue(new Error('No session')),
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  logoutRequest: vi.fn(),
  getMeRequest: vi.fn(),
}));

const accounts: CustomerAccount[] = [
  {
    id: 'account-usd',
    nickname: 'Everyday Checking',
    accountType: 'CHECKING',
    maskedNumber: '•••• 5811',
    currency: 'USD',
    balance: 1000,
    dailyLimit: 10000,
    status: 'ACTIVE',
    createdAt: '2026-12-20T12:00:00.000Z',
  },
  {
    id: 'account-eur',
    nickname: 'Travel Savings',
    accountType: 'SAVINGS',
    maskedNumber: '•••• 4912',
    currency: 'EUR',
    balance: 2000,
    dailyLimit: 5000,
    status: 'ACTIVE',
    createdAt: '2026-12-19T12:00:00.000Z',
  },
];

const transactions: Transaction[] = [
  {
    id: 'transaction-credit',
    accountId: 'account-usd',
    accountNickname: 'Everyday Checking',
    maskedAccountNumber: '•••• 5811',
    currency: 'USD',
    direction: 'CREDIT',
    category: 'DEPOSIT',
    amount: 3200,
    balanceAfter: 4200,
    description: 'Monthly salary',
    counterpartyName: 'Northstar Payroll',
    referenceNumber: 'NVB-PAY-001',
    occurredAt: '2026-12-19T10:00:00.000Z',
  },
  {
    id: 'transaction-debit',
    accountId: 'account-eur',
    accountNickname: 'Travel Savings',
    maskedAccountNumber: '•••• 4912',
    currency: 'EUR',
    direction: 'DEBIT',
    category: 'CARD',
    amount: 45,
    balanceAfter: 1955,
    description: 'Grocery purchase',
    counterpartyName: 'Market',
    referenceNumber: 'NVB-CARD-002',
    occurredAt: '2026-12-18T10:00:00.000Z',
  },
];

const transactionPage: TransactionsPageData = {
  data: transactions,
  meta: { page: 1, limit: 10, total: 12, totalPages: 2 },
};

function renderTransactionsPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <TransactionsPage />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('Transactions page', () => {
  beforeEach(() => {
    vi.mocked(getAccounts).mockReset().mockResolvedValue(accounts);
    vi.mocked(getTransactions).mockReset();
  });

  it('renders transaction details and formats incoming/outgoing amounts in each account currency', async () => {
    vi.mocked(getTransactions).mockResolvedValue(transactionPage);
    renderTransactionsPage();

    expect(await screen.findByText('Monthly salary')).toBeInTheDocument();
    expect(screen.getByText('Everyday Checking')).toBeInTheDocument();
    expect(screen.getByText('•••• 5811')).toBeInTheDocument();
    expect(screen.getAllByText('DEPOSIT')).toHaveLength(2);
    expect(screen.getAllByText('Credit · Incoming')).toHaveLength(2);
    expect(screen.getByText('+$3,200.00')).toBeInTheDocument();
    expect(screen.getByText('$4,200.00')).toBeInTheDocument();
    expect(screen.getByText('NVB-PAY-001')).toBeInTheDocument();

    expect(screen.getAllByText('Debit · Outgoing')).toHaveLength(2);
    expect(screen.getByText('-€45.00')).toBeInTheDocument();
    expect(screen.getByText('€1,955.00')).toBeInTheDocument();
  });

  it('requests filtered pages from the backend when filters or pagination change', async () => {
    vi.mocked(getTransactions).mockResolvedValue(transactionPage);
    renderTransactionsPage();

    await screen.findByText('Monthly salary');
    await waitFor(() =>
      expect(getTransactions).toHaveBeenCalledWith({ page: 1, limit: 10 })
    );

    fireEvent.change(screen.getByLabelText('Search transactions'), {
      target: { value: 'payroll' },
    });
    await waitFor(() =>
      expect(getTransactions).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        search: 'payroll',
      })
    );

    fireEvent.change(screen.getByLabelText('Filter by account'), {
      target: { value: 'account-usd' },
    });
    await waitFor(() =>
      expect(getTransactions).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        accountId: 'account-usd',
        search: 'payroll',
      })
    );

    fireEvent.change(screen.getByLabelText('Filter by direction'), {
      target: { value: 'CREDIT' },
    });
    fireEvent.change(screen.getByLabelText('Filter by category'), {
      target: { value: 'DEPOSIT' },
    });
    fireEvent.change(screen.getByLabelText('From date'), {
      target: { value: '2026-12-01' },
    });
    fireEvent.change(screen.getByLabelText('To date'), {
      target: { value: '2026-12-31' },
    });

    await waitFor(() =>
      expect(getTransactions).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        accountId: 'account-usd',
        direction: 'CREDIT',
        category: 'DEPOSIT',
        fromDate: '2026-12-01T00:00:00.000Z',
        toDate: '2026-12-31T23:59:59.999Z',
        search: 'payroll',
      })
    );

    fireEvent.change(screen.getByLabelText('Rows per page'), {
      target: { value: '25' },
    });
    await waitFor(() =>
      expect(getTransactions).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, limit: 25 })
      )
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() =>
      expect(getTransactions).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2, limit: 25 })
      )
    );
  });

  it('shows loading, error, retry, and empty states', async () => {
    vi.mocked(getTransactions)
      .mockRejectedValueOnce(new Error('Transactions service unavailable'))
      .mockResolvedValueOnce({
        data: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      });
    renderTransactionsPage();

    expect(screen.getByText('Loading transaction history')).toBeInTheDocument();
    expect(await screen.findByText('Transactions service unavailable')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('No transactions yet')).toBeInTheDocument();
    await waitFor(() => expect(getTransactions).toHaveBeenCalledTimes(2));
  });

  it('protects the transactions route from unauthenticated access', async () => {
    window.history.pushState({}, '', '/transactions');
    render(
      <ToastProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ToastProvider>
    );

    expect(await screen.findByText(/Sign in to NovaBank/i)).toBeInTheDocument();
    expect(getTransactions).not.toHaveBeenCalled();
    window.history.replaceState({}, '', '/');
  });
});
