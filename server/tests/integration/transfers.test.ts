import { AccountStatus, Prisma, TransferStatus, TransferType, UserRole } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  beneficiaryFindFirst: vi.fn(),
  beneficiaryFindMany: vi.fn(),
  bankAccountUpdateMany: vi.fn(),
  transferFindUnique: vi.fn(),
  transferAggregate: vi.fn(),
  transferCreate: vi.fn(),
  transactionCreate: vi.fn(),
  queryRaw: vi.fn(),
  prismaTransaction: vi.fn(),
}));

vi.mock('../../src/config/prisma', () => ({
  prisma: {
    beneficiary: {
      findFirst: mocks.beneficiaryFindFirst,
      findMany: mocks.beneficiaryFindMany,
    },
    bankAccount: {
      updateMany: mocks.bankAccountUpdateMany,
    },
    transfer: {
      findUnique: mocks.transferFindUnique,
      aggregate: mocks.transferAggregate,
      create: mocks.transferCreate,
    },
    transaction: {
      create: mocks.transactionCreate,
    },
    $transaction: mocks.prismaTransaction,
  },
}));

import { createApp } from '../../src/app';
import { signAccessToken } from '../../src/utils/tokens';

interface TestAccount {
  id: string;
  userId: string;
  nickname: string;
  accountNumber: string;
  currency: string;
  balance: Prisma.Decimal;
  dailyTransferLimit: Prisma.Decimal;
  status: AccountStatus;
}

interface TestBeneficiary {
  id: string;
  userId: string;
  name: string;
  bankName: string;
  nickname: string | null;
  accountNumber: string;
}

interface TestContext {
  balanceChanges: Map<string, Prisma.Decimal>;
  transfers: Array<Record<string, unknown>>;
  transactions: Array<Record<string, unknown>>;
  releaseLocks: Array<() => void>;
}

const app = createApp();
const accessToken = signAccessToken({
  id: 'customer-1',
  email: 'customer@novabank.demo',
  role: UserRole.CUSTOMER,
});
const sourceId = '00000000-0000-4000-8000-000000000002';
const destinationId = '00000000-0000-4000-8000-000000000001';
const beneficiaryId = '00000000-0000-4000-8000-000000000004';
const customerId = 'customer-1';

let accounts: Map<string, TestAccount>;
let beneficiaries: TestBeneficiary[];
let transfers: Array<Record<string, unknown>>;
let ledger: Array<Record<string, unknown>>;
let lockTails: Map<string, Promise<void>>;
let nextTransferId: number;
let nextTransactionId: number;
let failTransactionCreateAt: number | null;
let transactionCreateCount: number;

function account(
  id: string,
  overrides: Partial<TestAccount> = {}
): TestAccount {
  return {
    id,
    userId: customerId,
    nickname: id === sourceId ? 'Everyday Checking' : 'Savings',
    accountNumber: `NVB00000000${id.slice(-4)}`,
    currency: 'USD',
    balance: new Prisma.Decimal('500.00'),
    dailyTransferLimit: new Prisma.Decimal('1000.00'),
    status: AccountStatus.ACTIVE,
    ...overrides,
  };
}

function beneficiary(
  id = beneficiaryId,
  overrides: Partial<TestBeneficiary> = {}
): TestBeneficiary {
  return {
    id,
    userId: customerId,
    name: 'Taylor Morgan',
    bankName: 'Northstar Bank',
    nickname: 'Rent',
    accountNumber: '987654321012',
    ...overrides,
  };
}

function currentBalance(id: string, context?: TestContext): Prisma.Decimal | undefined {
  return context?.balanceChanges.get(id) ?? accounts.get(id)?.balance;
}

function findTransfer(where: Record<string, unknown>, context?: TestContext) {
  const allTransfers = [...(context?.transfers ?? []), ...transfers];
  return allTransfers.find((transfer) => {
    if (typeof where.idempotencyKey === 'string') {
      return transfer.idempotencyKey === where.idempotencyKey;
    }
    return typeof where.id === 'string' && transfer.id === where.id;
  });
}

