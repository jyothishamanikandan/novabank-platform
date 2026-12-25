import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createBeneficiary,
  deleteBeneficiary,
  getBeneficiaries,
  updateBeneficiary,
} from '../api/beneficiariesApi';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { BeneficiariesPage } from '../pages/customer/BeneficiariesPage';
import { AppRouter } from '../routes/AppRouter';
import type { ApiErrorResponse } from '../types/api';
import type { Beneficiary } from '../types/beneficiaries';

vi.mock('../api/beneficiariesApi', () => ({
  createBeneficiary: vi.fn(),
  deleteBeneficiary: vi.fn(),
  getBeneficiaries: vi.fn(),
  updateBeneficiary: vi.fn(),
}));

vi.mock('../api/authApi', () => ({
  refreshRequest: vi.fn().mockRejectedValue(new Error('No session')),
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  logoutRequest: vi.fn(),
  getMeRequest: vi.fn(),
}));

const beneficiary: Beneficiary = {
  id: 'beneficiary-1',
  name: 'Taylor Morgan',
  bankName: 'Northstar Bank',
  nickname: 'Rent',
  maskedAccountNumber: '•••• 1012',
};

function axiosError(
  data: ApiErrorResponse,
  status: number
): AxiosError<ApiErrorResponse> {
  const response: AxiosResponse<ApiErrorResponse> = {
    data,
    status,
    statusText: 'Bad Request',
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  };
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

async function renderPage() {
  const view = render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <BeneficiariesPage />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  return view;
}

describe('Beneficiaries page', () => {
  beforeEach(() => {
    vi.mocked(getBeneficiaries).mockReset();
    vi.mocked(createBeneficiary).mockReset();
    vi.mocked(updateBeneficiary).mockReset();
    vi.mocked(deleteBeneficiary).mockReset();
  });

  it('shows a loading state while fetching beneficiaries', async () => {
    vi.mocked(getBeneficiaries).mockReturnValueOnce(new Promise(() => {}));
    await renderPage();

    expect(screen.getByText('Loading your beneficiaries...')).toBeInTheDocument();
  });

  it('shows an empty state and opens the add form', async () => {
    vi.mocked(getBeneficiaries).mockResolvedValueOnce([]);
    await renderPage();

    expect(await screen.findByText('No beneficiaries yet')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add Beneficiary' }));

    expect(screen.getByRole('form', { name: 'Add beneficiary' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Account number/)).toHaveValue('');
  });

  it('renders saved beneficiary details without an account number field', async () => {
    vi.mocked(getBeneficiaries).mockResolvedValueOnce([beneficiary]);
    await renderPage();

    expect(await screen.findByText('Taylor Morgan')).toBeInTheDocument();
    expect(screen.getByText('Northstar Bank')).toBeInTheDocument();
    expect(screen.getByText('Rent')).toBeInTheDocument();
    expect(screen.getByText('•••• 1012')).toBeInTheDocument();
    expect(screen.queryByText('987654321012')).not.toBeInTheDocument();
  });

  it('creates a beneficiary and refreshes the list', async () => {
    const created: Beneficiary = {
      id: 'beneficiary-2',
      name: 'Jordan Lee',
      bankName: 'Summit Bank',
      nickname: 'Savings',
      maskedAccountNumber: '•••• 4321',
    };
    vi.mocked(getBeneficiaries)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([created]);
    vi.mocked(createBeneficiary).mockResolvedValueOnce(created);
    await renderPage();

    await screen.findByText('No beneficiaries yet');
    fireEvent.click(screen.getByRole('button', { name: 'Add Beneficiary' }));
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Jordan Lee' } });
    fireEvent.change(screen.getByLabelText(/^Bank name/), {
      target: { value: 'Summit Bank' },
    });
    fireEvent.change(screen.getByLabelText(/^Account number/), {
      target: { value: '123456784321' },
    });
    fireEvent.change(screen.getByLabelText('Nickname'), {
      target: { value: 'Savings' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Beneficiary' }));

    expect(await screen.findByText('Jordan Lee')).toBeInTheDocument();
    expect(createBeneficiary).toHaveBeenCalledWith({
      name: 'Jordan Lee',
      bankName: 'Summit Bank',
      accountNumber: '123456784321',
      nickname: 'Savings',
    });
    expect(getBeneficiaries).toHaveBeenCalledTimes(2);
  });

  it('edits a beneficiary without pre-populating its raw account number', async () => {
    const updated: Beneficiary = { ...beneficiary, nickname: 'Utilities' };
    vi.mocked(getBeneficiaries)
      .mockResolvedValueOnce([beneficiary])
      .mockResolvedValueOnce([updated]);
    vi.mocked(updateBeneficiary).mockResolvedValueOnce(updated);
    await renderPage();

    await screen.findByText('Taylor Morgan');
    fireEvent.click(screen.getByRole('button', { name: 'Edit Taylor Morgan' }));
    expect(screen.getByLabelText(/^Account number/)).toHaveValue('');
    expect(
      screen.getByText(/Leave blank to keep the current account number \(•••• 1012\)/)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nickname'), {
      target: { value: 'Utilities' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(await screen.findByText('Utilities')).toBeInTheDocument();
    expect(updateBeneficiary).toHaveBeenCalledWith('beneficiary-1', {
      name: 'Taylor Morgan',
      bankName: 'Northstar Bank',
      nickname: 'Utilities',
    });
    expect(getBeneficiaries).toHaveBeenCalledTimes(2);
  });

  it('sends a changed account number only after the user enters it', async () => {
    const updated: Beneficiary = {
      ...beneficiary,
      maskedAccountNumber: '•••• 1234',
    };
    vi.mocked(getBeneficiaries)
      .mockResolvedValueOnce([beneficiary])
      .mockResolvedValueOnce([updated]);
    vi.mocked(updateBeneficiary).mockResolvedValueOnce(updated);
    await renderPage();

    await screen.findByText('Taylor Morgan');
    fireEvent.click(screen.getByRole('button', { name: 'Edit Taylor Morgan' }));
    const accountNumberInput = screen.getByLabelText(/^Account number/);
    expect(accountNumberInput).toHaveValue('');
    fireEvent.change(accountNumberInput, { target: { value: '123400001234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(await screen.findByText('•••• 1234')).toBeInTheDocument();
    expect(updateBeneficiary).toHaveBeenCalledWith('beneficiary-1', {
      name: 'Taylor Morgan',
      bankName: 'Northstar Bank',
      nickname: 'Rent',
      accountNumber: '123400001234',
    });
  });

  it('requires delete confirmation and refreshes after deletion', async () => {
    vi.mocked(getBeneficiaries)
      .mockResolvedValueOnce([beneficiary])
      .mockResolvedValueOnce([]);
    vi.mocked(deleteBeneficiary).mockResolvedValueOnce();
    const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    vi.stubGlobal('confirm', confirm);
    await renderPage();

    await screen.findByText('Taylor Morgan');
    fireEvent.click(screen.getByRole('button', { name: 'Delete Taylor Morgan' }));
    expect(deleteBeneficiary).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Taylor Morgan' }));

    expect(await screen.findByText('No beneficiaries yet')).toBeInTheDocument();
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(deleteBeneficiary).toHaveBeenCalledWith('beneficiary-1');
    expect(getBeneficiaries).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });

  it('shows field-level API validation and server errors', async () => {
    vi.mocked(getBeneficiaries).mockResolvedValueOnce([]);
    vi.mocked(createBeneficiary).mockRejectedValueOnce(
      axiosError(
        {
          success: false,
          message: 'Request body validation failed',
          errors: { name: ['Name is already in use.'] },
        },
        400
      )
    );
    await renderPage();

    await screen.findByText('No beneficiaries yet');
    fireEvent.click(screen.getByRole('button', { name: 'Add Beneficiary' }));
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Taylor Morgan' } });
    fireEvent.change(screen.getByLabelText(/^Bank name/), {
      target: { value: 'Northstar Bank' },
    });
    fireEvent.change(screen.getByLabelText(/^Account number/), {
      target: { value: '987654321012' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Beneficiary' }));

    expect(await screen.findByText('Name is already in use.')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Request body validation failed');
  });

  it('validates required fields before making a create request', async () => {
    vi.mocked(getBeneficiaries).mockResolvedValueOnce([]);
    await renderPage();

    await screen.findByText('No beneficiaries yet');
    fireEvent.click(screen.getByRole('button', { name: 'Add Beneficiary' }));
    fireEvent.submit(screen.getByRole('form', { name: 'Add beneficiary' }));

    expect(screen.getByText('Name is required.')).toBeInTheDocument();
    expect(screen.getByText('Bank name is required.')).toBeInTheDocument();
    expect(screen.getByText('Account number is required.')).toBeInTheDocument();
    expect(createBeneficiary).not.toHaveBeenCalled();
  });

  it('shows load errors with a retry action', async () => {
    vi.mocked(getBeneficiaries)
      .mockRejectedValueOnce(new Error('Beneficiary service unavailable'))
      .mockResolvedValueOnce([beneficiary]);
    await renderPage();

    expect(await screen.findByText('Beneficiary service unavailable')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Taylor Morgan')).toBeInTheDocument();
    await waitFor(() => expect(getBeneficiaries).toHaveBeenCalledTimes(2));
  });

  it('protects the beneficiaries route from unauthenticated access', async () => {
    window.history.pushState({}, '', '/beneficiaries');
    render(
      <ToastProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ToastProvider>
    );

    expect(await screen.findByText(/Sign in to NovaBank/i)).toBeInTheDocument();
    expect(getBeneficiaries).not.toHaveBeenCalled();
    window.history.replaceState({}, '', '/');
  });
});
