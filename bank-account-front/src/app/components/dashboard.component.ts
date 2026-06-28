import { Component, inject, computed, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { AccountService } from '../services/account.service';
import { loadAccounts, loadAccountsSuccess, loadAccountsFailure, setOwnerName } from '../state/account.actions';
import { selectAccounts, selectOwnerName, selectLoading, selectError } from '../state/account.selectors';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [FormsModule, DecimalPipe, RouterLink],
  template: `
    <div class="app-container">
      <!-- Header -->
      <header class="app-header">
        <div class="title-section">
          <h1>Bank Accounts Portal</h1>
          <p>Manage and monitor bank accounts in real-time</p>
        </div>

        <!-- Search/Query Bar -->
        <form (ngSubmit)="fetchAccounts(searchOwnerName)" class="search-card">
          <div class="input-group">
            <label for="ownerNameInput" class="input-label">Account Owner Name</label>
            <input 
              id="ownerNameInput"
              type="text" 
              [(ngModel)]="searchOwnerName" 
              name="searchOwnerName" 
              placeholder="Enter owner name (e.g. Kati Karu)" 
              class="search-input"
              required
            />
          </div>
          <button type="submit" class="btn-primary" [disabled]="loading()">
            @if (loading()) {
              Searching...
            } @else {
              Fetch Accounts
            }
          </button>
        </form>
      </header>

      <!-- Error Banner -->
      @if (error()) {
        <div class="error-banner">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <span><strong>Error:</strong> {{ error() }}. Please make sure the REST API at http://localhost:8080/api/accounts is running and CORS is enabled.</span>
        </div>
      }

      <!-- Main Content Area -->
      @if (loading()) {
        <div class="loading-container">
          <div class="spinner"></div>
          <p class="loading-text">Retrieving accounts for {{ ownerNameState() }}...</p>
        </div>
      } @else {
        <!-- Stats Summary -->
        @if (accounts().length > 0) {
          <section class="stats-container">
            <div class="stat-card eur">
              <span class="stat-label">Total EUR Balance</span>
              <span class="stat-value">{{ eurTotal() | number:'1.2-2' }} €</span>
            </div>
            <div class="stat-card usd">
              <span class="stat-label">Total USD Balance</span>
              <span class="stat-value">$ {{ usdTotal() | number:'1.2-2' }}</span>
            </div>
            @for (item of otherCurrencies(); track item.currency) {
              <div class="stat-card">
                <span class="stat-label">Total {{ item.currency }} Balance</span>
                <span class="stat-value">{{ item.total | number:'1.2-2' }} {{ item.currency }}</span>
              </div>
            }
          </section>
        }

        <!-- Accounts Grid -->
        <section>
          <h2 class="section-title">
            <span>Accounts List</span>
            <span class="badge">{{ accounts().length }}</span>
          </h2>

          <div class="accounts-grid">
            @for (account of accounts(); track account.id) {
              <div 
                class="account-card clickable" 
                [class.eur-card]="account.currency === 'EUR'" 
                [class.usd-card]="account.currency === 'USD'" 
                [class.other-card]="account.currency !== 'EUR' && account.currency !== 'USD'"
                [routerLink]="['/account', account.accountNumber]"
              >
                <!-- Card Header: Bank Branding & Contactless Icon -->
                <div class="card-brand-header">
                  <span class="card-tier-label">
                    @if (account.currency === 'EUR') { PLATINUM CARD }
                    @else if (account.currency === 'USD') { GOLD CARD }
                    @else { STANDARD CARD }
                  </span>
                  
                  <svg class="contactless-svg" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 17a10 10 0 0 1 0-10"></path>
                    <path d="M9 19a14 14 0 0 1 0-14"></path>
                    <path d="M13 21a18 18 0 0 1 0-18"></path>
                  </svg>
                </div>

                <!-- Card Chip -->
                <div class="card-chip-area">
                  <div class="card-chip"></div>
                </div>

                <!-- Card Balance -->
                <div class="card-balance-display">
                  <span class="card-balance-lbl">Available Balance</span>
                  <div class="card-balance-val">
                    @if (account.currency === 'EUR') { € }
                    @else if (account.currency === 'USD') { $ }
                    {{ account.balance | number:'1.2-2' }}
                    @if (account.currency !== 'EUR' && account.currency !== 'USD') { {{ account.currency }} }
                  </div>
                </div>

                <!-- Card Footer: Card Number & Cardholder Name -->
                <div class="card-details-footer">
                  <div class="card-owner-section">
                    <span class="card-detail-lbl">Cardholder</span>
                    <span class="card-owner-val">{{ account.ownerName.toUpperCase() }}</span>
                  </div>
                  
                  <div class="card-number-section">
                    <span class="card-detail-lbl">Account Number</span>
                    <span class="card-num-val">{{ account.accountNumber }}</span>
                  </div>
                </div>

                <!-- Interactive overlay indicator -->
                <div class="card-hover-overlay">
                  <span>Manage Account &rarr;</span>
                </div>
              </div>
            } @empty {
              <div class="empty-state">
                <div class="empty-title">No Accounts Found</div>
                <p class="empty-description">
                  We couldn't find any accounts matching the owner "<strong>{{ ownerNameState() }}</strong>". 
                  Double check the name or try fetching again.
                </p>
              </div>
            }
          </div>
        </section>
      }
    </div>
  `
})
export class DashboardComponent implements OnInit {
  private readonly store = inject(Store);
  private readonly accountService = inject(AccountService);

