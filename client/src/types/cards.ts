export type CardBrand = 'VISA' | 'MASTERCARD';
export type CardType = 'DEBIT' | 'VIRTUAL';
export type CardStatus = 'ACTIVE' | 'FROZEN' | 'CANCELLED';
export type UpdatableCardStatus = Exclude<CardStatus, 'CANCELLED'>;
export type CardAccountType = 'CHECKING' | 'SAVINGS' | 'BUSINESS';

export interface CardAccount {
  id: string;
  nickname: string;
  accountType: CardAccountType;
  currency: string;
}

export interface BankCard {
  id: string;
  cardholderName: string;
  maskedNumber: string;
  lastFour: string;
  brand: CardBrand;
  cardType: CardType;
  expiryMonth: number;
  expiryYear: number;
  status: CardStatus;
  dailyLimit: string;
  onlineEnabled: boolean;
  contactlessEnabled: boolean;
  account: CardAccount;
}

export interface UpdateCardControlsInput {
  dailyLimit?: string;
  onlineEnabled?: boolean;
  contactlessEnabled?: boolean;
}
