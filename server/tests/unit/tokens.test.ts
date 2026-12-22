import { UserRole } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  hashToken,
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../../src/utils/tokens';

describe('JWT and token utilities', () => {
  it('signs and verifies access tokens with user claims', () => {
    const token = signAccessToken({
      id: 'user-123',
      email: 'claire@novabank.demo',
      role: UserRole.CUSTOMER,
    });

    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('user-123');
    expect(decoded.email).toBe('claire@novabank.demo');
    expect(decoded.role).toBe(UserRole.CUSTOMER);
    expect(decoded.type).toBe('access');
  });

  it('signs and verifies refresh tokens and rejects token type confusion', () => {
    const { token, jti, expiresAt } = signRefreshToken('user-123');
    const decoded = verifyRefreshToken(token);

    expect(decoded.sub).toBe('user-123');
    expect(decoded.jti).toBe(jti);
    expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(() => verifyAccessToken(token)).toThrow();
  });

  it('hashes tokens deterministically without storing raw token', () => {
    const raw = 'secret-refresh-token-value';
    const hashed = hashToken(raw);
    expect(hashed).not.toBe(raw);
    expect(hashed).toBe(hashToken(raw));
    expect(hashed).toHaveLength(64);
  });

  it('parses duration strings accurately', () => {
    expect(parseDurationToMs('15m')).toBe(15 * 60 * 1000);
    expect(parseDurationToMs('7d')).toBe(7 * 24 * 60 * 60 * 1000);
    expect(parseDurationToMs('2h')).toBe(2 * 60 * 60 * 1000);
  });
});
