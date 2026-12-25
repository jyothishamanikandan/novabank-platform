import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { FiPlus, FiUsers } from 'react-icons/fi';
import {
  createBeneficiary,
  deleteBeneficiary,
  getBeneficiaries,
  updateBeneficiary,
} from '../../api/beneficiariesApi';
import {
  extractApiErrorMessage,
  extractFieldErrors,
} from '../../api/client';
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  FormInput,
  LoadingSpinner,
} from '../../components/common';
import { AppShell } from '../../components/layout/AppShell';
import { useToast } from '../../context/ToastContext';
import type {
  Beneficiary,
  CreateBeneficiaryInput,
  UpdateBeneficiaryInput,
} from '../../types/beneficiaries';

interface BeneficiaryFormValues {
  name: string;
  bankName: string;
  accountNumber: string;
  routingCode: string;
  nickname: string;
}

type FormMode = { kind: 'create' } | { kind: 'edit'; beneficiary: Beneficiary } | null;

const emptyFormValues: BeneficiaryFormValues = {
  name: '',
  bankName: '',
  accountNumber: '',
  routingCode: '',
  nickname: '',
};

function formValuesFor(beneficiary: Beneficiary): BeneficiaryFormValues {
  return {
    name: beneficiary.name,
    bankName: beneficiary.bankName,
    accountNumber: '',
    routingCode: '',
    nickname: beneficiary.nickname ?? '',
  };
}

