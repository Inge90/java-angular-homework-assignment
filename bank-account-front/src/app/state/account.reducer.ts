import { createReducer, on } from '@ngrx/store';
import { 
  Account, 
  Transaction, 
  setOwnerName, 
  loadAccounts, 
  loadAccountsSuccess, 
  loadAccountsFailure,
  loadAccountDetails,
  loadAccountDetailsSuccess,
  loadAccountDetailsFailure,
  loadTransactions,
  loadTransactionsSuccess,
  loadTransactionsFailure
} from './account.actions';

export interface AccountState {
  accounts: Account[];
  ownerName: string;
  loading: boolean;
  error: string | null;
  
  // Selected account overview state
  selectedAccount: Account | null;
  transactions: Transaction[];
  loadingDetails: boolean;
  errorDetails: string | null;
}

export const initialState: AccountState = {
  accounts: [],
  ownerName: 'Kati Karu',
  loading: false,
  error: null,
  
  selectedAccount: null,
  transactions: [],
  loadingDetails: false,
  errorDetails: null,
};

export const accountReducer = createReducer(
  initialState,
  
  // Dashboard account list actions
  on(setOwnerName, (state, { ownerName }) => ({
    ...state,
    ownerName,
    error: null,
  })),
  on(loadAccounts, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(loadAccountsSuccess, (state, { accounts }) => ({
    ...state,
    accounts,
    loading: false,
    error: null,
  })),
  on(loadAccountsFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
    accounts: [],
  })),
  
  // Single account details actions
  on(loadAccountDetails, (state) => ({
    ...state,
    loadingDetails: true,
    errorDetails: null,
    selectedAccount: null, // Clear previous selection
  })),
  on(loadAccountDetailsSuccess, (state, { account }) => ({
    ...state,
    selectedAccount: account,
    loadingDetails: false,
    errorDetails: null,
  })),
  on(loadAccountDetailsFailure, (state, { error }) => ({
    ...state,
    loadingDetails: false,
    errorDetails: error,
    selectedAccount: null,
  })),
  
  // Transaction history actions
  on(loadTransactions, (state, { page }) => ({
    ...state,
    loadingDetails: true,
    errorDetails: null,
    transactions: page === 0 || !page ? [] : state.transactions,
  })),
  on(loadTransactionsSuccess, (state, { transactions, page }) => ({
    ...state,
    transactions: page === 0 || !page ? transactions : [...state.transactions, ...transactions],
    loadingDetails: false,
    errorDetails: null,
  })),
  on(loadTransactionsFailure, (state, { error }) => ({
    ...state,
    loadingDetails: false,
    errorDetails: error,
    transactions: [],
  }))
);
