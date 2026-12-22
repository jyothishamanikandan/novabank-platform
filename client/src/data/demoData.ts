export interface DemoAccount {
  id: string;
  nickname: string;
  accountType: 'CHECKING' | 'SAVINGS' | 'BUSINESS';
  maskedNumber: string;
  balance: number;
  dailyLimit: number;
  status: 'ACTIVE' | 'FROZEN';
  apy?: string;
}

export interface DemoCard {
  id: string;
  cardholderName: string;
  maskedNumber: string;
  lastFour: string;
  brand: 'VISA' | 'MASTERCARD';
  cardType: 'DEBIT' | 'VIRTUAL';
  expiry: string;
  status: 'ACTIVE' | 'FROZEN';
  dailyLimit: number;
  variant: 'navy' | 'gold';
}

export interface DemoTransaction {
  id: string;
  date: string;
  counterparty: string;
  description: string;
  category: 'Deposit' | 'Transfer' | 'Card' | 'Utilities' | 'Dining' | 'Travel';
  account: string;
  direction: 'CREDIT' | 'DEBIT';
  amount: number;
  status: 'Completed' | 'Pending';
  reference: string;
}

export interface CashFlowPoint {
  month: string;
  income: number;
  expenses: number;
}

export interface SpendingSlice {
  name: string;
  value: number;
  color: string;
}

export const DEMO_CUSTOMER = {
  firstName: 'Claire',
  lastName: 'Bennett',
  fullName: 'Claire Bennett',
  email: 'claire.bennett@novabank.demo',
  initials: 'CB',
  tier: 'Private Digital Member',
};

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'acc-1',
    nickname: 'Everyday Checking',
    accountType: 'CHECKING',
    maskedNumber: '•••• 5811',
    balance: 14820.5,
    dailyLimit: 10000,
    status: 'ACTIVE',
  },
  {
    id: 'acc-2',
    nickname: 'High-Yield Reserve',
    accountType: 'SAVINGS',
    maskedNumber: '•••• 5829',
    balance: 46350.0,
    dailyLimit: 15000,
    status: 'ACTIVE',
    apy: '4.35% APY',
  },
  {
    id: 'acc-3',
    nickname: 'Studio Operating',
    accountType: 'BUSINESS',
    maskedNumber: '•••• 1204',
    balance: 28410.75,
    dailyLimit: 25000,
    status: 'ACTIVE',
  },
];

export const DEMO_CARDS: DemoCard[] = [
  {
    id: 'card-1',
    cardholderName: 'CLAIRE BENNETT',
    maskedNumber: '•••• •••• •••• 4821',
    lastFour: '4821',
    brand: 'VISA',
    cardType: 'DEBIT',
    expiry: '09/29',
    status: 'ACTIVE',
    dailyLimit: 3000,
    variant: 'navy',
  },
  {
    id: 'card-2',
    cardholderName: 'CLAIRE BENNETT',
    maskedNumber: '•••• •••• •••• 7319',
    lastFour: '7319',
    brand: 'MASTERCARD',
    cardType: 'VIRTUAL',
    expiry: '04/28',
    status: 'ACTIVE',
    dailyLimit: 1000,
    variant: 'gold',
  },
];

export const DEMO_CASH_FLOW: CashFlowPoint[] = [
  { month: 'Jul', income: 8200, expenses: 4920 },
  { month: 'Aug', income: 8450, expenses: 5340 },
  { month: 'Sep', income: 9100, expenses: 4860 },
  { month: 'Oct', income: 8780, expenses: 5620 },
  { month: 'Nov', income: 9640, expenses: 5190 },
  { month: 'Dec', income: 10250, expenses: 4780 },
];

export const DEMO_SPENDING_BREAKDOWN: SpendingSlice[] = [
  { name: 'Housing & Utilities', value: 1890, color: '#102B52' },
  { name: 'Transfers & Family', value: 1250, color: '#C9A24B' },
  { name: 'Dining & Groceries', value: 740, color: '#2F558A' },
  { name: 'Travel & Transit', value: 520, color: '#647C9E' },
  { name: 'Subscriptions', value: 380, color: '#B4C2D4' },
];

export const DEMO_TRANSACTIONS: DemoTransaction[] = [
  {
    id: 'tx-1',
    date: '2026-12-19',
    counterparty: 'Northstar Technologies Inc.',
    description: 'Bi-weekly payroll deposit',
    category: 'Deposit',
    account: 'Everyday Checking',
    direction: 'CREDIT',
    amount: 5125.0,
    status: 'Completed',
    reference: 'NVB-2612-8491',
  },
  {
    id: 'tx-2',
    date: '2026-12-18',
    counterparty: 'Marcus Chen Studio',
    description: 'Brand identity milestone',
    category: 'Transfer',
    account: 'Studio Operating',
    direction: 'DEBIT',
    amount: 1250.0,
    status: 'Completed',
    reference: 'NVB-2612-8472',
  },
  {
    id: 'tx-3',
    date: '2026-12-16',
    counterparty: 'Metro Grid Utilities',
    description: 'Electricity & fiber internet',
    category: 'Utilities',
    account: 'Everyday Checking',
    direction: 'DEBIT',
    amount: 284.6,
    status: 'Completed',
    reference: 'NVB-2612-8410',
  },
  {
    id: 'tx-4',
    date: '2026-12-15',
    counterparty: 'Harbor Fresh Market',
    description: 'Groceries & essentials',
    category: 'Dining',
    account: 'Everyday Checking',
    direction: 'DEBIT',
    amount: 162.35,
    status: 'Completed',
    reference: 'NVB-2612-8394',
  },
  {
    id: 'tx-5',
    date: '2026-12-13',
    counterparty: 'Atlantic Rail Express',
    description: 'Business travel booking',
    category: 'Travel',
    account: 'Studio Operating',
    direction: 'DEBIT',
    amount: 348.0,
    status: 'Pending',
    reference: 'NVB-2612-8321',
  },
  {
    id: 'tx-6',
    date: '2026-12-11',
    counterparty: 'NovaBank Reserve Yield',
    description: 'Monthly interest payout',
    category: 'Deposit',
    account: 'High-Yield Reserve',
    direction: 'CREDIT',
    amount: 168.42,
    status: 'Completed',
    reference: 'NVB-2612-8275',
  },
  {
    id: 'tx-7',
    date: '2026-12-09',
    counterparty: 'Lumina Cloud Hosting',
    description: 'Infrastructure subscription',
    category: 'Card',
    account: 'Studio Operating',
    direction: 'DEBIT',
    amount: 129.0,
    status: 'Completed',
    reference: 'NVB-2612-8204',
  },
];
