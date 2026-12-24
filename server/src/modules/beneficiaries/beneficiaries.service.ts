import { prisma } from '../../config/prisma';

function maskAccountNumber(accountNumber: string): string {
  const visibleDigits = accountNumber.length > 4 ? accountNumber.slice(-4) : '••••';
  return `•••• ${visibleDigits}`;
}

export async function getCustomerBeneficiaries(userId: string) {
  const beneficiaries = await prisma.beneficiary.findMany({
    where: { userId },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      name: true,
      bankName: true,
      nickname: true,
      accountNumber: true,
    },
  });

  return beneficiaries.map((beneficiary) => ({
    id: beneficiary.id,
    name: beneficiary.name,
    bankName: beneficiary.bankName,
    nickname: beneficiary.nickname,
    maskedAccountNumber: maskAccountNumber(beneficiary.accountNumber),
  }));
}
