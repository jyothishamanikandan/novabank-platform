import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Button, DataTable, StatusBadge, type TableColumn } from '../components/common';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LandingPage } from '../pages/public/LandingPage';

vi.mock('../api/authApi', () => ({
  refreshRequest: vi.fn().mockRejectedValue(new Error('No session')),
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  logoutRequest: vi.fn(),
  getMeRequest: vi.fn(),
}));

interface Row {
  id: string;
  label: string;
  amount: number;
}

describe('NovaBank UI design system', () => {
  it('renders Button loading state and disables click', () => {
    const onClick = vi.fn();
    render(
      <Button variant="gold" loading onClick={onClick}>
        Submit
      </Button>
    );

    const btn = screen.getByRole('button', { name: /submit/i });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('renders StatusBadge with semantic label', () => {
    render(<StatusBadge label="Simulated" tone="gold" dot />);
    expect(screen.getByText('Simulated')).toBeInTheDocument();
  });

  it('sorts DataTable rows and shows empty state when data is empty', () => {
    const columns: TableColumn<Row>[] = [
      {
        key: 'label',
        header: 'Item',
        sortable: true,
        sortValue: (r) => r.label,
        render: (r) => r.label,
      },
      {
        key: 'amount',
        header: 'Amount',
        sortable: true,
        sortValue: (r) => r.amount,
        render: (r) => `$${r.amount}`,
      },
    ];

    const data: Row[] = [
      { id: '1', label: 'Beta', amount: 200 },
      { id: '2', label: 'Alpha', amount: 100 },
    ];

    const { rerender } = render(<DataTable columns={columns} data={data} rowKey={(r) => r.id} />);
    fireEvent.click(screen.getByText('Item'));

    const rows = screen.getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Alpha');
    expect(rows[2]).toHaveTextContent('Beta');

    rerender(
      <DataTable
        columns={columns}
        data={[]}
        rowKey={(r) => r.id}
        emptyTitle="Nothing here"
        emptyDescription="No rows match."
      />
    );
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('renders LandingPage hero and simulation notice', () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    expect(screen.getByText(/Modern digital banking built with institutional clarity/i)).toBeInTheDocument();
    expect(screen.getByText(/Banking Simulation Notice/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Explore Dashboard/i })).toBeInTheDocument();
  });
});
