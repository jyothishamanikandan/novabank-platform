export type TransferType = 'INTERNAL' | 'EXTERNAL_SIM';

interface TransferDetailsBase {
  fromAccountId: string;
  amount: string;
  description: string;
}

export type TransferDetails =
  | (TransferDetailsBase & {
      transferType: 'INTERNAL';
      toAccountId: string;
    })
  | (TransferDetailsBase & {
      transferType: 'EXTERNAL_SIM';
      beneficiaryId: string;
    });

export type CreateTransferInput = TransferDetails & {
  idempotencyKey: string;
};

export interface TransferAccountSummary {
  id: string;
  nickname: string;
  maskedNumber: string;
}

export interface TransferBeneficiarySummary {
  id: string;
  name: string;
  bankName: string;
  nickname: string | null;
  maskedAccountNumber: string;
}

export interface TransferLedgerEntry {
  id: string;
  accountId: string;
  direction: 'DEBIT' | 'CREDIT';
  amount: string;
  balanceAfter: string;
  referenceNumber: string;
  occurredAt: string;
}

export interface Transfer {
  id: string;
  referenceNumber: string;
  transferType: TransferType;
  status: 'COMPLETED' | 'FAILED' | 'REVERSED';
  amount: string;
  currency: string;
  description: string;
  createdAt: string;
  fromAccount: TransferAccountSummary;
  toAccount: TransferAccountSummary | null;
  beneficiary: TransferBeneficiarySummary | null;
  transactions: TransferLedgerEntry[];
}
