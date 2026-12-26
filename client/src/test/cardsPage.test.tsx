import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCards, updateCardControls, updateCardStatus } from '../api/cardsApi';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { CardsPage } from '../pages/customer/CardsPage';
import { AppRouter } from '../routes/AppRouter';
import type { BankCard } from '../types/cards';

vi.mock('../api/cardsApi', () => ({
  getCards: vi.fn(),
  updateCardControls: vi.fn(),
  updateCardStatus: vi.fn(),
}));

vi.mock('../api/authApi', () => ({
  refreshRequest: vi.fn().mockRejectedValue(new Error('No session')),
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  logoutRequest: vi.fn(),
  getMeRequest: vi.fn(),
}));

const card: BankCard = {
  id: 'card-1',
  cardholderName: 'Taylor Morgan',
  maskedNumber: '•••• •••• •••• 4242',
  lastFour: '4242',
  brand: 'VISA',
  cardType: 'DEBIT',
  expiryMonth: 8,
  expiryYear: 2029,
  status: 'ACTIVE',
  dailyLimit: '2500.00',
  onlineEnabled: true,
  contactlessEnabled: true,
  account: {
    id: 'account-1',
    nickname: 'Everyday Checking',
    accountType: 'CHECKING',
    currency: 'USD',
  },
};

