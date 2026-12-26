import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { FiCreditCard } from 'react-icons/fi';
import { getCards, updateCardControls, updateCardStatus } from '../../api/cardsApi';
import { extractApiErrorMessage } from '../../api/client';
import { VirtualCard } from '../../components/banking/VirtualCard';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  FormInput,
  FormSwitch,
  LoadingSpinner,
  StatusBadge,
} from '../../components/common';
import { AppShell } from '../../components/layout/AppShell';
import { useToast } from '../../context/ToastContext';
import type { BankCard, UpdateCardControlsInput } from '../../types/cards';
import { formatCurrency } from '../../utils/formatters';

const DAILY_LIMIT_PATTERN = /^\d{1,13}(?:\.\d{1,2})?$/;

function formatExpiry(month: number, year: number): string {
  return `${String(month).padStart(2, '0')}/${year}`;
}

function statusTone(status: BankCard['status']): 'success' | 'warning' | 'danger' {
  if (status === 'ACTIVE') return 'success';
  return status === 'FROZEN' ? 'warning' : 'danger';
}

function formatStatus(status: BankCard['status']): string {
  return `${status[0]}${status.slice(1).toLowerCase()}`;
}

export function CardsPage() {
  const { notify } = useToast();
  const [cards, setCards] = useState<BankCard[]>([]);
  const [dailyLimitDrafts, setDailyLimitDrafts] = useState<Record<string, string>>({});
  const [dailyLimitErrors, setDailyLimitErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [mutatingCardId, setMutatingCardId] = useState<string | null>(null);
  const mutationLock = useRef(false);
  const isBusy = isLoading || mutatingCardId !== null;

  const loadCards = useCallback(
    async (showLoading = true): Promise<boolean> => {
      if (showLoading) setIsLoading(true);
      setLoadError(null);
      try {
        const nextCards = await getCards();
        setCards(nextCards);
        setDailyLimitDrafts((current) =>
          Object.fromEntries(
            nextCards.map((card) => [card.id, current[card.id] ?? card.dailyLimit])
          )
        );
        return true;
      } catch (error: unknown) {
        const message = extractApiErrorMessage(
          error,
          'Unable to load your cards. Please try again.'
        );
        setLoadError(message);
        notify({ tone: 'danger', title: 'Cards unavailable', message });
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    void loadCards();
  }, [loadCards]);

  const runMutation = async (
    card: BankCard,
    operation: () => Promise<BankCard>,
    successTitle: string,
    onSuccess?: (updatedCard: BankCard) => void
  ): Promise<boolean> => {
    if (mutationLock.current || card.status === 'CANCELLED') return false;

    mutationLock.current = true;
    setMutatingCardId(card.id);
    setActionError(null);
    try {
      const updatedCard = await operation();
      onSuccess?.(updatedCard);
      notify({ tone: 'success', title: successTitle });
      await loadCards(false);
      return true;
    } catch (error: unknown) {
      const message = extractApiErrorMessage(error, 'Unable to update this card.');
      setActionError(message);
      notify({ tone: 'danger', title: 'Card update failed', message });
      return false;
    } finally {
      mutationLock.current = false;
      setMutatingCardId(null);
    }
  };

  const handleStatusChange = (card: BankCard) => {
    if (card.status === 'CANCELLED' || mutationLock.current) return;
    const nextStatus = card.status === 'ACTIVE' ? 'FROZEN' : 'ACTIVE';
    const action = nextStatus === 'FROZEN' ? 'Freeze' : 'Unfreeze';
    if (!window.confirm(`${action} ${card.cardholderName}'s card?`)) return;

    void runMutation(
      card,
      () => updateCardStatus(card.id, nextStatus),
      nextStatus === 'FROZEN' ? 'Card frozen' : 'Card unfrozen'
    );
  };

  const handleControlsChange = (
    card: BankCard,
    input: UpdateCardControlsInput,
    successTitle: string
  ) => {
    void runMutation(
      card,
      () => updateCardControls(card.id, input),
      successTitle
    );
  };

  const handleDailyLimitSubmit = (
    event: FormEvent<HTMLFormElement>,
    card: BankCard
  ) => {
    event.preventDefault();
    if (card.status === 'CANCELLED' || mutationLock.current) return;

    const dailyLimit = (dailyLimitDrafts[card.id] ?? card.dailyLimit).trim();
    if (!DAILY_LIMIT_PATTERN.test(dailyLimit) || !Number.isFinite(Number(dailyLimit)) || Number(dailyLimit) <= 0) {
      setDailyLimitErrors((current) => ({
        ...current,
        [card.id]: 'Enter a positive amount with no more than two decimal places.',
      }));
      return;
    }

    setDailyLimitErrors((current) => {
      const next = { ...current };
      delete next[card.id];
      return next;
    });
    if (dailyLimit === card.dailyLimit) return;

    void runMutation(
      card,
      () => updateCardControls(card.id, { dailyLimit }),
      'Daily spending limit updated',
      (updatedCard) =>
        setDailyLimitDrafts((current) => ({
          ...current,
          [card.id]: updatedCard.dailyLimit,
        }))
    );
  };

  return (
    <AppShell pageTitle="Cards">
      <div className="mb-4">
        <h2 className="h4 fw-bold mb-1" style={{ color: 'var(--nb-navy)' }}>
          Your Cards
        </h2>
        <p className="text-muted small mb-0">
          Manage card status, daily spending limits, and payment settings.
        </p>
      </div>

      {actionError && (
        <div className="mb-3">
          <AlertBanner tone="danger" title="Card action failed" message={actionError} />
        </div>
      )}

      {isLoading && cards.length === 0 && (
        <Card>
          <LoadingSpinner label="Loading your cards..." />
        </Card>
      )}

      {loadError && (
        <div className="mb-4">
          <AlertBanner tone="danger" title="Cards unavailable" message={loadError} />
          <div className="mt-2">
            <Button
              variant="outline-navy"
              onClick={() => void loadCards()}
              disabled={isLoading}
            >
              {isLoading ? 'Retrying...' : 'Retry'}
            </Button>
          </div>
        </div>
      )}

      {!isLoading && !loadError && cards.length === 0 && (
        <Card>
          <EmptyState
            icon={<FiCreditCard size={24} />}
            title="No cards yet"
            description="Cards linked to your NovaBank accounts will appear here."
          />
        </Card>
      )}

      {cards.length > 0 && (
        <div className="row g-3">
          {cards.map((card) => {
            const isCancelled = card.status === 'CANCELLED';
            const cardIsMutating = mutatingCardId === card.id;
            const statusAction =
              card.status === 'CANCELLED'
                ? 'Cancelled'
                : card.status === 'ACTIVE'
                  ? 'Freeze'
                  : 'Unfreeze';

            return (
              <div className="col-12 col-xl-6" key={card.id}>
                <Card
                  title={`${card.cardType} card`}
                  subtitle={`Linked account · ${card.account.nickname}`}
                  className="h-100"
                  headerAction={
                    <StatusBadge
                      label={formatStatus(card.status)}
                      tone={statusTone(card.status)}
                      dot
                    />
                  }
                  paddingClass="p-3 p-md-4"
                >
                  <div className="mb-3">
                    <VirtualCard
                      card={{
                        cardType: card.cardType,
                        maskedNumber: card.maskedNumber,
                        cardholderName: card.cardholderName,
                        expiry: formatExpiry(card.expiryMonth, card.expiryYear),
                        brand: card.brand,
                        variant: 'navy',
                      }}
                    />
                  </div>

                  <dl className="row g-2 small mb-3">
                    <dt className="col-5 text-muted fw-normal">Cardholder</dt>
                    <dd className="col-7 text-end fw-medium mb-0">{card.cardholderName}</dd>
                    <dt className="col-5 text-muted fw-normal">Card number</dt>
                    <dd className="col-7 text-end fw-semibold font-monospace mb-0">
                      {card.maskedNumber}
                    </dd>
                    <dt className="col-5 text-muted fw-normal">Expires</dt>
                    <dd className="col-7 text-end fw-medium mb-0">
                      {formatExpiry(card.expiryMonth, card.expiryYear)}
                    </dd>
                    <dt className="col-5 text-muted fw-normal">Linked account</dt>
                    <dd className="col-7 text-end fw-medium mb-0">
                      {card.account.nickname} · {card.account.accountType}
                    </dd>
                    <dt className="col-5 text-muted fw-normal">Daily spending limit</dt>
                    <dd className="col-7 text-end fw-semibold tabular-nums mb-0">
                      {formatCurrency(card.dailyLimit, card.account.currency)}
                    </dd>
                  </dl>

                  <form
                    aria-label={`Update daily spending limit for ${card.cardholderName}`}
                    onSubmit={(event) => handleDailyLimitSubmit(event, card)}
                    className="border-top pt-3"
                  >
                    <div className="row align-items-end g-2">
                      <div className="col">
                        <FormInput
                          label={`Daily spending limit for ${card.cardholderName}`}
                          name={`dailyLimit-${card.id}`}
                          type="text"
                          inputMode="decimal"
                          value={dailyLimitDrafts[card.id] ?? card.dailyLimit}
                          onChange={(event) => {
                            setDailyLimitDrafts((current) => ({
                              ...current,
                              [card.id]: event.target.value,
                            }));
                            setDailyLimitErrors((current) => {
                              if (!(card.id in current)) return current;
                              const next = { ...current };
                              delete next[card.id];
                              return next;
                            });
                          }}
                          error={dailyLimitErrors[card.id]}
                          helperText="Positive amount, up to two decimal places."
                          disabled={isCancelled || isBusy}
                        />
                      </div>
                      <div className="col-auto">
                        <Button
                          type="submit"
                          variant="outline-navy"
                          loading={cardIsMutating}
                          disabled={
                            isCancelled ||
                            isBusy ||
                            (dailyLimitDrafts[card.id] ?? card.dailyLimit).trim() ===
                              card.dailyLimit
                          }
                        >
                          Save limit
                        </Button>
                      </div>
                    </div>
                  </form>

                  <div className="border-top mt-3 pt-3 d-flex flex-column gap-3">
                    <FormSwitch
                      id={`online-${card.id}`}
                      label={`Online payments for ${card.cardholderName}`}
                      description="Allow this card to be used for online purchases."
                      checked={card.onlineEnabled}
                      onChange={(onlineEnabled) =>
                        handleControlsChange(
                          card,
                          { onlineEnabled },
                          onlineEnabled ? 'Online payments enabled' : 'Online payments disabled'
                        )
                      }
                      disabled={isCancelled || isBusy}
                    />
                    <FormSwitch
                      id={`contactless-${card.id}`}
                      label={`Contactless payments for ${card.cardholderName}`}
                      description="Allow tap-to-pay transactions."
                      checked={card.contactlessEnabled}
                      onChange={(contactlessEnabled) =>
                        handleControlsChange(
                          card,
                          { contactlessEnabled },
                          contactlessEnabled
                            ? 'Contactless payments enabled'
                            : 'Contactless payments disabled'
                        )
                      }
                      disabled={isCancelled || isBusy}
                    />
                  </div>

                  <div className="border-top mt-3 pt-3">
                    <Button
                      variant={card.status === 'ACTIVE' ? 'outline-navy' : 'navy'}
                      onClick={() => handleStatusChange(card)}
                      disabled={isCancelled || isBusy}
                      loading={cardIsMutating}
                      aria-label={`${statusAction} ${card.cardholderName}'s card`}
                    >
                      {isCancelled ? 'Card cancelled' : `${statusAction} card`}
                    </Button>
                    {isCancelled && (
                      <p className="small text-muted mt-2 mb-0">
                        Controls are unavailable for cancelled cards.
                      </p>
                    )}
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
