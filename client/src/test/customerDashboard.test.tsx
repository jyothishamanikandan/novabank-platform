import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDashboardSummary } from '../api/dashboardApi';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { CustomerDashboardPage } from '../pages/customer/CustomerDashboardPage';
import type { DashboardSummary } from '../types/dashboard';

vi.mock('../api/dashboardApi', () => ({
  getDashboardSummary: vi.fn(),
}));

vi.mock('../api/authApi', () => ({
  refreshRequest: vi.fn().mockRejectedValue(new Error('No session')),
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  logoutRequest: vi.fn(),
  getMeRequest: vi.fn(),
}));

vi.mock('../components/charts/DashboardCharts', () => ({
  CashFlowChart: () => null,
  SpendingBreakdownChart: () => null,
}));

const dashboardSummary: DashboardSummary = {
  totals: {
    totalBalance: 8400.25,
    monthlyIncome: 3200,
    monthlyExpenses: 450,
    netCashFlow: 2750,
    activeAccountsCount: 1,
    activeCardsCount: 1,
    currency: 'USD',
  },
  accounts: [
    {
      id: 'account-1',
      nickname: 'Everyday Checking',
      accountType: 'CHECKING',
      maskedNumber: '•••• 5811',
      currency: 'USD',
      balance: 8400.25,
      dailyLimit: 10000,
      status: 'ACTIVE',
    },
  ],
  cards: [
    {
      id: 'card-1',
      accountId: 'account-1',
      cardholderName: 'Avery Customer',
      maskedNumber: '•••• •••• •••• 4821',
      lastFour: '4821',
      brand: 'VISA',
      cardType: 'DEBIT',
      expiry: '09/29',
      status: 'ACTIVE',
      dailyLimit: 2500,
      onlineEnabled: true,
      contactlessEnabled: true,
      variant: 'navy',
    },
  ],
  recentTransactions: [
    {
      id: 'transaction-1',
      accountId: 'account-1',
      account: 'Everyday Checking',
      direction: 'CREDIT',
      category: 'DEPOSIT',
      amount: 3200,
      balanceAfter: 8400.25,
      description: 'Monthly salary',
      counterparty: 'Northstar Payroll',
      reference: 'NVB-PAY-001',
      date: '2026-12-19T10:00:00.000Z',
      status: 'Completed',
    },
    {
      id: 'transaction-2',
      accountId: 'account-1',
      account: 'Everyday Checking',
      direction: 'DEBIT',
      category: 'CARD',
      amount: 45,
      balanceAfter: 8355.25,
      description: 'Grocery purchase',
      counterparty: 'Market',
      reference: 'NVB-CARD-002',
      date: '2026-12-18T10:00:00.000Z',
      status: 'Completed',
    },
  ],
  cashFlowSeries: [{ month: 'Dec', income: 3200, expenses: 450 }],
  spendingBreakdown: [
    { category: 'CARD', name: 'Card Spending', value: 450, color: '#2F558A' },
  ],
  generatedAt: '2026-12-20T10:00:00.000Z',
};

function renderDashboard() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <CustomerDashboardPage />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('Customer dashboard', () => {
  beforeEach(() => {
    vi.mocked(getDashboardSummary).mockReset();
  });

  it('loads authenticated dashboard data and preserves transaction filters', async () => {
    vi.mocked(getDashboardSummary).mockResolvedValueOnce(dashboardSummary);
    renderDashboard();

    expect(screen.getByText('Loading your dashboard...')).toBeInTheDocument();
    expect(await screen.findAllByText('Everyday Checking')).not.toHaveLength(0);
    expect(screen.getByText('Northstar Payroll')).toBeInTheDocument();
    expect(screen.getByText('Market')).toBeInTheDocument();
    expect(screen.getByText('$3,200.00')).toBeInTheDocument();
    expect(screen.getByText('$450.00')).toBeInTheDocument();
    expect(getDashboardSummary).toHaveBeenCalledOnce();

    fireEvent.change(screen.getByLabelText('Filter by direction'), {
      target: { value: 'DEBIT' },
    });
    expect(screen.queryByText('Northstar Payroll')).not.toBeInTheDocument();
    expect(screen.getByText('Market')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by category'), {
      target: { value: 'CARD' },
    });
    expect(screen.getByText('Market')).toBeInTheDocument();
  });

  it('shows empty states and offers retry after a load error without demo fallbacks', async () => {
    vi.mocked(getDashboardSummary)
      .mockRejectedValueOnce(new Error('Dashboard service unavailable'))
      .mockResolvedValueOnce({
        ...dashboardSummary,
        totals: {
          ...dashboardSummary.totals,
          totalBalance: 0,
          activeAccountsCount: 0,
          activeCardsCount: 0,
        },
        accounts: [],
        cards: [],
        recentTransactions: [],
        cashFlowSeries: [],
        spendingBreakdown: [],
      });

    renderDashboard();

    expect(await screen.findByText('Dashboard service unavailable')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('No accounts yet')).toBeInTheDocument();
    expect(screen.getByText('No cards yet')).toBeInTheDocument();
    expect(screen.getByText('No transactions yet')).toBeInTheDocument();
    expect(screen.queryByText(/Claire/)).not.toBeInTheDocument();
    await waitFor(() => expect(getDashboardSummary).toHaveBeenCalledTimes(2));
  });
});