export function BeneficiariesPage() {
  const { notify } = useToast();
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [formValues, setFormValues] = useState<BeneficiaryFormValues>(emptyFormValues);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const saveLock = useRef(false);
  const deleteLock = useRef(false);

  const loadBeneficiaries = useCallback(
    async (showLoading = true): Promise<boolean> => {
      if (showLoading) setIsLoading(true);
      setLoadError(null);
      try {
        setBeneficiaries(await getBeneficiaries());
        return true;
      } catch (error: unknown) {
        const message = extractApiErrorMessage(
          error,
          'Unable to load beneficiaries. Please try again.'
        );
        setLoadError(message);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    void loadBeneficiaries();
  }, [loadBeneficiaries]);

  const openCreateForm = () => {
    setFormValues(emptyFormValues);
    setFieldErrors({});
    setFormError(null);
    setFormMode({ kind: 'create' });
  };

  const openEditForm = (beneficiary: Beneficiary) => {
    setFormValues(formValuesFor(beneficiary));
    setFieldErrors({});
    setFormError(null);
    setFormMode({ kind: 'edit', beneficiary });
  };

  const closeForm = () => {
    if (isSaving) return;
    setFormMode(null);
    setFieldErrors({});
    setFormError(null);
  };

  const changeField = (field: keyof BeneficiaryFormValues, value: string) => {
    setFormValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formMode || saveLock.current) return;

    const validationErrors: Record<string, string> = {};
    if (!formValues.name.trim()) validationErrors.name = 'Name is required.';
    if (!formValues.bankName.trim()) validationErrors.bankName = 'Bank name is required.';
    if (formMode.kind === 'create' && !formValues.accountNumber.trim()) {
      validationErrors.accountNumber = 'Account number is required.';
    }

    setFieldErrors(validationErrors);
    setFormError(null);
    if (Object.keys(validationErrors).length > 0) return;

    saveLock.current = true;
    setIsSaving(true);
    setActionError(null);

    try {
      const name = formValues.name.trim();
      const bankName = formValues.bankName.trim();
      const nickname = formValues.nickname.trim();
      const routingCode = formValues.routingCode.trim();

      if (formMode.kind === 'create') {
        const input: CreateBeneficiaryInput = {
          name,
          bankName,
          accountNumber: formValues.accountNumber.trim(),
          ...(routingCode ? { routingCode } : {}),
          ...(nickname ? { nickname } : {}),
        };
        await createBeneficiary(input);
        notify({ tone: 'success', title: 'Beneficiary added' });
      } else {
        const input: UpdateBeneficiaryInput = {
          name,
          bankName,
          nickname,
          ...(formValues.accountNumber.trim()
            ? { accountNumber: formValues.accountNumber.trim() }
            : {}),
          ...(routingCode ? { routingCode } : {}),
        };
        await updateBeneficiary(formMode.beneficiary.id, input);
        notify({ tone: 'success', title: 'Beneficiary updated' });
      }

      setFormMode(null);
      setFieldErrors({});
      setFormError(null);
      await loadBeneficiaries(false);
    } catch (error: unknown) {
      const message = extractApiErrorMessage(error, 'Unable to save this beneficiary.');
      setFieldErrors(extractFieldErrors(error));
      setFormError(message);
      notify({ tone: 'danger', title: 'Beneficiary could not be saved', message });
    } finally {
      saveLock.current = false;
      setIsSaving(false);
    }
  };

  const handleDelete = async (beneficiary: Beneficiary) => {
    if (deleteLock.current || isSaving) return;
    const confirmed = window.confirm(
      `Delete ${beneficiary.name} from your beneficiaries? This action cannot be undone.`
    );
    if (!confirmed) return;

    deleteLock.current = true;
    setDeletingId(beneficiary.id);
    setActionError(null);
    try {
      await deleteBeneficiary(beneficiary.id);
      notify({ tone: 'success', title: 'Beneficiary deleted' });
      await loadBeneficiaries(false);
    } catch (error: unknown) {
      const message = extractApiErrorMessage(error, 'Unable to delete this beneficiary.');
      setActionError(message);
      notify({ tone: 'danger', title: 'Beneficiary could not be deleted', message });
    } finally {
      deleteLock.current = false;
      setDeletingId(null);
    }
  };

  const isEditing = formMode?.kind === 'edit';
  const isMutating = isSaving || deletingId !== null;

  return (
    <AppShell pageTitle="Beneficiaries">
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div>
          <h2 className="h4 fw-bold mb-1" style={{ color: 'var(--nb-navy)' }}>
            Saved Beneficiaries
          </h2>
          <p className="text-muted small mb-0">
            Manage recipients for your simulated external transfers.
          </p>
        </div>
        <Button
          variant="navy"
          leftIcon={<FiPlus size={16} />}
          onClick={openCreateForm}
          disabled={isMutating || Boolean(formMode)}
        >
          Add Beneficiary
        </Button>
      </div>

      {actionError && (
        <div className="mb-3">
          <AlertBanner tone="danger" title="Beneficiary action failed" message={actionError} />
        </div>
      )}

      {formMode && (
        <Card
          title={isEditing ? 'Edit Beneficiary' : 'Add Beneficiary'}
          subtitle={
            isEditing
              ? 'Update the saved recipient details.'
              : 'Enter the recipient details to save a beneficiary.'
          }
          className="mb-4"
        >
          <form aria-label={isEditing ? 'Edit beneficiary' : 'Add beneficiary'} onSubmit={handleSubmit}>
            {formError && (
              <AlertBanner
                tone="danger"
                title="Unable to save beneficiary"
                message={formError}
                className="mb-3"
              />
            )}
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <FormInput
                  label="Name"
                  name="name"
                  autoFocus
                  requiredMark
                  required
                  maxLength={120}
                  value={formValues.name}
                  onChange={(event) => changeField('name', event.target.value)}
                  error={fieldErrors.name}
                  disabled={isSaving}
                />
              </div>
              <div className="col-12 col-md-6">
                <FormInput
                  label="Bank name"
                  name="bankName"
                  requiredMark
                  required
                  maxLength={120}
                  value={formValues.bankName}
                  onChange={(event) => changeField('bankName', event.target.value)}
                  error={fieldErrors.bankName}
                  disabled={isSaving}
                />
              </div>
              <div className="col-12 col-md-6">
                <FormInput
                  label="Account number"
                  name="accountNumber"
                  type="password"
                  autoComplete="new-password"
                  required={formMode.kind === 'create'}
                  requiredMark={formMode.kind === 'create'}
                  maxLength={128}
                  value={formValues.accountNumber}
                  onChange={(event) => changeField('accountNumber', event.target.value)}
                  error={fieldErrors.accountNumber}
                  helperText={
                    isEditing
                      ? `Leave blank to keep the current account number (${formMode.beneficiary.maskedAccountNumber}). Enter a new number only to change it.`
                      : 'Account numbers are stored securely and shown masked after saving.'
                  }
                  disabled={isSaving}
                />
              </div>
              <div className="col-12 col-md-6">
                <FormInput
                  label="Routing code"
                  name="routingCode"
                  maxLength={64}
                  value={formValues.routingCode}
                  onChange={(event) => changeField('routingCode', event.target.value)}
                  error={fieldErrors.routingCode}
                  helperText={
                    isEditing
                      ? 'Enter a routing code to set or replace it; leave blank to keep the saved value.'
                      : 'Optional'
                  }
                  disabled={isSaving}
                />
              </div>
              <div className="col-12 col-md-6">
                <FormInput
                  label="Nickname"
                  name="nickname"
                  maxLength={80}
                  value={formValues.nickname}
                  onChange={(event) => changeField('nickname', event.target.value)}
                  error={fieldErrors.nickname}
                  helperText="Optional"
                  disabled={isSaving}
                />
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2 mt-4">
              <Button type="submit" variant="navy" loading={isSaving} disabled={isSaving}>
                {isEditing ? 'Save Changes' : 'Save Beneficiary'}
              </Button>
              <Button
                type="button"
                variant="outline-secondary"
                onClick={closeForm}
                disabled={isSaving}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading && beneficiaries.length === 0 && (
        <Card>
          <LoadingSpinner label="Loading your beneficiaries..." />
        </Card>
      )}

      {loadError && (
        <div className="mb-4">
          <AlertBanner
            tone="danger"
            title="Beneficiaries unavailable"
            message={loadError}
          />
          <div className="mt-2">
            <Button
              variant="outline-navy"
              onClick={() => void loadBeneficiaries()}
              disabled={isLoading}
            >
              {isLoading ? 'Retrying...' : 'Retry'}
            </Button>
          </div>
        </div>
      )}

      {!isLoading && !loadError && beneficiaries.length === 0 && !formMode && (
        <Card>
          <EmptyState
            icon={<FiUsers size={24} />}
            title="No beneficiaries yet"
            description="Add a recipient to make them available for simulated external transfers."
          />
        </Card>
      )}

      {beneficiaries.length > 0 && (
        <div className="row g-3">
          {beneficiaries.map((beneficiary) => (
            <div className="col-12 col-md-6 col-xxl-4" key={beneficiary.id}>
              <Card
                title={beneficiary.name}
                subtitle={beneficiary.bankName}
                className="h-100"
                headerAction={
                  <div className="d-flex gap-2">
                    <Button
                      size="sm"
                      variant="outline-navy"
                      aria-label={`Edit ${beneficiary.name}`}
                      onClick={() => openEditForm(beneficiary)}
                      disabled={isMutating || Boolean(formMode)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      aria-label={`Delete ${beneficiary.name}`}
                      onClick={() => void handleDelete(beneficiary)}
                      loading={deletingId === beneficiary.id}
                      disabled={isMutating || Boolean(formMode)}
                    >
                      Delete
                    </Button>
                  </div>
                }
              >
                <dl className="mb-0">
                  <div className="d-flex justify-content-between gap-3 mb-2">
                    <dt className="small text-muted fw-normal">Nickname</dt>
                    <dd className="small fw-medium text-end mb-0">
                      {beneficiary.nickname || '—'}
                    </dd>
                  </div>
                  <div className="d-flex justify-content-between gap-3">
                    <dt className="small text-muted fw-normal">Account number</dt>
                    <dd className="small fw-semibold font-monospace text-end mb-0">
                      {beneficiary.maskedAccountNumber}
                    </dd>
                  </div>
                </dl>
              </Card>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
