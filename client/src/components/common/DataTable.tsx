import { useMemo, useState, type ReactNode } from 'react';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';
import { EmptyState } from './Notifications';

export type SortDirection = 'asc' | 'desc';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  initialSortKey?: string;
  initialSortDirection?: SortDirection;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  initialSortKey,
  initialSortDirection = 'desc',
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(initialSortKey ?? null);
  const [sortDir, setSortDir] = useState<SortDirection>(initialSortDirection);

  const handleSort = (col: TableColumn<T>) => {
    if (!col.sortable) return;
    if (sortKey === col.key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col.key);
      setSortDir('asc');
    }
  };

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || !col.sortValue) return data;
    const getter = col.sortValue;
    return [...data].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [columns, data, sortDir, sortKey]);

  const alignClass = (align?: TableColumn<T>['align']) =>
    align === 'right' ? 'text-end' : align === 'center' ? 'text-center' : 'text-start';

  if (!loading && data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="table-responsive">
      <table className="table nb-table align-middle">
        <thead>
          <tr>
            {columns.map((col) => {
              const active = sortKey === col.key;
              return (
                <th
                  key={col.key}
                  className={`${alignClass(col.align)} ${col.sortable ? 'nb-sortable-th' : ''}`}
                  onClick={() => handleSort(col)}
                  aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <span className="d-inline-flex align-items-center gap-1">
                    {col.header}
                    {col.sortable && (
                      <span className="d-inline-flex flex-column" style={{ lineHeight: 0.7, opacity: active ? 1 : 0.4 }}>
                        <FiChevronUp
                          size={11}
                          style={{ color: active && sortDir === 'asc' ? 'var(--nb-navy)' : 'currentColor' }}
                        />
                        <FiChevronDown
                          size={11}
                          style={{ color: active && sortDir === 'desc' ? 'var(--nb-navy)' : 'currentColor' }}
                        />
                      </span>
                    )}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: 5 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      <div className="nb-skeleton" style={{ height: 16, width: col.align === 'right' ? '60%' : '82%', marginLeft: col.align === 'right' ? 'auto' : 0 }} />
                    </td>
                  ))}
                </tr>
              ))
            : sortedData.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((col) => (
                    <td key={col.key} className={alignClass(col.align)}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
