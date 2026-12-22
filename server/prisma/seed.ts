import 'dotenv/config';
import bcrypt from 'bcrypt';
import {
  AccountStatus,
  AccountType,
  CardBrand,
  CardStatus,
  CardType,
  KycStatus,
  Prisma,
  PrismaClient,
  TransactionCategory,
  TransactionDirection,
  TransferStatus,
  TransferType,
  UserRole,
  UserStatus,
} from '@prisma/client';

const prisma = new PrismaClient();

function daysAgo(days: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date;
}

async function main() {
  console.log('Seeding NovaBank fictional demo data...');

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'AdminDemo@2026!';
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD ?? 'CustomerDemo@2026!';

  const [adminHash, customerHash] = await Promise.all([
    bcrypt.hash(adminPassword, saltRounds),
    bcrypt.hash(customerPassword, saltRounds),
  ]);

  // 1. Fictional Users + 1:1 Customer Profiles
  const admin = await prisma.user.upsert({
    where: { email: 'admin@novabank.demo' },
    update: {},
    create: {
      email: 'admin@novabank.demo',
      passwordHash: adminHash,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      profile: {
        create: {
          firstName: 'Eleanor',
          lastName: 'Vance',
          phone: '+1-555-0100',
          dateOfBirth: new Date('1986-03-14'),
          addressLine1: '100 Harbor Plaza',
          addressLine2: 'Suite 400',
          city: 'New York',
          state: 'NY',
          postalCode: '10005',
          country: 'US',
          kycStatus: KycStatus.VERIFIED,
          preferredCurrency: 'USD',
        },
      },
    },
  });

  const claire = await prisma.user.upsert({
    where: { email: 'claire.bennett@novabank.demo' },
    update: {},
    create: {
      email: 'claire.bennett@novabank.demo',
      passwordHash: customerHash,
      role: UserRole.CUSTOMER,
      status: UserStatus.ACTIVE,
      profile: {
        create: {
          firstName: 'Claire',
          lastName: 'Bennett',
          phone: '+1-555-0142',
          dateOfBirth: new Date('1992-07-22'),
          addressLine1: '245 Mercer Street',
          addressLine2: 'Apt 6B',
          city: 'New York',
          state: 'NY',
          postalCode: '10012',
          country: 'US',
          kycStatus: KycStatus.VERIFIED,
          preferredCurrency: 'USD',
        },
      },
    },
  });

  const marcus = await prisma.user.upsert({
    where: { email: 'marcus.chen@novabank.demo' },
    update: {},
    create: {
      email: 'marcus.chen@novabank.demo',
      passwordHash: customerHash,
      role: UserRole.CUSTOMER,
      status: UserStatus.ACTIVE,
      profile: {
        create: {
          firstName: 'Marcus',
          lastName: 'Chen',
          phone: '+1-555-0188',
          dateOfBirth: new Date('1989-11-05'),
          addressLine1: '88 Market Street',
          addressLine2: 'Floor 9',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'US',
          kycStatus: KycStatus.VERIFIED,
          preferredCurrency: 'USD',
        },
      },
    },
  });

  // 2. Bank Accounts (DECIMAL(15,2) test balances)
  const claireChecking = await prisma.bankAccount.upsert({
    where: { accountNumber: 'NVB1000245811' },
    update: {},
    create: {
      userId: claire.id,
      accountNumber: 'NVB1000245811',
      accountType: AccountType.CHECKING,
      nickname: 'Everyday Checking',
      currency: 'USD',
      balance: new Prisma.Decimal('14820.50'),
      dailyTransferLimit: new Prisma.Decimal('10000.00'),
      status: AccountStatus.ACTIVE,
    },
  });

  const claireSavings = await prisma.bankAccount.upsert({
    where: { accountNumber: 'NVB1000245829' },
    update: {},
    create: {
      userId: claire.id,
      accountNumber: 'NVB1000245829',
      accountType: AccountType.SAVINGS,
      nickname: 'High-Yield Reserve',
      currency: 'USD',
      balance: new Prisma.Decimal('46350.00'),
      dailyTransferLimit: new Prisma.Decimal('15000.00'),
      status: AccountStatus.ACTIVE,
    },
  });

  const marcusBusiness = await prisma.bankAccount.upsert({
    where: { accountNumber: 'NVB1000881204' },
    update: {},
    create: {
      userId: marcus.id,
      accountNumber: 'NVB1000881204',
      accountType: AccountType.BUSINESS,
      nickname: 'Chen Studio Operating',
      currency: 'USD',
      balance: new Prisma.Decimal('68410.75'),
      dailyTransferLimit: new Prisma.Decimal('25000.00'),
      status: AccountStatus.ACTIVE,
    },
  });

  // 3. Beneficiaries
  const benMarcus = await prisma.beneficiary.upsert({
    where: {
      userId_accountNumber_bankName: {
        userId: claire.id,
        accountNumber: 'NVB1000881204',
        bankName: 'NovaBank',
      },
    },
    update: {},
    create: {
      userId: claire.id,
      name: 'Marcus Chen',
      bankName: 'NovaBank',
      accountNumber: 'NVB1000881204',
      routingCode: 'NVBUS33',
      nickname: 'Design Consultant',
    },
  });

  await prisma.beneficiary.upsert({
    where: {
      userId_accountNumber_bankName: {
        userId: claire.id,
        accountNumber: 'EXT9021044312',
        bankName: 'Apex Heritage Bank',
      },
    },
    update: {},
    create: {
      userId: claire.id,
      name: 'David Bennett',
      bankName: 'Apex Heritage Bank',
      accountNumber: 'EXT9021044312',
      routingCode: '021000021',
      nickname: 'Family Support',
    },
  });

  // 4. Cards (masked metadata only — never real PAN/CVV, unique per accountId + lastFour)
  const cardsData = [
    {
      accountId: claireChecking.id,
      cardholderName: 'CLAIRE BENNETT',
      maskedNumber: '•••• •••• •••• 4821',
      lastFour: '4821',
      brand: CardBrand.VISA,
      cardType: CardType.DEBIT,
      expiryMonth: 9,
      expiryYear: 2029,
      status: CardStatus.ACTIVE,
      dailyLimit: new Prisma.Decimal('3000.00'),
      onlineEnabled: true,
      contactlessEnabled: true,
    },
    {
      accountId: claireChecking.id,
      cardholderName: 'CLAIRE BENNETT',
      maskedNumber: '•••• •••• •••• 7319',
      lastFour: '7319',
      brand: CardBrand.MASTERCARD,
      cardType: CardType.VIRTUAL,
      expiryMonth: 4,
      expiryYear: 2028,
      status: CardStatus.ACTIVE,
      dailyLimit: new Prisma.Decimal('1000.00'),
      onlineEnabled: true,
      contactlessEnabled: false,
    },
    {
      accountId: marcusBusiness.id,
      cardholderName: 'MARCUS CHEN',
      maskedNumber: '•••• •••• •••• 9044',
      lastFour: '9044',
      brand: CardBrand.VISA,
      cardType: CardType.DEBIT,
      expiryMonth: 11,
      expiryYear: 2029,
      status: CardStatus.ACTIVE,
      dailyLimit: new Prisma.Decimal('7500.00'),
      onlineEnabled: true,
      contactlessEnabled: true,
    },
  ];

  for (const card of cardsData) {
    await prisma.card.upsert({
      where: {
        accountId_lastFour: {
          accountId: card.accountId,
          lastFour: card.lastFour,
        },
      },
      update: {},
      create: card,
    });
  }

  // 5. Simulated Transfer + Paired Double-Entry Transactions
  const seedTransfer = await prisma.transfer.upsert({
    where: { idempotencyKey: 'seed-transfer-001' },
    update: {},
    create: {
      fromAccountId: claireChecking.id,
      toAccountId: marcusBusiness.id,
      beneficiaryId: benMarcus.id,
      idempotencyKey: 'seed-transfer-001',
      amount: new Prisma.Decimal('1250.00'),
      currency: 'USD',
      description: 'Brand identity milestone payment',
      referenceNumber: 'TXN-SEED-000101',
      transferType: TransferType.INTERNAL,
      status: TransferStatus.COMPLETED,
      createdAt: daysAgo(4),
    },
  });

  const existingTxCount = await prisma.transaction.count();
  if (existingTxCount === 0) {
    await prisma.transaction.createMany({
      data: [
        {
          accountId: claireChecking.id,
          direction: TransactionDirection.CREDIT,
          category: TransactionCategory.DEPOSIT,
          amount: new Prisma.Decimal('5125.00'),
          balanceAfter: new Prisma.Decimal('16517.10'),
          description: 'Bi-weekly payroll deposit',
          counterpartyName: 'Northstar Technologies Inc.',
          referenceNumber: 'TXN-SEED-000095',
          occurredAt: daysAgo(15),
        },
        {
          accountId: claireChecking.id,
          direction: TransactionDirection.DEBIT,
          category: TransactionCategory.PAYMENT,
          amount: new Prisma.Decimal('284.60'),
          balanceAfter: new Prisma.Decimal('16232.50'),
          description: 'Electricity & fiber internet',
          counterpartyName: 'Metro Grid Utilities',
          referenceNumber: 'TXN-SEED-000096',
          occurredAt: daysAgo(10),
        },
        {
          accountId: claireChecking.id,
          direction: TransactionDirection.DEBIT,
          category: TransactionCategory.CARD,
          amount: new Prisma.Decimal('162.00'),
          balanceAfter: new Prisma.Decimal('16070.50'),
          description: 'Groceries & essentials',
          counterpartyName: 'Harbor Fresh Market',
          referenceNumber: 'TXN-SEED-000097',
          occurredAt: daysAgo(7),
        },
        {
          accountId: claireChecking.id,
          transferId: seedTransfer.id,
          direction: TransactionDirection.DEBIT,
          category: TransactionCategory.TRANSFER,
          amount: new Prisma.Decimal('1250.00'),
          balanceAfter: new Prisma.Decimal('14820.50'),
          description: 'Brand identity milestone payment',
          counterpartyName: 'Marcus Chen Studio',
          referenceNumber: 'TXN-SEED-000101',
          occurredAt: daysAgo(4),
        },
        {
          accountId: marcusBusiness.id,
          transferId: seedTransfer.id,
          direction: TransactionDirection.CREDIT,
          category: TransactionCategory.TRANSFER,
          amount: new Prisma.Decimal('1250.00'),
          balanceAfter: new Prisma.Decimal('68410.75'),
          description: 'Brand identity milestone payment',
          counterpartyName: 'Claire Bennett',
          referenceNumber: 'TXN-SEED-000101',
          occurredAt: daysAgo(4),
        },
        {
          accountId: claireSavings.id,
          direction: TransactionDirection.CREDIT,
          category: TransactionCategory.DEPOSIT,
          amount: new Prisma.Decimal('2000.00'),
          balanceAfter: new Prisma.Decimal('46350.00'),
          description: 'Scheduled savings contribution',
          counterpartyName: 'Everyday Checking',
          referenceNumber: 'TXN-SEED-000102',
          occurredAt: daysAgo(2),
        },
      ],
    });
  }

  // 6. Audit Log baseline
  const existingAudits = await prisma.auditLog.count();
  if (existingAudits === 0) {
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: 'SYSTEM_SEED_COMPLETED',
        entityType: 'System',
        entityId: 'novabank-demo',
        metadata: {
          note: 'Provisioned fictional users, customer profiles, accounts, beneficiaries, cards, and ledger entries.',
        },
        ipAddress: '127.0.0.1',
      },
    });
  }

  // 7. FAQ Knowledge Base
  const faqItems = [
    {
      question: 'Is NovaBank connected to real bank accounts or payment networks?',
      answer:
        'No. NovaBank is a simulated digital banking platform built for software engineering portfolio and interview demonstrations. All customers, balances, cards, and transfers are fictional.',
      category: 'General',
      keywords: ['real', 'simulated', 'demo', 'portfolio', 'safe', 'money'],
    },
    {
      question: 'How do fund transfers work and how are overdrafts prevented?',
      answer:
        'Every transfer executes inside an atomic PostgreSQL transaction using row-level locks. Before debiting, the server verifies account ownership, active status, available balance, daily transfer limit, and an idempotency key to prevent duplicate charges.',
      category: 'Transfers',
      keywords: ['transfer', 'send', 'overdraft', 'atomic', 'duplicate', 'limit', 'idempotency'],
    },
    {
      question: 'Can I freeze or unfreeze my debit or virtual card?',
      answer:
        'Yes. Go to the Cards page, choose your card, and toggle its status between Active and Frozen. You can also manage online payment and contactless toggles and update the simulated daily limit.',
      category: 'Cards',
      keywords: ['card', 'freeze', 'unfreeze', 'lock', 'virtual', 'limit', 'contactless', 'online'],
    },
    {
      question: 'How do I download my account statement?',
      answer:
        'Navigate to Account Statements, select an account and date range, review the opening and closing summary, and download your statement in either CSV or PDF format.',
      category: 'Statements',
      keywords: ['statement', 'pdf', 'csv', 'download', 'export', 'report', 'history'],
    },
    {
      question: 'How do I add a beneficiary for transfers?',
      answer:
        'Open the Beneficiaries page and click Add Beneficiary. Enter the recipient name, bank name, account number, and optional routing code. Once saved, they appear directly in the Fund Transfers form.',
      category: 'Beneficiaries',
      keywords: ['beneficiary', 'recipient', 'payee', 'add', 'save', 'contact'],
    },
    {
      question: 'How is my password and session protected?',
      answer:
        'Passwords are hashed with bcrypt before storage and never returned by any API. Sessions use short-lived JWT access tokens combined with revocable refresh tokens stored in httpOnly cookies.',
      category: 'Security',
      keywords: ['password', 'security', 'jwt', 'bcrypt', 'login', 'session', 'token', 'cookie'],
    },
  ];

  for (const item of faqItems) {
    await prisma.faqItem.upsert({
      where: { question: item.question },
      update: item,
      create: item,
    });
  }

  console.log('Seed completed.');
  console.log('Fictional demo accounts:');
  console.log('  Admin:    admin@novabank.demo');
  console.log('  Customer: claire.bennett@novabank.demo');
  console.log('  Customer: marcus.chen@novabank.demo');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
