import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccounts } from '../api/accountsApi';
import { AppRouter } from '../routes/AppRouter';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AccountsPage } from '../pages/customer/AccountsPage';
import type { CustomerAccount } from '../types/accounts';

vi.mock('../api/accountsApi', () => ({
  getAccounts: vi.fn(),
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
    id: 'account-1',
    nickname: 'Everyday Checking',
    accountType: 'CHECKING',
    maskedNumber: '•••• 5811',
    currency: 'USD',
    balance: 1250.5,
    dailyLimit: 10000,
    status: 'ACTIVE',
    createdAt: '2026-12-20T12:00:00.000Z',
  },
];

function renderAccountsPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <AccountsPage />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('Accounts page', () => {
  beforeEach(() => {
    vi.mocked(getAccounts).mockReset();
  });

  it('fetches and displays the account fields from the API', async () => {
    vi.mocked(getAccounts).mockResolvedValueOnce(accounts);
    renderAccountsPage();

    expect(screen.getByText('Loading your accounts...')).toBeInTheDocument();
    expect(await screen.findByText('Everyday Checking')).toBeInTheDocument();
    expect(screen.getByText('CHECKING · •••• 5811')).toBeInTheDocument();
    expect(screen.getByText('$1,250.50')).toBeInTheDocument();
    expect(screen.getByText('$10,000.00')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(getAccounts).toHaveBeenCalledOnce();
  });

  it('shows an error with retry and then displays an empty state', async () => {
    vi.mocked(getAccounts)
      .mockRejectedValueOnce(new Error('Accounts service unavailable'))
      .mockResolvedValueOnce([]);
    renderAccountsPage();

    expect(await screen.findByText('Accounts service unavailable')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('No accounts yet')).toBeInTheDocument();
    await waitFor(() => expect(getAccounts).toHaveBeenCalledTimes(2));
  });

  it('protects the accounts route from unauthenticated access', async () => {
    window.history.pushState({}, '', '/accounts');
    render(
      <ToastProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ToastProvider>
    );

    expect(await screen.findByText(/Sign in to NovaBank/i)).toBeInTheDocument();
    window.history.replaceState({}, '', '/');
  });
});
