import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/authApi';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { LoginPage } from '../pages/public/LoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';
import { ProtectedRoute } from '../routes/ProtectedRoute';
import type { AuthSessionResponse } from '../types/auth';

vi.mock('../api/authApi', () => ({
  refreshRequest: vi.fn(),
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  logoutRequest: vi.fn(),
  getMeRequest: vi.fn(),
}));

const sampleSession: AuthSessionResponse = {
  accessToken: 'jwt-access-token',
  user: {
    id: 'user-1',
    email: 'claire.bennett@novabank.demo',
    role: 'CUSTOMER',
    status: 'ACTIVE',
    lastLoginAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    profile: {
      firstName: 'Claire',
      lastName: 'Bennett',
      phone: '+1-555-0142',
      kycStatus: 'VERIFIED',
      preferredCurrency: 'USD',
    },
  },
};

function renderWithProviders(initialEntry: string) {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div>Protected Dashboard View</div>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <div>Admin Only View</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

describe('Auth pages and route guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authApi.refreshRequest).mockRejectedValue(new Error('No session'));
  });

  it('redirects unauthenticated users from /dashboard to /login', async () => {
    renderWithProviders('/dashboard');
    await waitFor(() => {
      expect(screen.getByText(/Sign in to NovaBank/i)).toBeInTheDocument();
    });
  });

  it('logs in successfully and navigates to /dashboard', async () => {
    vi.mocked(authApi.loginRequest).mockResolvedValueOnce(sampleSession);
    let rejectRefresh!: (reason: Error) => void;
    vi.mocked(authApi.refreshRequest).mockImplementationOnce(
      () =>
        new Promise<AuthSessionResponse>((_resolve, reject) => {
          rejectRefresh = reject;
        })
    );
    renderWithProviders('/login');

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'claire.bennett@novabank.demo' },
    });
    fireEvent.change(screen.getByLabelText(/^Password/i), {
      target: { value: 'StrongPassword!9' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(authApi.loginRequest).toHaveBeenCalledWith({
        email: 'claire.bennett@novabank.demo',
        password: 'StrongPassword!9',
      });
    });
    expect(await screen.findByText('Welcome back, Claire')).toBeInTheDocument();

    rejectRefresh(new Error('No session'));

    await waitFor(() => {
      expect(screen.getByText('Protected Dashboard View')).toBeInTheDocument();
    });
  });

  it('shows server error message on failed login', async () => {
    vi.mocked(authApi.loginRequest).mockRejectedValueOnce(new Error('Invalid email or password.'));
    renderWithProviders('/login');

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'claire.bennett@novabank.demo' },
    });
    fireEvent.change(screen.getByLabelText(/^Password/i), {
      target: { value: 'WrongPass!1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
    });
  });

  it('validates registration password requirements and mismatch inline', async () => {
    renderWithProviders('/register');

    fireEvent.change(screen.getByLabelText(/First Name/i), { target: { value: 'Alex' } });
    fireEvent.change(screen.getByLabelText(/Last Name/i), { target: { value: 'Morgan' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'alex@novabank.demo' },
    });
    fireEvent.change(screen.getByLabelText(/^Password/i), { target: { value: 'weak' } });
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), { target: { value: 'other' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => {
      expect(screen.getByText(/Please meet all password strength requirements/i)).toBeInTheDocument();
      expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();
    });
    expect(authApi.registerRequest).not.toHaveBeenCalled();
  });

  it('blocks CUSTOMER users from ADMIN-only routes', async () => {
    vi.mocked(authApi.refreshRequest).mockResolvedValueOnce(sampleSession);
    renderWithProviders('/admin');

    await waitFor(() => {
      expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();
    });
  });
});
