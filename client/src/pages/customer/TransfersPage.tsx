import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { getAccounts } from '../../api/accountsApi';
import { getBeneficiaries } from '../../api/beneficiariesApi';
import { extractApiErrorMessage, extractFieldErrors } from '../../api/client';
import { getTransactions } from '../../api/transactionsApi';
import { createTransfer } from '../../api/transfersApi';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  FormInput,
  FormSelect,
  LoadingSpinner,
} from '../../components/common';
import { AppShell } from '../../components/layout/AppShell';
import { useToast } from '../../context/ToastContext';
import type { CustomerAccount } from '../../types/accounts';
import type { Beneficiary } from '../../types/beneficiaries';
import type { Transaction } from '../../types/transactions';
import type {
  Transfer,
  TransferDetails,
  TransferType,
} from '../../types/transfers';
import { formatCurrency, formatDate } from '../../utils/formatters';

interface TransferFormValues {
  transferType: TransferType | '';
  fromAccountId: string;
  toAccountId: string;
  beneficiaryId: string;
  amount: string;
  description: string;
}

interface TransferReview {
  input: TransferDetails;
  sourceAccount: CustomerAccount;
  destinationAccount: CustomerAccount | null;
  beneficiary: Beneficiary | null;
}

const emptyFormValues: TransferFormValues = {
  transferType: '',
  fromAccountId: '',
  toAccountId: '',
  beneficiaryId: '',
  amount: '',
  description: '',
};

const AMOUNT_PATTERN = /^\d{1,13}(?:\.\d{1,2})?$/;

function createIdempotencyKey(): string {
  return globalThis.crypto.randomUUID();
}

