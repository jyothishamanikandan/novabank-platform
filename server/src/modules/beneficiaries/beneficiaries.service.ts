import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type {
  CreateBeneficiaryInput,
  UpdateBeneficiaryInput,
} from './beneficiaries.validator';

const beneficiarySelect = {
  id: true,
  name: true,
  bankName: true,
  nickname: true,
  accountNumber: true,
} satisfies Prisma.BeneficiarySelect;

type BeneficiaryRecord = Prisma.BeneficiaryGetPayload<{
  select: typeof beneficiarySelect;
}>;

function maskAccountNumber(accountNumber: string): string {
  const visibleDigits = accountNumber.length > 4 ? accountNumber.slice(-4) : '••••';
  return `•••• ${visibleDigits}`;
}

function toBeneficiaryResponse(beneficiary: BeneficiaryRecord) {
  return {
    id: beneficiary.id,
    name: beneficiary.name,
    bankName: beneficiary.bankName,
    nickname: beneficiary.nickname,
    maskedAccountNumber: maskAccountNumber(beneficiary.accountNumber),
  };
}

function handleWriteError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      throw new AppError('A beneficiary with this bank and account number already exists.', 409);
    }
    if (error.code === 'P2025') {
      throw new AppError('Beneficiary not found.', 404);
    }
  }

  throw error;
}

export async function getCustomerBeneficiaries(userId: string) {
  const beneficiaries = await prisma.beneficiary.findMany({
    where: { userId },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    select: beneficiarySelect,
  });

  return beneficiaries.map(toBeneficiaryResponse);
}

export async function createCustomerBeneficiary(
  userId: string,
  input: CreateBeneficiaryInput
) {
  try {
    const beneficiary = await prisma.beneficiary.create({
      data: { ...input, userId },
      select: beneficiarySelect,
    });

    return toBeneficiaryResponse(beneficiary);
  } catch (error) {
    handleWriteError(error);
  }
}

export async function updateCustomerBeneficiary(
  userId: string,
  beneficiaryId: string,
  input: UpdateBeneficiaryInput
) {
  try {
    const beneficiary = await prisma.beneficiary.update({
      where: { id: beneficiaryId, userId },
      data: input,
      select: beneficiarySelect,
    });

    return toBeneficiaryResponse(beneficiary);
  } catch (error) {
    handleWriteError(error);
  }
}

export async function deleteCustomerBeneficiary(userId: string, beneficiaryId: string) {
  const result = await prisma.beneficiary.deleteMany({
    where: { id: beneficiaryId, userId },
  });

  if (result.count === 0) {
    throw new AppError('Beneficiary not found.', 404);
  }
}