async function renderPage() {
  const view = render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <CardsPage />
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

describe('Cards page', () => {
  beforeEach(() => {
    vi.mocked(getCards).mockReset();
    vi.mocked(updateCardStatus).mockReset();
    vi.mocked(updateCardControls).mockReset();
  });

  it('shows a loading state while fetching cards', async () => {
    vi.mocked(getCards).mockReturnValueOnce(new Promise(() => {}));
    await renderPage();

    expect(screen.getByText('Loading your cards...')).toBeInTheDocument();
  });

  it('shows an empty state when the customer has no cards', async () => {
    vi.mocked(getCards).mockResolvedValueOnce([]);
    await renderPage();

    expect(await screen.findByText('No cards yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /issue card/i })).not.toBeInTheDocument();
  });

  it('renders the backend card and safe linked-account details', async () => {
    vi.mocked(getCards).mockResolvedValueOnce([card]);
    await renderPage();

    expect(await screen.findByText('Your Cards')).toBeInTheDocument();
    expect((await screen.findAllByText('Taylor Morgan')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('•••• •••• •••• 4242').length).toBeGreaterThan(0);
    expect(screen.getByText('VISA')).toBeInTheDocument();
    expect(screen.getAllByText('08/2029').length).toBeGreaterThan(0);
    expect(screen.getByText('Everyday Checking · CHECKING')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('$2,500.00')).toBeInTheDocument();
    expect(screen.queryByText('4111111111114242')).not.toBeInTheDocument();
    expect(screen.queryByText('123456789012')).not.toBeInTheDocument();
  });

  it('shows a load error and retries the card request', async () => {
    vi.mocked(getCards)
      .mockRejectedValueOnce(new Error('Cards service unavailable'))
      .mockResolvedValueOnce([card]);
    await renderPage();

    expect((await screen.findAllByText('Cards service unavailable')).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect((await screen.findAllByText('Taylor Morgan')).length).toBeGreaterThan(0);
    await waitFor(() => expect(getCards).toHaveBeenCalledTimes(2));
  });

  it('confirms freezing, shows success, and refreshes cards', async () => {
    vi.mocked(getCards)
      .mockResolvedValueOnce([card])
      .mockResolvedValueOnce([{ ...card, status: 'FROZEN' }]);
    vi.mocked(updateCardStatus).mockResolvedValueOnce({ ...card, status: 'FROZEN' });
    const confirm = vi.fn().mockReturnValue(true);
    vi.stubGlobal('confirm', confirm);
    await renderPage();

    await screen.findAllByText('Taylor Morgan');
    fireEvent.click(screen.getByRole('button', { name: "Freeze Taylor Morgan's card" }));

    expect(await screen.findByText('Card frozen')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: "Unfreeze Taylor Morgan's card" })).toBeInTheDocument();
    expect(confirm).toHaveBeenCalledWith("Freeze Taylor Morgan's card?");
    expect(updateCardStatus).toHaveBeenCalledWith('card-1', 'FROZEN');
    expect(getCards).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });

  it('does not freeze when confirmation is declined', async () => {
    vi.mocked(getCards).mockResolvedValueOnce([card]);
    const confirm = vi.fn().mockReturnValue(false);
    vi.stubGlobal('confirm', confirm);
    await renderPage();

    await screen.findAllByText('Taylor Morgan');
    fireEvent.click(screen.getByRole('button', { name: "Freeze Taylor Morgan's card" }));

    expect(updateCardStatus).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('saves a validated daily limit and refreshes card data', async () => {
    const updated: BankCard = { ...card, dailyLimit: '1250.50' };
    vi.mocked(getCards).mockResolvedValueOnce([card]).mockResolvedValueOnce([updated]);
    vi.mocked(updateCardControls).mockResolvedValueOnce(updated);
    await renderPage();

    await screen.findAllByText('Taylor Morgan');
    const input = screen.getByLabelText('Daily spending limit for Taylor Morgan');
    fireEvent.change(input, { target: { value: '1250.50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save limit' }));

    expect(await screen.findByText('Daily spending limit updated')).toBeInTheDocument();
    expect(updateCardControls).toHaveBeenCalledWith('card-1', {
      dailyLimit: '1250.50',
    });
    expect(getCards).toHaveBeenCalledTimes(2);
  });

  it('rejects invalid daily limits without sending a request', async () => {
    vi.mocked(getCards).mockResolvedValueOnce([card]);
    await renderPage();

    await screen.findAllByText('Taylor Morgan');
    fireEvent.change(screen.getByLabelText('Daily spending limit for Taylor Morgan'), {
      target: { value: '1.999' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save limit' }));

    expect(
      await screen.findByText('Enter a positive amount with no more than two decimal places.')
    ).toBeInTheDocument();
    expect(updateCardControls).not.toHaveBeenCalled();
  });

  it('updates online and contactless switches through the controls endpoint', async () => {
    const updated = { ...card, onlineEnabled: false, contactlessEnabled: false };
    vi.mocked(getCards).mockResolvedValueOnce([card]).mockResolvedValueOnce([updated]);
    vi.mocked(updateCardControls).mockResolvedValueOnce(updated);
    await renderPage();

    await screen.findAllByText('Taylor Morgan');
    fireEvent.click(
      screen.getByRole('switch', { name: 'Online payments for Taylor Morgan' })
    );
    fireEvent.click(
      screen.getByRole('switch', { name: 'Contactless payments for Taylor Morgan' })
    );

    expect(await screen.findByText('Online payments disabled')).toBeInTheDocument();
    expect(updateCardControls).toHaveBeenCalledTimes(1);
    expect(updateCardControls).toHaveBeenCalledWith('card-1', { onlineEnabled: false });
  });

  it('disables every mutation for cancelled cards', async () => {
    vi.mocked(getCards).mockResolvedValueOnce([{ ...card, status: 'CANCELLED' }]);
    await renderPage();

    await screen.findByText('Cancelled');
    expect(screen.getByLabelText('Daily spending limit for Taylor Morgan')).toBeDisabled();
    expect(
      screen.getByRole('switch', { name: 'Online payments for Taylor Morgan' })
    ).toBeDisabled();
    expect(
      screen.getByRole('switch', { name: 'Contactless payments for Taylor Morgan' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: "Cancelled Taylor Morgan's card" })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save limit' })).toBeDisabled();
  });

  it('prevents conflicting mutations while a request is pending', async () => {
    vi.mocked(getCards).mockResolvedValueOnce([card]).mockResolvedValueOnce([card]);
    let resolveMutation!: (updated: BankCard) => void;
    vi.mocked(updateCardControls).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveMutation = resolve;
      })
    );
    const confirm = vi.fn().mockReturnValue(true);
    vi.stubGlobal('confirm', confirm);
    await renderPage();

    await screen.findAllByText('Taylor Morgan');
    const onlineSwitch = screen.getByRole('switch', {
      name: 'Online payments for Taylor Morgan',
    });
    fireEvent.click(onlineSwitch);

    expect(onlineSwitch).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: "Freeze Taylor Morgan's card" }));
    expect(confirm).not.toHaveBeenCalled();
    expect(updateCardStatus).not.toHaveBeenCalled();

    await act(async () => {
      resolveMutation(card);
    });
    await waitFor(() => expect(getCards).toHaveBeenCalledTimes(2));
    vi.unstubAllGlobals();
  });

  it('shows an error toast when a mutation fails', async () => {
    vi.mocked(getCards).mockResolvedValueOnce([card]);
    vi.mocked(updateCardControls).mockRejectedValueOnce(new Error('Card service unavailable'));
    await renderPage();

    await screen.findAllByText('Taylor Morgan');
    fireEvent.click(
      screen.getByRole('switch', { name: 'Online payments for Taylor Morgan' })
    );

    expect((await screen.findAllByText('Card service unavailable')).length).toBeGreaterThan(0);
    expect(screen.getByText('Card update failed')).toBeInTheDocument();
  });

  it('protects the cards route from unauthenticated access', async () => {
    window.history.pushState({}, '', '/cards');
    render(
      <ToastProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ToastProvider>
    );

    expect(await screen.findByText(/Sign in to NovaBank/i)).toBeInTheDocument();
    expect(getCards).not.toHaveBeenCalled();
    window.history.replaceState({}, '', '/');
  });
});
