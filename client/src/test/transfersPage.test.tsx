import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccounts } from '../api/accountsApi';
import { getBeneficiaries } from '../api/beneficiariesApi';
import { getTransactions } from '../api/transactionsApi';
import { createTransfer } from '../api/transfersApi';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { AppRouter } from '../routes/AppRouter';
import { TransfersPage } from '../pages/customer/TransfersPage';
import type { CustomerAccount } from '../types/accounts';
import type { Beneficiary } from '../types/beneficiaries';
import type { Transaction, TransactionsPage } from '../types/transactions';
import type { Transfer } from '../types/transfers';

vi.mock('../api/accountsApi', () => ({
  getAccounts: vi.fn(),
}));

vi.mock('../api/beneficiariesApi', () => ({
  getBeneficiaries: vi.fn(),
}));

vi.mock('../api/transactionsApi', () => ({
  getTransactions: vi.fn(),
}));

vi.mock('../api/transfersApi', () => ({
  createTransfer: vi.fn(),
}));

vi.mock('../api/authApi', () => ({
  refreshRequest: vi.fn().mockRejectedValue(new Error('No session')),
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  logoutRequest: vi.fn(),
  getMeRequest: vi.fn(),
}));

const sourceAccount: CustomerAccount = {
  id: '00000000-0000-4000-8000-000000000001',
  nickname: 'Everyday Checking',
  accountType: 'CHECKING',
  maskedNumber: '•••• 5811',
  currency: 'USD',
  balance: 1000,
  dailyLimit: 5000,
  status: 'ACTIVE',
  createdAt: '2026-12-20T12:00:00.000Z',
};

const destinationAccount: CustomerAccount = {
  id: '00000000-0000-4000-8000-000000000002',
  nickname: 'Travel Savings',
  accountType: 'SAVINGS',
  maskedNumber: '•••• 4912',
  currency: 'USD',
  balance: 250,
  dailyLimit: 1000,
  status: 'ACTIVE',
  createdAt: '2026-12-19T12:00:00.000Z',
};

const beneficiary: Beneficiary = {
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Taylor Morgan',
  bankName: 'Northstar Bank',
  nickname: 'Rent',
  maskedAccountNumber: '•••• 1012',
};

const initialTransaction: Transaction = {
  id: 'transaction-1',
  accountId: sourceAccount.id,
  accountNickname: sourceAccount.nickname,
  maskedAccountNumber: sourceAccount.maskedNumber,
  currency: 'USD',
  direction: 'DEBIT',
  category: 'CARD',
  amount: 10,
  balanceAfter: 1000,
  description: 'Coffee',
  counterpartyName: 'Cafe',
  referenceNumber: 'TRX-001',
  occurredAt: '2026-12-24T12:00:00.000Z',
};

const transferTransaction: Transaction = {
  ...initialTransaction,
  id: 'transaction-transfer',
  category: 'TRANSFER',
  amount: 25.5,
  balanceAfter: 974.5,
  description: 'Rent payment',
  counterpartyName: 'Taylor Morgan',
  referenceNumber: 'TRF-20261225-0001',
  occurredAt: '2026-12-25T12:00:00.000Z',
};

const initialTransactionPage: TransactionsPage = {
  data: [initialTransaction],
  meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
};

const refreshedTransactionPage: TransactionsPage = {
  data: [transferTransaction, initialTransaction],
  meta: { page: 1, limit: 10, total: 2, totalPages: 1 },
};

const completedExternalTransfer: Transfer = {
  id: 'transfer-1',
  referenceNumber: 'TRF-20261225-0001',
  transferType: 'EXTERNAL_SIM',
  status: 'COMPLETED',
  amount: '25.50',
  currency: 'USD',
  description: 'Rent payment',
  createdAt: '2026-12-25T12:00:00.000Z',
  fromAccount: {
    id: sourceAccount.id,
    nickname: sourceAccount.nickname,
    maskedNumber: sourceAccount.maskedNumber,
  },
  toAccount: null,
  beneficiary: {
    id: beneficiary.id,
    name: beneficiary.name,
    bankName: beneficiary.bankName,
    nickname: beneficiary.nickname,
    maskedAccountNumber: beneficiary.maskedAccountNumber,
  },
  transactions: [
    {
      id: 'ledger-1',
      accountId: sourceAccount.id,
      direction: 'DEBIT',
      amount: '25.50',
      balanceAfter: '974.50',
      referenceNumber: 'TRF-20261225-0001',
      occurredAt: '2026-12-25T12:00:00.000Z',
    },
  ],
};

