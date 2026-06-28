import { createAction, props } from '@ngrx/store';

export interface Account {
  id: number;
  accountNumber: string;
  ownerName: string;
  balance: number;
  currency: string;
}

export interface Transaction {
  id: number;
  account: Account;
  amount: number;
  currency: string;
  transactionType: 'DEPOSIT' | 'WITHDRAWAL' | 'EXCHANGE_DEBIT' | 'EXCHANGE_CREDIT';
  createdAt: string;
}

export const setOwnerName = createAction(
  '[Account] Set Owner Name',
  props<{ ownerName: string }>()
);

export const loadAccounts = createAction(
  '[Account] Load Accounts',
  props<{ ownerName: string }>()
);

export const loadAccountsSuccess = createAction(
  '[Account] Load Accounts Success',
  props<{ accounts: Account[] }>()
);

export const loadAccountsFailure = createAction(
  '[Account] Load Accounts Failure',
  props<{ error: string }>()
);

// Actions for single account details
export const loadAccountDetails = createAction(
  '[Account] Load Account Details',
  props<{ accountNumber: string }>()
);

export const loadAccountDetailsSuccess = createAction(
  '[Account] Load Account Details Success',
  props<{ account: Account }>()
);

export const loadAccountDetailsFailure = createAction(
  '[Account] Load Account Details Failure',
  props<{ error: string }>()
);

export interface PaginatedTransactions {
  content: Transaction[];
  last: boolean;
  totalElements: number;
  totalPages: number;
  number: number;
}

// Actions for transaction history
export const loadTransactions = createAction(
  '[Account] Load Transactions',
  props<{ accountNumber: string; page?: number }>()
);

export const loadTransactionsSuccess = createAction(
  '[Account] Load Transactions Success',
  props<{ transactions: Transaction[]; page?: number }>()
);

export const loadTransactionsFailure = createAction(
  '[Account] Load Transactions Failure',
  props<{ error: string }>()
);