function materializeTransfer(transfer: Record<string, unknown>, context?: TestContext) {
  const from = accounts.get(String(transfer.fromAccountId));
  const to = transfer.toAccountId ? accounts.get(String(transfer.toAccountId)) : undefined;
  const recipient = beneficiaries.find((item) => item.id === transfer.beneficiaryId);
  const allTransactions = [...(context?.transactions ?? []), ...ledger].filter(
    (item) => item.transferId === transfer.id
  );
  return {
    ...transfer,
    fromAccount: from
      ? {
          id: from.id,
          userId: from.userId,
          nickname: from.nickname,
          accountNumber: from.accountNumber,
        }
      : null,
    toAccount: to
      ? {
          id: to.id,
          userId: to.userId,
          nickname: to.nickname,
          accountNumber: to.accountNumber,
        }
      : null,
    beneficiary: recipient
      ? {
          id: recipient.id,
          userId: recipient.userId,
          name: recipient.name,
          bankName: recipient.bankName,
          nickname: recipient.nickname,
          accountNumber: recipient.accountNumber,
        }
      : null,
    transactions: allTransactions,
  };
}

async function acquireAccountLock(id: string, context: TestContext): Promise<void> {
  const previous = lockTails.get(id) ?? Promise.resolve();
  let release = () => {};
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = previous.then(() => current);
  lockTails.set(id, tail);
  await previous;
  context.releaseLocks.push(() => {
    release();
    if (lockTails.get(id) === tail) lockTails.delete(id);
  });
}

function createTransactionClient(context: TestContext) {
  return {
    $queryRaw: (strings: TemplateStringsArray, ...values: unknown[]) =>
      mocks.queryRaw(strings, ...values, context),
    beneficiary: {
      findFirst: (...args: unknown[]) => mocks.beneficiaryFindFirst(...args, context),
    },
    bankAccount: {
      updateMany: (...args: unknown[]) => mocks.bankAccountUpdateMany(...args, context),
    },
    transfer: {
      findUnique: (...args: unknown[]) => mocks.transferFindUnique(...args, context),
      aggregate: (...args: unknown[]) => mocks.transferAggregate(...args, context),
      create: (...args: unknown[]) => mocks.transferCreate(...args, context),
    },
    transaction: {
      create: (...args: unknown[]) => mocks.transactionCreate(...args, context),
    },
  };
}

function internalBody(overrides: Record<string, unknown> = {}) {
  return {
    idempotencyKey: 'internal-key-0001',
    fromAccountId: sourceId,
    toAccountId: destinationId,
    amount: '100.00',
    description: 'Move savings',
    transferType: TransferType.INTERNAL,
    ...overrides,
  };
}

function externalBody(overrides: Record<string, unknown> = {}) {
  return {
    idempotencyKey: 'external-key-0001',
    fromAccountId: sourceId,
    beneficiaryId,
    amount: '100.00',
    description: 'Monthly rent',
    transferType: TransferType.EXTERNAL_SIM,
    ...overrides,
  };
}

function postTransfer(body: Record<string, unknown>) {
  return request(app)
    .post('/api/v1/transfers')
    .set('Authorization', `Bearer ${accessToken}`)
    .send(body);
}

