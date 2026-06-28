import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Account, Transaction, PaginatedTransactions } from '../state/account.actions';

@Injectable({
  providedIn: 'root',
})
export class AccountService {
  private readonly http = inject(HttpClient);
  // Using relative path to run through the Angular proxy
  private readonly apiUrl = '/api/accounts';

  /**
   * Fetches bank accounts for the specified owner.
   * @param ownerName The name of the account owner.
   */
  getAccounts(ownerName: string): Observable<Account[]> {
    const params = new HttpParams().set('ownerName', ownerName);
    return this.http.get<Account[]>(this.apiUrl, { params });
  }

  /**
   * Fetches account general information by account number.
   * @param accountNumber The identifier of the account.
   */
  getAccountDetails(accountNumber: string): Observable<Account> {
    return this.http.get<Account>(`${this.apiUrl}/${accountNumber}`);
  }

  /**
   * Fetches the transaction history for the specified account with pagination.
   * @param accountNumber The identifier of the account.
   * @param page The page number (0-indexed).
   * @param size The size of the page.
   */
  getTransactions(accountNumber: string, page: number = 0, size: number = 10): Observable<PaginatedTransactions> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);
    return this.http.get<PaginatedTransactions>(`${this.apiUrl}/${accountNumber}/transactions`, { params });
  }

  /**
   * Deposits money into the specified account.
   */
  deposit(accountNumber: string, amount: number, currency: string): Observable<Account> {
    return this.http.post<Account>(`${this.apiUrl}/${accountNumber}/deposit`, { amount, currency });
  }

  /**
   * Withdraws money from the specified account.
   */
  withdraw(accountNumber: string, amount: number, currency: string): Observable<Account> {
    return this.http.post<Account>(`${this.apiUrl}/${accountNumber}/withdraw`, { amount, currency });
  }

  /**
   * Performs currency exchange between source and target accounts.
   */
  exchangeCurrency(sourceAccountNumber: string, targetAccountNumber: string, amount: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/exchange`, { sourceAccountNumber, targetAccountNumber, amount });
  }
}
