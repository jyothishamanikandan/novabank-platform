import { describe, expect, it } from 'vitest';
import { formatCurrency } from '../utils/formatters';

describe('formatters', () => {
  it('formats numeric and string amounts as USD currency', () => {
    expect(formatCurrency(12845.5)).toBe('$12,845.50');
    expect(formatCurrency('42300.00')).toBe('$42,300.00');
  });

  it('safely handles invalid values', () => {
    expect(formatCurrency('invalid')).toBe('$0.00');
  });
});
