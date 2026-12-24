import { useCallback, useEffect, useState } from 'react';
import { FiLayers } from 'react-icons/fi';
import { getAccounts } from '../../api/accountsApi';
import { extractApiErrorMessage } from '../../api/client';
import { AccountCard } from '../../components/banking/AccountCard';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
} from '../../components/common';
import { AppShell } from '../../components/layout/AppShell';
import type { CustomerAccount } from '../../types/accounts';

export function AccountsPage() {
  const [accounts, setAccounts] = useState<CustomerAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setAccounts(await getAccounts());
    } catch (requestError) {
      setError(
        extractApiErrorMessage(requestError, 'Unable to load your accounts. Please try again.')
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  return (
    <AppShell pageTitle="Accounts">
      <div className="mb-4">
        <h2 className="h4 fw-bold mb-1" style={{ color: 'var(--nb-navy)' }}>
          Your Accounts
        </h2>
        <p className="text-muted small mb-0">
          Account details and balances associated with your NovaBank profile.
        </p>
      </div>

      {isLoading && accounts.length === 0 && (
        <Card>
          <LoadingSpinner label="Loading your accounts..." />
        </Card>
      )}

      {error && (
        <div className="mb-4">
          <AlertBanner tone="danger" title="Accounts unavailable" message={error} />
          <div className="mt-2">
            <Button
              variant="outline-navy"
              onClick={() => void loadAccounts()}
              disabled={isLoading}
            >
              {isLoading ? 'Retrying...' : 'Retry'}
            </Button>
          </div>
        </div>
      )}

      {!isLoading && !error && accounts.length === 0 && (
        <Card>
          <EmptyState
            icon={<FiLayers size={24} />}
            title="No accounts yet"
            description="Accounts associated with your profile will appear here."
          />
        </Card>
      )}

      {accounts.length > 0 && (
        <div className="row g-3">
          {accounts.map((account) => (
            <div className="col-12 col-md-6 col-xxl-4" key={account.id}>
              <AccountCard account={account} />
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
