export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginationMeta extends PaginationParams {
  total: number;
  totalPages: number;
}

export function normalizePagination(
  page?: number,
  limit?: number,
  maxLimit = 100
): { page: number; limit: number; skip: number; take: number } {
  const safePage = Math.max(1, Math.floor(page ?? 1));
  const safeLimit = Math.min(maxLimit, Math.max(1, Math.floor(limit ?? 10)));

  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
    take: safeLimit,
  };
}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}