const completedInternalTransfer: Transfer = {
  ...completedExternalTransfer,
  amount: '12.50',
  description: 'Move funds',
  transferType: 'INTERNAL',
  toAccount: {
    id: destinationAccount.id,
    nickname: destinationAccount.nickname,
    maskedNumber: destinationAccount.maskedNumber,
  },
  beneficiary: null,
  transactions: [
    {
      id: 'ledger-1',
      accountId: sourceAccount.id,
      direction: 'DEBIT',
      amount: '12.50',
      balanceAfter: '987.50',
      referenceNumber: 'TRF-20261225-0001',
      occurredAt: '2026-12-25T12:00:00.000Z',
    },
  ],
};

function renderPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <TransfersPage />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

async function renderLoadedPage() {
  const view = renderPage();
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  await screen.findByText('Coffee');
  return view;
}

function chooseExternalTransfer() {
  fireEvent.change(screen.getByLabelText(/^Transfer type/), {
    target: { value: 'EXTERNAL_SIM' },
  });
  fireEvent.change(screen.getByLabelText(/^From account/), {
    target: { value: sourceAccount.id },
  });
  fireEvent.change(screen.getByLabelText(/^Beneficiary/), {
    target: { value: beneficiary.id },
  });
  fireEvent.change(screen.getByLabelText(/^Amount/), {
    target: { value: '25.50' },
  });
  fireEvent.change(screen.getByLabelText(/^Description/), {
    target: { value: 'Rent payment' },
  });
}

