import { useState } from 'react';
import { FiBell, FiMail, FiSend } from 'react-icons/fi';
import {
  AlertBanner,
  Button,
  Card,
  DataTable,
  FormInput,
  FormSelect,
  FormSwitch,
  FormTextarea,
  LoadingSpinner,
  StatusBadge,
  type TableColumn,
} from '../../components/common';
import { AppShell } from '../../components/layout/AppShell';
import { useToast } from '../../context/ToastContext';

interface TokenSample {
  name: string;
  hex: string;
  usage: string;
}

const colorTokens: TokenSample[] = [
  { name: 'Primary Navy', hex: '#102B52', usage: 'Sidebar, headings, hero, primary actions' },
  { name: 'Deep Navy', hex: '#091A33', usage: 'Gradients, footer, card shadows' },
  { name: 'Subtle Gold', hex: '#C9A24B', usage: 'Active highlights, accents, premium badges' },
  { name: 'Surface White', hex: '#FFFFFF', usage: 'Cards, tables, topbar, modals' },
  { name: 'Light Canvas', hex: '#F3F5F8', usage: 'Dashboard background & subtle containers' },
];

export function DesignSystemPage() {
  const { notify } = useToast();
  const [onlinePayments, setOnlinePayments] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);

  const columns: TableColumn<TokenSample>[] = [
    {
      key: 'name',
      header: 'Token',
      sortable: true,
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="d-flex align-items-center gap-2">
          <span
            className="rounded-2 border"
            style={{ width: 22, height: 22, backgroundColor: row.hex, display: 'inline-block' }}
          />
          <span className="fw-semibold">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'hex',
      header: 'Value',
      render: (row) => <code className="small">{row.hex}</code>,
    },
    {
      key: 'usage',
      header: 'Usage',
      render: (row) => <span className="text-muted small">{row.usage}</span>,
    },
  ];

  return (
    <AppShell pageTitle="UI Design System">
      <div className="mb-4">
        <h2 className="h4 fw-bold mb-1" style={{ color: 'var(--nb-navy)' }}>
          NovaBank Component Library
        </h2>
        <p className="text-muted small mb-0">
          Reusable React + TypeScript + Bootstrap 5 primitives powering all NovaBank modules.
        </p>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <Card title="Buttons & Variants" subtitle="Consistent states, icons, and loading feedback">
            <div className="d-flex flex-wrap gap-2 mb-3">
              <Button variant="navy">Navy Primary</Button>
              <Button variant="gold">Gold Accent</Button>
              <Button variant="outline-navy">Outline Navy</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Button variant="navy" size="sm" leftIcon={<FiSend size={14} />}>
                Small Icon
              </Button>
              <Button variant="gold" size="sm" loading>
                Processing
              </Button>
              <Button variant="outline-navy" size="sm" disabled>
                Disabled
              </Button>
            </div>
          </Card>
        </div>

        <div className="col-12 col-lg-6">
          <Card title="Status Badges & Notifications" subtitle="Semantic pills and interactive toast alerts">
            <div className="d-flex flex-wrap gap-2 mb-3">
              <StatusBadge label="Navy" tone="navy" />
              <StatusBadge label="Gold Demo" tone="gold" dot />
              <StatusBadge label="Completed" tone="success" dot />
              <StatusBadge label="Pending" tone="warning" dot />
              <StatusBadge label="Suspended" tone="danger" dot />
              <StatusBadge label="Neutral" tone="neutral" />
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Button
                variant="outline-navy"
                size="sm"
                leftIcon={<FiBell size={14} />}
                onClick={() => notify({ tone: 'success', title: 'Success toast', message: 'Transfer simulation recorded.' })}
              >
                Success Toast
              </Button>
              <Button
                variant="outline-navy"
                size="sm"
                onClick={() => notify({ tone: 'warning', title: 'Warning toast', message: 'Approaching daily limit.' })}
              >
                Warning Toast
              </Button>
              <Button
                variant="outline-navy"
                size="sm"
                onClick={() => notify({ tone: 'danger', title: 'Error toast', message: 'Insufficient test balance.' })}
              >
                Error Toast
              </Button>
            </div>
          </Card>
        </div>

        <div className="col-12 col-lg-6">
          <Card title="Form Controls" subtitle="Inputs, selects, validation states, and switches">
            <div className="row g-3">
              <div className="col-md-6">
                <FormInput label="Email Address" leftIcon={<FiMail size={15} />} placeholder="claire@novabank.demo" requiredMark />
              </div>
              <div className="col-md-6">
                <FormSelect
                  label="Account Type"
                  options={[
                    { label: 'Checking', value: 'CHECKING' },
                    { label: 'Savings', value: 'SAVINGS' },
                    { label: 'Business', value: 'BUSINESS' },
                  ]}
                />
              </div>
              <div className="col-md-6">
                <FormInput label="Transfer Amount" defaultValue="-50.00" error="Amount must be greater than $0.00" />
              </div>
              <div className="col-md-6">
                <FormInput label="Reference Note" placeholder="Optional memo" helperText="Visible on statements" />
              </div>
              <div className="col-12">
                <FormTextarea label="Internal Memo" placeholder="Add details for this simulated request..." rows={2} />
              </div>
              <div className="col-12 d-flex flex-column gap-3 pt-2 border-top">
                <FormSwitch
                  id="online-payments-switch"
                  label="Online Card Payments"
                  description="Allow simulated e-commerce authorizations"
                  checked={onlinePayments}
                  onChange={setOnlinePayments}
                />
                <FormSwitch
                  id="email-alerts-switch"
                  label="Instant Email Alerts"
                  description="Receive notifications on every transaction"
                  checked={emailAlerts}
                  onChange={setEmailAlerts}
                />
              </div>
            </div>
          </Card>
        </div>

        <div className="col-12 col-lg-6">
          <Card title="Alert Banners & Loaders" subtitle="Inline system messages and feedback states">
            <div className="d-flex flex-column gap-3">
              <AlertBanner tone="info" title="Informational" message="JWT sessions automatically refresh every 15 minutes." />
              <AlertBanner tone="success" title="Verified" message="Atomic PostgreSQL balance constraints active." />
              <AlertBanner tone="warning" title="Demo Notice" message="Fictional portfolio balances only — no real money." />
              <AlertBanner tone="danger" title="Declined" message="Example error banner for insufficient funds." />
              <div className="border rounded-3 bg-light-subtle">
                <LoadingSpinner label="Syncing simulated ledger..." />
              </div>
            </div>
          </Card>
        </div>

        <div className="col-12">
          <Card
            title="Color Tokens Table"
            subtitle="Sortable DataTable with skeleton loading toggle"
            paddingClass="p-0"
            headerAction={
              <Button variant="outline-navy" size="sm" onClick={() => setTableLoading((prev) => !prev)}>
                {tableLoading ? 'Show Data' : 'Preview Skeleton'}
              </Button>
            }
          >
            <DataTable
              columns={columns}
              data={colorTokens}
              rowKey={(row) => row.name}
              loading={tableLoading}
            />
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
