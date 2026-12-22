import { describe, expect, it } from 'vitest';
import { buildPaginationMeta, normalizePagination } from '../../src/utils/pagination';

describe('pagination utilities', () => {
  it('defaults to page 1 and limit 10', () => {
    expect(normalizePagination()).toEqual({ page: 1, limit: 10, skip: 0, take: 10 });
  });

  it('clamps invalid page and excessive limit safely', () => {
    expect(normalizePagination(-3, 500)).toEqual({ page: 1, limit: 100, skip: 0, take: 100 });
  });

  it('calculates skip and totalPages accurately', () => {
    const p = normalizePagination(3, 15);
    expect(p.skip).toBe(30);
    expect(buildPaginationMeta(31, p.page, p.limit)).toEqual({
      page: 3,
      limit: 15,
      total: 31,
      totalPages: 3,
    });
  });

  it('returns 0 totalPages when total is 0', () => {
    expect(buildPaginationMeta(0, 1, 10).totalPages).toBe(0);
  });
});
