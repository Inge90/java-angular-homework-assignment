import { createFeatureSelector, createSelector } from '@ngrx/store';
import { AccountState } from './account.reducer';

export const selectAccountState = createFeatureSelector<AccountState>('accounts');

export const selectAccounts = createSelector(
  selectAccountState,
  (state: AccountState) => state.accounts
);

export const selectOwnerName = createSelector(
  selectAccountState,
  (state: AccountState) => state.ownerName
);

export const selectLoading = createSelector(
  selectAccountState,
  (state: AccountState) => state.loading
);

export const selectError = createSelector(
  selectAccountState,
  (state: AccountState) => state.error
);

// Account overview selectors
export const selectSelectedAccount = createSelector(
  selectAccountState,
  (state: AccountState) => state.selectedAccount
);

export const selectTransactions = createSelector(
  selectAccountState,
  (state: AccountState) => state.transactions
);

export const selectLoadingDetails = createSelector(
  selectAccountState,
  (state: AccountState) => state.loadingDetails
);

export const selectErrorDetails = createSelector(
  selectAccountState,
  (state: AccountState) => state.errorDetails
);

// Parameterized selector for single transaction
export const selectTransactionById = (transactionId: number) => createSelector(
  selectTransactions,
  (transactions) => transactions.find(t => t.id === transactionId) || null
);