describe('Transfers page', () => {
  beforeEach(() => {
    vi.mocked(getAccounts).mockReset().mockResolvedValue([sourceAccount, destinationAccount]);
    vi.mocked(getBeneficiaries).mockReset().mockResolvedValue([beneficiary]);
    vi.mocked(getTransactions).mockReset().mockResolvedValue(initialTransactionPage);
    vi.mocked(createTransfer).mockReset();
  });

  it('loads owned accounts, beneficiaries, and recent activity', async () => {
    await renderLoadedPage();

    expect(screen.getByLabelText(/^From account/)).toHaveValue('');
    expect(
      screen.getByRole('option', {
        name: `${sourceAccount.nickname} · ${sourceAccount.maskedNumber} · USD`,
      })
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^From account/), {
      target: { value: sourceAccount.id },
    });
    expect(screen.getByText(/Available balance: \$1,000\.00/)).toBeInTheDocument();
    expect(screen.getByText('Coffee')).toBeInTheDocument();
    expect(getAccounts).toHaveBeenCalledOnce();
    expect(getBeneficiaries).toHaveBeenCalledOnce();
    expect(getTransactions).toHaveBeenCalledWith({ page: 1, limit: 10 });
  });

  it('requires review confirmation and submits the external transfer contract', async () => {
    vi.mocked(getTransactions)
      .mockResolvedValueOnce(initialTransactionPage)
      .mockResolvedValueOnce(refreshedTransactionPage);
    vi.mocked(getAccounts)
      .mockResolvedValueOnce([sourceAccount, destinationAccount])
      .mockResolvedValueOnce([{ ...sourceAccount, balance: 974.5 }, destinationAccount]);
    vi.mocked(createTransfer).mockResolvedValueOnce(completedExternalTransfer);
    await renderLoadedPage();
    chooseExternalTransfer();

    fireEvent.click(screen.getByRole('button', { name: 'Review Transfer' }));
    expect(await screen.findByText('Review your transfer')).toBeInTheDocument();
    expect(screen.getByText('$25.50')).toBeInTheDocument();
    expect(screen.getByText(/•••• 1012/)).toBeInTheDocument();
    expect(createTransfer).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm and Send' }));

    expect((await screen.findAllByText(/TRF-20261225-0001/)).length).toBeGreaterThan(0);
    const [input] = vi.mocked(createTransfer).mock.calls[0];
    expect(input).toEqual(
      expect.objectContaining({
        idempotencyKey: expect.stringMatching(/^.{8,128}$/),
        fromAccountId: sourceAccount.id,
        beneficiaryId: beneficiary.id,
        amount: '25.50',
        description: 'Rent payment',
        transferType: 'EXTERNAL_SIM',
      })
    );
    expect(screen.getByText('Rent payment')).toBeInTheDocument();
    await waitFor(() => {
      expect(getAccounts).toHaveBeenCalledTimes(2);
      expect(getTransactions).toHaveBeenCalledTimes(2);
    });
  });

  it('uses an owned destination account and the INTERNAL request shape', async () => {
    vi.mocked(createTransfer).mockResolvedValueOnce(completedInternalTransfer);
    await renderLoadedPage();

    fireEvent.change(screen.getByLabelText(/^Transfer type/), {
      target: { value: 'INTERNAL' },
    });
    fireEvent.change(screen.getByLabelText(/^From account/), {
      target: { value: sourceAccount.id },
    });
    fireEvent.change(screen.getByLabelText(/^To account/), {
      target: { value: destinationAccount.id },
    });
    fireEvent.change(screen.getByLabelText(/^Amount/), {
      target: { value: '12.50' },
    });
    fireEvent.change(screen.getByLabelText(/^Description/), {
      target: { value: 'Move funds' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Review Transfer' }));
    expect(await screen.findByText(/Travel Savings · •••• 4912/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm and Send' }));

    await screen.findAllByText(/TRF-20261225-0001/);
    expect(createTransfer).toHaveBeenCalledWith(
      expect.objectContaining({
        transferType: 'INTERNAL',
        fromAccountId: sourceAccount.id,
        toAccountId: destinationAccount.id,
        amount: '12.50',
        description: 'Move funds',
      })
    );
    expect(vi.mocked(createTransfer).mock.calls[0][0]).not.toHaveProperty('beneficiaryId');
  });

  it('rejects invalid and over-balance amounts before review', async () => {
    await renderLoadedPage();
    chooseExternalTransfer();
    fireEvent.change(screen.getByLabelText(/^Amount/), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review Transfer' }));

    expect(
      screen.getByText('Enter a positive amount with no more than two decimal places.')
    ).toBeInTheDocument();
    expect(createTransfer).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/^Amount/), { target: { value: '1000.01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review Transfer' }));
    expect(screen.getByText('Amount exceeds the available account balance.')).toBeInTheDocument();
  });

  it('shows backend errors and retains the review for an idempotent retry', async () => {
    vi.mocked(createTransfer).mockRejectedValueOnce(new Error('Insufficient funds.'));
    await renderLoadedPage();
    chooseExternalTransfer();
    fireEvent.click(screen.getByRole('button', { name: 'Review Transfer' }));
    await screen.findByText('Review your transfer');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm and Send' }));

    expect((await screen.findAllByText('Insufficient funds.')).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Confirm and Send' })).toBeInTheDocument();
  });

  it('prevents duplicate transfer requests while a confirmation is in flight', async () => {
    let resolveTransfer: ((transfer: Transfer) => void) | undefined;
    vi.mocked(createTransfer).mockImplementation(
      () =>
        new Promise<Transfer>((resolve) => {
          resolveTransfer = resolve;
        })
    );
    await renderLoadedPage();
    chooseExternalTransfer();
    fireEvent.click(screen.getByRole('button', { name: 'Review Transfer' }));
    await screen.findByText('Review your transfer');

    const confirm = screen.getByRole('button', { name: 'Confirm and Send' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);

    expect(createTransfer).toHaveBeenCalledOnce();
    expect(confirm).toBeDisabled();
    resolveTransfer?.(completedExternalTransfer);
    await screen.findAllByText(/TRF-20261225-0001/);
  });

  it('shows account loading errors with a retry action', async () => {
    vi.mocked(getAccounts)
      .mockRejectedValueOnce(new Error('Account service unavailable'))
      .mockResolvedValueOnce([sourceAccount, destinationAccount]);
    await renderLoadedPage();

    expect(await screen.findByText('Account service unavailable')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry accounts' }));
    await waitFor(() => expect(getAccounts).toHaveBeenCalledTimes(2));
    expect(screen.queryByText('Account service unavailable')).not.toBeInTheDocument();
  });

  it('protects the transfers route from unauthenticated access', async () => {
    window.history.pushState({}, '', '/transfers');
    render(
      <ToastProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ToastProvider>
    );

    expect(await screen.findByText(/Sign in to NovaBank/i)).toBeInTheDocument();
    expect(getAccounts).not.toHaveBeenCalled();
    expect(getBeneficiaries).not.toHaveBeenCalled();
    window.history.replaceState({}, '', '/');
  });
});