  // NgRx selectors mapped to Angular signals
  protected readonly accounts = this.store.selectSignal(selectAccounts);
  protected readonly ownerNameState = this.store.selectSignal(selectOwnerName);
  protected readonly loading = this.store.selectSignal(selectLoading);
  protected readonly error = this.store.selectSignal(selectError);

  // Local model for search input
  protected searchOwnerName = 'Kati Karu';

  // Computed totals
  protected readonly eurTotal = computed(() => {
    return this.accounts()
      .filter(a => a.currency.toUpperCase() === 'EUR')
      .reduce((sum, a) => sum + a.balance, 0);
  });

  protected readonly usdTotal = computed(() => {
    return this.accounts()
      .filter(a => a.currency.toUpperCase() === 'USD')
      .reduce((sum, a) => sum + a.balance, 0);
  });

  protected readonly otherCurrencies = computed(() => {
    const map = new Map<string, number>();
    this.accounts()
      .filter(a => {
        const cur = a.currency.toUpperCase();
        return cur !== 'EUR' && cur !== 'USD';
      })
      .forEach(a => {
        const cur = a.currency.toUpperCase();
        map.set(cur, (map.get(cur) || 0) + a.balance);
      });
    return Array.from(map.entries()).map(([currency, total]) => ({ currency, total }));
  });

  ngOnInit() {
    // Retain whatever query was in the store
    this.searchOwnerName = this.ownerNameState();
    
    // Load initial accounts if not already loaded or reload
    if (this.accounts().length === 0) {
      this.fetchAccounts(this.searchOwnerName);
    }
  }

  /**
   * Fetches bank accounts for the given owner and dispatches state updates to the NgRx store.
   * @param ownerName The name to search.
   */
  fetchAccounts(ownerName: string) {
    if (!ownerName.trim()) return;

    this.store.dispatch(setOwnerName({ ownerName }));
    this.store.dispatch(loadAccounts({ ownerName }));

    this.accountService.getAccounts(ownerName).subscribe({
      next: (accounts) => {
        this.store.dispatch(loadAccountsSuccess({ accounts }));
      },
      error: (err) => {
        const msg = err.statusText || err.message || 'An error occurred';
        this.store.dispatch(loadAccountsFailure({ error: msg }));
      }
    });
  }
}
