import crypto from 'crypto';

export function generateAccountNumber(prefix = 'NVB'): string {
  const digits = crypto.randomInt(1000000000, 9999999999).toString();
  return `${prefix}${digits}`;
}

export function generateReferenceNumber(prefix = 'TXN'): string {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}