describe('Transfers API', () => {
  beforeEach(() => {
    accounts = new Map();
    accounts.set(sourceId, account(sourceId));
    accounts.set(destinationId, account(destinationId));
    beneficiaries = [beneficiary()];
    transfers = [];
    ledger = [];
    lockTails = new Map();
    nextTransferId = 1;
    nextTransactionId = 1;
    failTransactionCreateAt = null;
    transactionCreateCount = 0;

    mocks.beneficiaryFindFirst.mockReset();
    mocks.beneficiaryFindMany.mockReset();
    mocks.bankAccountUpdateMany.mockReset();
    mocks.transferFindUnique.mockReset();
    mocks.transferAggregate.mockReset();
    mocks.transferCreate.mockReset();
    mocks.transactionCreate.mockReset();
    mocks.queryRaw.mockReset();
    mocks.prismaTransaction.mockReset();

    mocks.beneficiaryFindMany.mockImplementation(async ({ where }: { where: { userId: string } }) =>
      beneficiaries.filter((item) => item.userId === where.userId)
    );
    mocks.beneficiaryFindFirst.mockImplementation(
      async (
        { where }: { where: { id: string; userId: string } },
        context?: TestContext
      ) => {
        void context;
        return (
          beneficiaries.find(
            (item) => item.id === where.id && item.userId === where.userId
          ) ?? null
        );
      }
    );
    mocks.queryRaw.mockImplementation(
      async (
        _strings: TemplateStringsArray,
        accountId: string,
        userId: string,
        context: TestContext
      ) => {
        await acquireAccountLock(accountId, context);
        const found = accounts.get(accountId);
        if (!found || found.userId !== userId) return [];
        return [
          {
            id: found.id,
            userId: found.userId,
            nickname: found.nickname,
            currency: found.currency,
            balance: currentBalance(found.id, context),
            dailyTransferLimit: found.dailyTransferLimit,
            status: found.status,
          },
        ];
      }
    );
    mocks.transferFindUnique.mockImplementation(
      async (
        { where }: { where: Record<string, unknown> },
        context?: TestContext
      ) => {
        const found = findTransfer(where, context);
        return found ? materializeTransfer(found, context) : null;
      }
    );
    mocks.transferAggregate.mockImplementation(
      async (
        { where }: { where: { fromAccountId: string; createdAt: { gte: Date; lt: Date } } },
        context?: TestContext
      ) => {
        const allTransfers = [...(context?.transfers ?? []), ...transfers];
        const matching = allTransfers.filter((transfer) => {
          const createdAt = transfer.createdAt as Date;
          return (
            transfer.fromAccountId === where.fromAccountId &&
            transfer.status === TransferStatus.COMPLETED &&
            createdAt >= where.createdAt.gte &&
            createdAt < where.createdAt.lt
          );
        });
        const total = matching.reduce(
          (sum, transfer) => sum.plus(transfer.amount as Prisma.Decimal),
          new Prisma.Decimal(0)
        );
        return { _sum: { amount: matching.length ? total : null } };
      }
    );
    mocks.bankAccountUpdateMany.mockImplementation(
      async (
        { where, data }: {
          where: {
            id: string;
            userId: string;
            status: AccountStatus;
            balance?: { gte: Prisma.Decimal };
          };
          data: { balance: { decrement?: Prisma.Decimal; increment?: Prisma.Decimal } };
        },
        context?: TestContext
      ) => {
        if (!context) throw new Error('Transaction context missing.');
        const found = accounts.get(where.id);
        const balance = currentBalance(where.id, context);
        if (
          !found ||
          !balance ||
          found.userId !== where.userId ||
          found.status !== where.status ||
          (where.balance?.gte && balance.lessThan(where.balance.gte))
        ) {
          return { count: 0 };
        }
        const next = data.balance.decrement
          ? balance.minus(data.balance.decrement)
          : balance.plus(data.balance.increment ?? new Prisma.Decimal(0));
        context.balanceChanges.set(where.id, next);
        return { count: 1 };
      }
    );
    mocks.transferCreate.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }, context?: TestContext) => {
        if (!context) throw new Error('Transaction context missing.');
        const created = { ...data, id: `transfer-${nextTransferId++}` };
        context.transfers.push(created);
        return created;
      }
    );
    mocks.transactionCreate.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }, context?: TestContext) => {
        if (!context) throw new Error('Transaction context missing.');
        transactionCreateCount += 1;
        if (transactionCreateCount === failTransactionCreateAt) {
          throw new Error('Injected ledger insert failure');
        }
        const created = { ...data, id: `ledger-${nextTransactionId++}` };
        context.transactions.push(created);
        return created;
      }
    );
    mocks.prismaTransaction.mockImplementation(
      async (
        callback: (tx: unknown) => Promise<unknown>,
        _options: unknown
      ) => {
        const context: TestContext = {
          balanceChanges: new Map(),
          transfers: [],
          transactions: [],
          releaseLocks: [],
        };
        try {
          const result = await callback(createTransactionClient(context));
          for (const [id, balance] of context.balanceChanges) {
            const found = accounts.get(id);
            if (found) found.balance = balance;
          }
          transfers.push(...context.transfers);
          ledger.push(...context.transactions);
          return result;
        } finally {
          for (const release of context.releaseLocks.reverse()) release();
        }
      }
    );
  });

  it('requires authentication', async () => {
    const response = await request(app).post('/api/v1/transfers').send(internalBody());

    expect(response.status).toBe(401);
    expect(mocks.prismaTransaction).not.toHaveBeenCalled();
  });

  it('documents bearer authentication in Swagger', async () => {
    const response = await request(app).get('/api/docs.json');

    expect(response.status).toBe(200);
    expect(response.body.paths['/v1/transfers'].post.security).toEqual([{ bearerAuth: [] }]);
  });

  it('rejects source and destination accounts not owned by the authenticated user', async () => {
    accounts.set(sourceId, account(sourceId, { userId: 'another-user' }));
    const sourceResponse = await postTransfer(internalBody());
    expect(sourceResponse.status).toBe(404);

    accounts.set(sourceId, account(sourceId));
    accounts.set(destinationId, account(destinationId, { userId: 'another-user' }));
    const destinationResponse = await postTransfer(internalBody());
    expect(destinationResponse.status).toBe(404);
    expect(transfers).toHaveLength(0);
  });

  it('rejects beneficiaries not owned by the authenticated user', async () => {
    beneficiaries = [beneficiary(beneficiaryId, { userId: 'another-user' })];

    const response = await postTransfer(externalBody());

    expect(response.status).toBe(404);
    expect(transfers).toHaveLength(0);
  });

  it('rejects invalid amounts and same-account transfers', async () => {
    const zero = await postTransfer(internalBody({ amount: '0' }));
    const excessivePrecision = await postTransfer(internalBody({ amount: '1.001' }));
    const sameAccount = await postTransfer(
      internalBody({ toAccountId: sourceId, idempotencyKey: 'same-account-key' })
    );
    const trustedUserId = await postTransfer(
      internalBody({ idempotencyKey: 'untrusted-user-key', userId: 'another-user' })
    );

    expect(zero.status).toBe(400);
    expect(excessivePrecision.status).toBe(400);
    expect(sameAccount.status).toBe(400);
    expect(trustedUserId.status).toBe(400);
    expect(transfers).toHaveLength(0);
  });

  it('rejects insufficient funds and transfers exceeding the daily limit', async () => {
    accounts.set(sourceId, account(sourceId, { balance: new Prisma.Decimal('50.00') }));
    const insufficient = await postTransfer(internalBody({ amount: '75.00' }));
    expect(insufficient.status).toBe(409);

    accounts.set(sourceId, account(sourceId, { dailyTransferLimit: new Prisma.Decimal('100.00') }));
    const now = new Date();
    transfers.push({
      id: 'existing-transfer',
      fromAccountId: sourceId,
      toAccountId: destinationId,
      beneficiaryId: null,
      idempotencyKey: 'prior-transfer-key',
      amount: new Prisma.Decimal('40.00'),
      currency: 'USD',
      description: 'Earlier transfer',
      referenceNumber: 'TRF-PRIOR',
      transferType: TransferType.INTERNAL,
      status: TransferStatus.COMPLETED,
      createdAt: now,
    });
    const overLimit = await postTransfer(
      internalBody({ amount: '70.00', idempotencyKey: 'over-limit-key' })
    );

    expect(overLimit.status).toBe(409);
    expect(overLimit.body.message).toMatch(/daily transfer limit/i);
    expect(transfers).toHaveLength(1);
  });

  it('rejects frozen or closed accounts', async () => {
    accounts.set(sourceId, account(sourceId, { status: AccountStatus.FROZEN }));
    const frozenSource = await postTransfer(internalBody());
    expect(frozenSource.status).toBe(409);

    accounts.set(sourceId, account(sourceId));
    accounts.set(destinationId, account(destinationId, { status: AccountStatus.CLOSED }));
    const closedDestination = await postTransfer(
      internalBody({ idempotencyKey: 'closed-destination-key' })
    );
    expect(closedDestination.status).toBe(409);
    expect(transfers).toHaveLength(0);
  });

  it('rejects unsupported cross-currency internal transfers', async () => {
    accounts.set(destinationId, account(destinationId, { currency: 'EUR' }));

    const response = await postTransfer(internalBody());

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/cross-currency/i);
    expect(transfers).toHaveLength(0);
  });

  it('atomically debits and credits an internal transfer and records both ledger entries', async () => {
    accounts.set(sourceId, account(sourceId, { balance: new Prisma.Decimal('500.00') }));
    accounts.set(destinationId, account(destinationId, { balance: new Prisma.Decimal('25.00') }));

    const response = await postTransfer(internalBody({ amount: '125.25' }));

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('COMPLETED');
    expect(response.body.data.amount).toBe('125.25');
    expect(response.body.data.fromAccount.maskedNumber).toMatch(/0002$/);
    expect(response.body.data.toAccount.maskedNumber).toMatch(/0001$/);
    expect(JSON.stringify(response.body)).not.toContain('NVB00000000');
    expect(accounts.get(sourceId)?.balance.toFixed(2)).toBe('374.75');
    expect(accounts.get(destinationId)?.balance.toFixed(2)).toBe('150.25');
    expect(ledger).toHaveLength(2);
    expect(ledger.map((entry) => entry.direction)).toEqual(['DEBIT', 'CREDIT']);
    expect(ledger.map((entry) => (entry.balanceAfter as Prisma.Decimal).toFixed(2))).toEqual([
      '374.75',
      '150.25',
    ]);
    expect(ledger.every((entry) => (entry.amount as Prisma.Decimal).gt(0))).toBe(true);
    expect(mocks.prismaTransaction.mock.calls[0]?.[1]).toMatchObject({
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });

    const lockOrder = mocks.queryRaw.mock.calls.map((call) => call[1]);
    expect(lockOrder).toEqual([destinationId, sourceId]);
    expect(mocks.queryRaw.mock.calls.every((call) => String(call[0].join(' ')).includes('FOR UPDATE'))).toBe(
      true
    );
  });

  it('records an external simulated transfer with only the source debit', async () => {
    const response = await postTransfer(externalBody());

    expect(response.status).toBe(201);
    expect(response.body.data.transferType).toBe('EXTERNAL_SIM');
    expect(response.body.data.beneficiary.maskedAccountNumber).toBe('•••• 1012');
    expect(response.body.data.beneficiary.accountNumber).toBeUndefined();
    expect(response.body.data.toAccount).toBeNull();
    expect(ledger).toHaveLength(1);
    expect(ledger[0].direction).toBe('DEBIT');
    expect((ledger[0].amount as Prisma.Decimal).toFixed(2)).toBe('100.00');
    expect(accounts.get(sourceId)?.balance.toFixed(2)).toBe('400.00');
  });

  it('replays a same-user internal transfer with its original result', async () => {
    const body = internalBody();
    const first = await postTransfer(body);
    const retry = await postTransfer(body);

    expect(first.status).toBe(201);
    expect(retry.status).toBe(200);
    expect(retry.body.data.id).toBe(first.body.data.id);
    expect(retry.body.data.toAccount.id).toBe(destinationId);
    expect(transfers).toHaveLength(1);
    expect(ledger).toHaveLength(2);
    expect(accounts.get(sourceId)?.balance.toFixed(2)).toBe('400.00');
  });

  it('rejects replay when the existing internal destination belongs to another user', async () => {
    const foreignNickname = 'Private Recipient Account';
    accounts.set(
      destinationId,
      account(destinationId, {
        userId: 'another-user',
        nickname: foreignNickname,
        accountNumber: 'NVB999999999999',
      })
    );
    transfers.push({
      id: 'legacy-internal-transfer',
      fromAccountId: sourceId,
      toAccountId: destinationId,
      beneficiaryId: null,
      idempotencyKey: 'internal-key-0001',
      amount: new Prisma.Decimal('100.00'),
      currency: 'USD',
      description: 'Move savings',
      referenceNumber: 'PRIVATE-INTERNAL-REFERENCE',
      transferType: TransferType.INTERNAL,
      status: TransferStatus.COMPLETED,
      createdAt: new Date(),
    });

    const response = await postTransfer(internalBody());

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('Idempotency key is already in use.');
    expect(JSON.stringify(response.body)).not.toContain(foreignNickname);
    expect(JSON.stringify(response.body)).not.toContain('999999999999');
    expect(transfers).toHaveLength(1);
    expect(ledger).toHaveLength(0);
  });

  it('rejects replay when the existing beneficiary belongs to another user', async () => {
    const foreignName = 'Private Beneficiary';
    const foreignAccountNumber = '123456789987';
    beneficiaries = [
      beneficiary(beneficiaryId, {
        userId: 'another-user',
        name: foreignName,
        accountNumber: foreignAccountNumber,
      }),
    ];
    transfers.push({
      id: 'legacy-external-transfer',
      fromAccountId: sourceId,
      toAccountId: null,
      beneficiaryId,
      idempotencyKey: 'external-key-0001',
      amount: new Prisma.Decimal('100.00'),
      currency: 'USD',
      description: 'Monthly rent',
      referenceNumber: 'PRIVATE-EXTERNAL-REFERENCE',
      transferType: TransferType.EXTERNAL_SIM,
      status: TransferStatus.COMPLETED,
      createdAt: new Date(),
    });

    const response = await postTransfer(externalBody());

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('Idempotency key is already in use.');
    expect(JSON.stringify(response.body)).not.toContain(foreignName);
    expect(JSON.stringify(response.body)).not.toContain(foreignAccountNumber);
    expect(transfers).toHaveLength(1);
    expect(ledger).toHaveLength(0);
  });

  it('rejects reuse of an idempotency key with different request data', async () => {
    await postTransfer(internalBody());
    const response = await postTransfer(internalBody({ amount: '101.00' }));

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/different transfer data/i);
    expect(transfers).toHaveLength(1);
    expect(accounts.get(sourceId)?.balance.toFixed(2)).toBe('400.00');
  });

  it('does not disclose another user transfer when an idempotency key collides', async () => {
    const otherOwnerId = 'another-user';
    const foreignAccountId = '00000000-0000-4000-8000-000000000006';
    accounts.set(foreignAccountId, account(foreignAccountId, { userId: otherOwnerId }));
    transfers.push({
      id: 'foreign-transfer-id',
      fromAccountId: foreignAccountId,
      toAccountId: null,
      beneficiaryId: beneficiaryId,
      idempotencyKey: 'external-key-0001',
      amount: new Prisma.Decimal('100.00'),
      currency: 'USD',
      description: 'Private transfer',
      referenceNumber: 'PRIVATE-REFERENCE',
      transferType: TransferType.EXTERNAL_SIM,
      status: TransferStatus.COMPLETED,
      createdAt: new Date(),
    });

    const response = await postTransfer(externalBody());

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/already in use/i);
    expect(JSON.stringify(response.body)).not.toContain('foreign-transfer-id');
    expect(JSON.stringify(response.body)).not.toContain('PRIVATE-REFERENCE');
    expect(transfers).toHaveLength(1);
  });

  it('rolls back balances, transfer, and ledger writes if a ledger insert fails', async () => {
    failTransactionCreateAt = 2;

    const response = await postTransfer(internalBody());

    expect(response.status).toBe(500);
    expect(accounts.get(sourceId)?.balance.toFixed(2)).toBe('500.00');
    expect(accounts.get(destinationId)?.balance.toFixed(2)).toBe('500.00');
    expect(transfers).toHaveLength(0);
    expect(ledger).toHaveLength(0);
  });

  it('serializes concurrent outgoing transfers so the source cannot be overdrawn', async () => {
    accounts.set(sourceId, account(sourceId, { balance: new Prisma.Decimal('100.00') }));
    const results = await Promise.all([
      postTransfer(internalBody({ amount: '70.00', idempotencyKey: 'concurrent-key-0001' })),
      postTransfer(internalBody({ amount: '70.00', idempotencyKey: 'concurrent-key-0002' })),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
    expect(accounts.get(sourceId)?.balance.toFixed(2)).toBe('30.00');
    expect(transfers).toHaveLength(1);
    expect(ledger).toHaveLength(2);
  });
});