export function TransfersPage() {
  const { notify } = useToast();
  const [accounts, setAccounts] = useState<CustomerAccount[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
  const [isLoadingBeneficiaries, setIsLoadingBeneficiaries] = useState(true);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [beneficiariesError, setBeneficiariesError] = useState<string | null>(null);
  const [transactionsError, setTransactionsError] = useState<string | null>(null);
  const [values, setValues] = useState<TransferFormValues>(emptyFormValues);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [review, setReview] = useState<TransferReview | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedTransfer, setCompletedTransfer] = useState<Transfer | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionLock = useRef(false);
  const idempotencyKey = useRef<string | null>(null);

  const loadAccounts = useCallback(async (): Promise<boolean> => {
    setIsLoadingAccounts(true);
    setAccountsError(null);
    try {
      setAccounts(await getAccounts());
      return true;
    } catch (error: unknown) {
      setAccountsError(extractApiErrorMessage(error, 'Unable to load your accounts.'));
      return false;
    } finally {
      setIsLoadingAccounts(false);
    }
  }, []);

  const loadBeneficiaries = useCallback(async (): Promise<boolean> => {
    setIsLoadingBeneficiaries(true);
    setBeneficiariesError(null);
    try {
      setBeneficiaries(await getBeneficiaries());
      return true;
    } catch (error: unknown) {
      setBeneficiariesError(
        extractApiErrorMessage(error, 'Unable to load your beneficiaries.')
      );
      return false;
    } finally {
      setIsLoadingBeneficiaries(false);
    }
  }, []);

  const loadRecentTransactions = useCallback(async (): Promise<boolean> => {
    setIsLoadingTransactions(true);
    setTransactionsError(null);
    try {
      const page = await getTransactions({ page: 1, limit: 10 });
      setRecentTransactions(page.data);
      return true;
    } catch (error: unknown) {
      setTransactionsError(
        extractApiErrorMessage(error, 'Unable to load recent transactions.')
      );
      return false;
    } finally {
      setIsLoadingTransactions(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
    void loadBeneficiaries();
    void loadRecentTransactions();
  }, [loadAccounts, loadBeneficiaries, loadRecentTransactions]);

  const updateField = <K extends keyof TransferFormValues>(
    field: K,
    value: TransferFormValues[K]
  ) => {
    setValues((current) => ({
      ...current,
      [field]: value,
      ...(field === 'transferType'
        ? { toAccountId: '', beneficiaryId: '' }
        : field === 'fromAccountId'
          ? { toAccountId: '' }
          : {}),
    }));
    setFieldErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setReview(null);
    setSubmitError(null);
    setCompletedTransfer(null);
    idempotencyKey.current = null;
  };

  const handleReview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    const sourceAccount = accounts.find(
      (account) => account.id === values.fromAccountId && account.status === 'ACTIVE'
    );

    if (!values.transferType) {
      errors.transferType = 'Select a transfer type.';
    }
    if (!sourceAccount) {
      errors.fromAccountId = 'Select an active source account.';
    }

    const amount = values.amount.trim();
    const amountIsValid = AMOUNT_PATTERN.test(amount) && Number.isFinite(Number(amount));
    if (!amountIsValid || Number(amount) <= 0) {
      errors.amount = 'Enter a positive amount with no more than two decimal places.';
    } else if (sourceAccount && Number(amount) > sourceAccount.balance) {
      errors.amount = 'Amount exceeds the available account balance.';
    } else if (sourceAccount && Number(amount) > sourceAccount.dailyLimit) {
      errors.amount = 'Amount exceeds the account daily transfer limit.';
    }

    const description = values.description.trim();
    if (!description) {
      errors.description = 'Description is required by the transfer API.';
    } else if (description.length > 255) {
      errors.description = 'Description must be 255 characters or fewer.';
    }

    let destinationAccount: CustomerAccount | null = null;
    let beneficiary: Beneficiary | null = null;

    if (values.transferType === 'INTERNAL') {
      destinationAccount = accounts.find(
        (account) =>
          account.id === values.toAccountId &&
          account.id !== sourceAccount?.id &&
          account.status === 'ACTIVE' &&
          account.currency === sourceAccount?.currency
      ) ?? null;
      if (!destinationAccount) {
        errors.toAccountId = 'Select another active account in the source currency.';
      }
    } else if (values.transferType === 'EXTERNAL_SIM') {
      beneficiary = beneficiaries.find((item) => item.id === values.beneficiaryId) ?? null;
      if (!beneficiary) {
        errors.beneficiaryId = 'Select a saved beneficiary.';
      }
    }

    setFieldErrors(errors);
    setSubmitError(null);
    if (Object.keys(errors).length > 0 || !sourceAccount) return;

    const common = {
      fromAccountId: sourceAccount.id,
      amount,
      description,
    };
    if (values.transferType === 'INTERNAL' && destinationAccount) {
      setReview({
        input: {
          ...common,
          transferType: 'INTERNAL',
          toAccountId: destinationAccount.id,
        },
        sourceAccount,
        destinationAccount,
        beneficiary: null,
      });
    } else if (values.transferType === 'EXTERNAL_SIM' && beneficiary) {
      setReview({
        input: {
          ...common,
          transferType: 'EXTERNAL_SIM',
          beneficiaryId: beneficiary.id,
        },
        sourceAccount,
        destinationAccount: null,
        beneficiary,
      });
    }
  };

  const handleBackToForm = () => {
    if (isSubmitting) return;
    setReview(null);
    setSubmitError(null);
    setFieldErrors({});
    idempotencyKey.current = null;
  };

  const handleConfirm = async () => {
    if (!review || submissionLock.current) return;

    submissionLock.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      idempotencyKey.current ??= createIdempotencyKey();
      const transfer = await createTransfer({
        ...review.input,
        idempotencyKey: idempotencyKey.current,
      });
      setCompletedTransfer(transfer);
      setReview(null);
      setValues(emptyFormValues);
      idempotencyKey.current = null;
      notify({
        tone: 'success',
        title: 'Transfer completed',
        message: `Reference ${transfer.referenceNumber}`,
      });

      const [accountsRefreshed, transactionsRefreshed] = await Promise.all([
        loadAccounts(),
        loadRecentTransactions(),
      ]);
      if (!accountsRefreshed || !transactionsRefreshed) {
        notify({
          tone: 'warning',
          title: 'Transfer completed; refresh incomplete',
          message: 'Retry the account or recent-activity request to update the displayed data.',
        });
      }
    } catch (error: unknown) {
      const message = extractApiErrorMessage(error, 'Unable to complete this transfer.');
      setFieldErrors(extractFieldErrors(error));
      setSubmitError(message);
      notify({ tone: 'danger', title: 'Transfer failed', message });
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  };

  const activeAccounts = accounts.filter((account) => account.status === 'ACTIVE');
  const sourceAccount = accounts.find((account) => account.id === values.fromAccountId);
  const internalDestinations = activeAccounts.filter(
    (account) =>
      account.id !== values.fromAccountId &&
      account.currency === sourceAccount?.currency
  );
  const canRetryReview =
    !isLoadingAccounts &&
    !(values.transferType === 'EXTERNAL_SIM' && isLoadingBeneficiaries);

  return (
    <AppShell pageTitle="Transfers">
      <div className="mb-4">
        <h2 className="h4 fw-bold mb-1" style={{ color: 'var(--nb-navy)' }}>
          Fund Transfers
        </h2>
        <p className="text-muted small mb-0">
          Transfer between your NovaBank accounts or send a simulated external transfer to a saved beneficiary.
        </p>
      </div>

      {completedTransfer && (
        <div className="mb-4">
          <AlertBanner
            tone="success"
            title="Transfer completed"
            message={`${formatCurrency(completedTransfer.amount, completedTransfer.currency)} · Reference ${completedTransfer.referenceNumber}`}
            dismissible
            onDismiss={() => setCompletedTransfer(null)}
          />
        </div>
      )}

      {accountsError && (
        <div className="mb-3">
          <AlertBanner tone="danger" title="Accounts unavailable" message={accountsError} />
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

      {beneficiariesError && (
        <div className="mb-3">
          <AlertBanner
            tone="danger"
            title="Beneficiaries unavailable"
            message={beneficiariesError}
          />
          <div className="mt-2">
            <Button
              variant="outline-navy"
              onClick={() => void loadBeneficiaries()}
              disabled={isLoadingBeneficiaries}
            >
              {isLoadingBeneficiaries ? 'Retrying...' : 'Retry beneficiaries'}
            </Button>
          </div>
        </div>
      )}

      <Card
        title={review ? 'Review your transfer' : 'Create a transfer'}
        subtitle={
          review
            ? 'Check the details before confirming. No transfer is sent until you confirm.'
            : 'Select the transfer type and destination, then review before sending.'
        }
        className="mb-4"
      >
        {review ? (
          <div>
            {submitError && (
              <AlertBanner
                tone="danger"
                title="Transfer failed"
                message={submitError}
                className="mb-3"
              />
            )}
            <dl className="row g-3 mb-4">
              <dt className="col-5 col-md-3 small text-muted fw-normal">Transfer type</dt>
              <dd className="col-7 col-md-9 small fw-semibold mb-0">
                {review.input.transferType === 'INTERNAL'
                  ? 'Between my accounts'
                  : 'External simulated'}
              </dd>

              <dt className="col-5 col-md-3 small text-muted fw-normal">From</dt>
              <dd className="col-7 col-md-9 small fw-semibold mb-0">
                {review.sourceAccount.nickname} · {review.sourceAccount.maskedNumber}
              </dd>

              <dt className="col-5 col-md-3 small text-muted fw-normal">To</dt>
              <dd className="col-7 col-md-9 small fw-semibold mb-0">
                {review.destinationAccount
                  ? `${review.destinationAccount.nickname} · ${review.destinationAccount.maskedNumber}`
                  : `${review.beneficiary?.nickname ? `${review.beneficiary.nickname} · ` : ''}${review.beneficiary?.name} · ${review.beneficiary?.bankName} · ${review.beneficiary?.maskedAccountNumber}`}
              </dd>

              <dt className="col-5 col-md-3 small text-muted fw-normal">Amount</dt>
              <dd className="col-7 col-md-9 small fw-bold mb-0">
                {formatCurrency(review.input.amount, review.sourceAccount.currency)}
              </dd>

              <dt className="col-5 col-md-3 small text-muted fw-normal">Description</dt>
              <dd className="col-7 col-md-9 small mb-0">{review.input.description}</dd>
            </dl>
            <p className="small text-muted">
              The backend checks available funds, account status, currency, daily limits, and recipient ownership.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <Button
                variant="navy"
                onClick={() => void handleConfirm()}
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                Confirm and Send
              </Button>
              <Button
                variant="outline-secondary"
                onClick={handleBackToForm}
                disabled={isSubmitting}
              >
                Back to edit
              </Button>
            </div>
          </div>
        ) : (
          <form aria-label="Transfer details" onSubmit={handleReview}>
            {submitError && (
              <AlertBanner
                tone="danger"
                title="Transfer failed"
                message={submitError}
                className="mb-3"
              />
            )}
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <FormSelect
                  label="Transfer type"
                  name="transferType"
                  requiredMark
                  required
                  value={values.transferType}
                  onChange={(event) => {
                    const value = event.target.value;
                    updateField(
                      'transferType',
                      value === 'INTERNAL' || value === 'EXTERNAL_SIM' ? value : ''
                    );
                  }}
                  options={[
                    { label: 'Between my accounts', value: 'INTERNAL' },
                    { label: 'External simulated', value: 'EXTERNAL_SIM' },
                  ]}
                  placeholder="Select transfer type"
                  error={fieldErrors.transferType}
                  disabled={isSubmitting}
                />
              </div>
              <div className="col-12 col-md-6">
                <FormSelect
                  label="From account"
                  name="fromAccountId"
                  requiredMark
                  required
                  value={values.fromAccountId}
                  onChange={(event) => updateField('fromAccountId', event.target.value)}
                  options={activeAccounts.map((account) => ({
                    label: `${account.nickname} · ${account.maskedNumber} · ${account.currency}`,
                    value: account.id,
                  }))}
                  placeholder={
                    isLoadingAccounts ? 'Loading accounts...' : 'Select source account'
                  }
                  error={fieldErrors.fromAccountId}
                  disabled={isLoadingAccounts || isSubmitting || Boolean(accountsError)}
                />
              </div>

              {values.transferType === 'INTERNAL' && (
                <div className="col-12 col-md-6">
                  <FormSelect
                    label="To account"
                    name="toAccountId"
                    requiredMark
                    required
                    value={values.toAccountId}
                    onChange={(event) => updateField('toAccountId', event.target.value)}
                    options={internalDestinations.map((account) => ({
                      label: `${account.nickname} · ${account.maskedNumber} · ${account.currency}`,
                      value: account.id,
                    }))}
                    placeholder="Select destination account"
                    error={fieldErrors.toAccountId}
                    helperText={
                      sourceAccount
                        ? `Only active ${sourceAccount.currency} accounts are available.`
                        : undefined
                    }
                    disabled={!sourceAccount || isSubmitting}
                  />
                  {sourceAccount && internalDestinations.length === 0 && (
                    <p className="small text-muted mt-2 mb-0">
                      No other active account is available in {sourceAccount.currency}.
                    </p>
                  )}
                </div>
              )}

              {values.transferType === 'EXTERNAL_SIM' && (
                <div className="col-12 col-md-6">
                  <FormSelect
                    label="Beneficiary"
                    name="beneficiaryId"
                    requiredMark
                    required
                    value={values.beneficiaryId}
                    onChange={(event) => updateField('beneficiaryId', event.target.value)}
                    options={beneficiaries.map((beneficiary) => ({
                      label: `${beneficiary.nickname ? `${beneficiary.nickname} · ` : ''}${beneficiary.name} · ${beneficiary.bankName} · ${beneficiary.maskedAccountNumber}`,
                      value: beneficiary.id,
                    }))}
                    placeholder={
                      isLoadingBeneficiaries
                        ? 'Loading beneficiaries...'
                        : 'Select saved beneficiary'
                    }
                    error={fieldErrors.beneficiaryId}
                    disabled={
                      isLoadingBeneficiaries || isSubmitting || Boolean(beneficiariesError)
                    }
                  />
                  {!isLoadingBeneficiaries &&
                    !beneficiariesError &&
                    beneficiaries.length === 0 && (
                      <p className="small text-muted mt-2 mb-0">
                        No saved beneficiaries.{' '}
                        <Link to="/beneficiaries">Add a beneficiary</Link> before sending externally.
                      </p>
                    )}
                </div>
              )}

              <div className="col-12 col-md-6">
                <FormInput
                  label="Amount"
                  name="amount"
                  requiredMark
                  required
                  type="text"
                  inputMode="decimal"
                  maxLength={16}
                  placeholder="0.00"
                  value={values.amount}
                  onChange={(event) => updateField('amount', event.target.value)}
                  error={fieldErrors.amount}
                  helperText={
                    sourceAccount
                      ? `Available balance: ${formatCurrency(sourceAccount.balance, sourceAccount.currency)} · Daily limit: ${formatCurrency(sourceAccount.dailyLimit, sourceAccount.currency)}`
                      : 'Enter an amount greater than zero, with up to two decimal places.'
                  }
                  disabled={isSubmitting}
                />
              </div>
              <div className="col-12 col-md-6">
                <FormInput
                  label="Description"
                  name="description"
                  requiredMark
                  required
                  maxLength={255}
                  value={values.description}
                  onChange={(event) => updateField('description', event.target.value)}
                  error={fieldErrors.description}
                  helperText="Required by the transfer API."
                  disabled={isSubmitting}
                />
              </div>
            </div>
            <div className="mt-4">
              <Button
                type="submit"
                variant="navy"
                disabled={isSubmitting || !canRetryReview}
              >
                Review Transfer
              </Button>
            </div>
          </form>
        )}
      </Card>

      {isLoadingAccounts && accounts.length === 0 && (
        <Card className="mb-4">
          <LoadingSpinner label="Loading owned accounts..." />
        </Card>
      )}
      {!isLoadingAccounts && !accountsError && activeAccounts.length === 0 && (
        <Card className="mb-4">
          <EmptyState
            title="No active accounts available"
            description="An active account is required before you can send a transfer."
          />
        </Card>
      )}

      <Card title="Recent activity" subtitle="Latest account transactions">
        {isLoadingTransactions && recentTransactions.length === 0 && (
          <LoadingSpinner label="Loading recent transactions..." />
        )}
        {transactionsError && (
          <div>
            <AlertBanner
              tone="danger"
              title="Recent activity unavailable"
              message={transactionsError}
            />
            <div className="mt-2">
              <Button
                variant="outline-navy"
                onClick={() => void loadRecentTransactions()}
                disabled={isLoadingTransactions}
              >
                {isLoadingTransactions ? 'Retrying...' : 'Retry activity'}
              </Button>
            </div>
          </div>
        )}
        {!isLoadingTransactions &&
          !transactionsError &&
          recentTransactions.length === 0 && (
            <EmptyState
              title="No recent activity"
              description="Completed transfers and other account activity will appear here."
            />
          )}
        {recentTransactions.length > 0 && (
          <div className="list-group list-group-flush">
            {recentTransactions.slice(0, 5).map((transaction) => (
              <div
                className="list-group-item px-0 d-flex flex-wrap align-items-center justify-content-between gap-2"
                key={transaction.id}
              >
                <div>
                  <div className="fw-semibold small">{transaction.description}</div>
                  <div className="small text-muted">
                    {transaction.counterpartyName} · {transaction.maskedAccountNumber} ·{' '}
                    {formatDate(transaction.occurredAt)}
                  </div>
                </div>
                <span
                  className={`fw-bold text-nowrap ${
                    transaction.direction === 'DEBIT' ? 'text-dark' : 'text-success'
                  }`}
                >
                  {transaction.direction === 'DEBIT' ? '−' : '+'}
                  {formatCurrency(transaction.amount, transaction.currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </AppShell>
  );
}
