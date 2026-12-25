export interface Beneficiary {
  id: string;
  name: string;
  bankName: string;
  nickname: string | null;
  maskedAccountNumber: string;
}

export interface CreateBeneficiaryInput {
  name: string;
  bankName: string;
  accountNumber: string;
  routingCode?: string;
  nickname?: string;
}

export type UpdateBeneficiaryInput = Partial<CreateBeneficiaryInput>;
