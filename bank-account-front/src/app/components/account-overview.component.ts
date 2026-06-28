import { Component, inject, OnInit, signal, computed, ViewChild, ElementRef, OnDestroy, effect } from '@angular/core';
import { DecimalPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Chart, registerables } from 'chart.js';
import { AccountService } from '../services/account.service';
import { 
  loadAccountDetails, 
  loadAccountDetailsSuccess, 
  loadAccountDetailsFailure,
  loadTransactions,
  loadTransactionsSuccess,
  loadTransactionsFailure,
  loadAccountsSuccess
} from '../state/account.actions';
import { 
  selectSelectedAccount, 
  selectTransactions, 
  selectLoadingDetails, 
  selectErrorDetails,
  selectAccounts
} from '../state/account.selectors';

// Register Chart.js elements
Chart.register(...registerables);

@Component({
  selector: 'app-account-overview',
  standalone: true,
  imports: [RouterLink, DecimalPipe, DatePipe, FormsModule],
  template: `
    <div class="app-container">
      <!-- Back navigation -->
      <div class="nav-back">
        <a routerLink="/" class="btn-back">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          Back to Dashboard
        </a>
      </div>

      <!-- Error Banner -->
      @if (error()) {
        <div class="error-banner">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <span><strong>Error:</strong> {{ error() }}. Could not load account information.</span>
        </div>
      }

      <!-- Loading State -->
      @if (loading() && !account()) {
        <div class="loading-container">
          <div class="spinner"></div>
          <p class="loading-text">Loading account overview...</p>
        </div>
      } @else if (account()) {
        <!-- Account Information Header -->
        <header class="account-detail-header">
          <div class="acc-info">
            <span class="detail-label">Account Owner</span>
            <h2>{{ account()?.ownerName }}</h2>
            <div class="acc-num-badge">
              <span>Account No: <strong>{{ account()?.accountNumber }}</strong></span>
            </div>
          </div>
          
          <div class="acc-balance-card">
            <span class="detail-label">Current Balance</span>
            <div class="balance-display">
              <span class="balance-amount">{{ account()?.balance | number:'1.2-2' }}</span>
              <span class="balance-currency">
                @if (account()?.currency === 'EUR') { € }
                @else if (account()?.currency === 'USD') { $ }
                @else { {{ account()?.currency }} }
              </span>
            </div>
          </div>
        </header>

        <!-- Quick Actions Panel -->
        <section class="quick-actions-section">
          <div class="tabs-header">
            <button class="tab-btn" [class.active]="activeTab() === 'deposit'" (click)="activeTab.set('deposit'); resetMessages()">Deposit</button>
            <button class="tab-btn" [class.active]="activeTab() === 'withdraw'" (click)="activeTab.set('withdraw'); resetMessages()">Withdraw</button>
            <button class="tab-btn" [class.active]="activeTab() === 'exchange'" (click)="activeTab.set('exchange'); resetMessages()">Currency Exchange</button>
          </div>

          <!-- Notification Banners -->
          @if (actionSuccess()) {
            <div class="form-success-banner">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              <span>{{ actionSuccess() }}</span>
            </div>
          }
          @if (actionError()) {
            <div class="form-error-banner">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <span>{{ actionError() }}</span>
            </div>
          }

          <!-- Deposit Form -->
          @if (activeTab() === 'deposit') {
            <form (ngSubmit)="onDeposit()" class="action-form">
              <div class="form-grid">
                <div class="input-group">
                  <label for="depositAmount" class="input-label">Deposit Amount ({{ account()?.currency }})</label>
                  <input 
                    id="depositAmount"
                    type="number" 
                    [(ngModel)]="depositAmount" 
                    name="depositAmount" 
                    placeholder="Enter amount (e.g. 500.00)" 
                    class="search-input"
                    min="0.01"
                    step="0.01"
                    required
                    [disabled]="actionLoading()"
                  />
                </div>
                <button type="submit" class="btn-primary" [disabled]="actionLoading() || !depositAmount || depositAmount <= 0">
                  {{ actionLoading() ? 'Depositing...' : 'Deposit Funds' }}
                </button>
              </div>
            </form>
          }

          <!-- Withdraw Form -->
          @if (activeTab() === 'withdraw') {
            <form (ngSubmit)="onWithdraw()" class="action-form">
              <div class="form-grid">
                <div class="input-group">
                  <label for="withdrawAmount" class="input-label">Withdrawal Amount ({{ account()?.currency }})</label>
                  <input 
                    id="withdrawAmount"
                    type="number" 
                    [(ngModel)]="withdrawAmount" 
                    name="withdrawAmount" 
                    placeholder="Enter amount (e.g. 150.00)" 
                    class="search-input"
                    min="0.01"
                    step="0.01"
                    required
                    [disabled]="actionLoading()"
                  />
                </div>
                <button type="submit" class="btn-primary" [disabled]="actionLoading() || !withdrawAmount || withdrawAmount <= 0">
                  {{ actionLoading() ? 'Withdrawing...' : 'Debit Account' }}
                </button>
              </div>
            </form>
          }

          <!-- Currency Exchange Form -->
          @if (activeTab() === 'exchange') {
            <form (ngSubmit)="onExchange()" class="action-form">
              <div class="form-grid">
                <div class="input-group">
                  <label for="targetAccountSelect" class="input-label">Transfer To (Target Account)</label>
                  <select 
                    id="targetAccountSelect"
                    [(ngModel)]="exchangeTargetNumber" 
                    name="exchangeTargetNumber" 
                    class="form-select"
                    required
                    [disabled]="actionLoading()"
                  >
                    <option value="" disabled selected>Select destination account</option>
                    @for (acc of otherAccounts(); track acc.id) {
                      <option [value]="acc.accountNumber">
                        {{ acc.ownerName }} - {{ acc.accountNumber }} ({{ acc.currency }}) - Bal: {{ acc.balance | number:'1.2-2' }}
                      </option>
                    }
                  </select>
                </div>
                <div class="input-group">
                  <label for="exchangeAmount" class="input-label">Send Amount ({{ account()?.currency }})</label>
                  <input 
                    id="exchangeAmount"
                    type="number" 
                    [(ngModel)]="exchangeAmount" 
                    name="exchangeAmount" 
                    placeholder="Enter amount to convert" 
                    class="search-input"
                    min="0.01"
                    step="0.01"
                    required
                    [disabled]="actionLoading()"
                  />
                </div>
                <button type="submit" class="btn-primary" [disabled]="actionLoading() || !exchangeAmount || exchangeAmount <= 0 || !exchangeTargetNumber">
                  {{ actionLoading() ? 'Converting...' : 'Exchange Currency' }}
                </button>
              </div>
              @if (exchangeAmount && exchangeTargetNumber) {
                <div class="form-info-msg">
                  * Live simulation of exchange using fixed rate relative to destination account currency.
                </div>
              }
            </form>
          }
        </section>

        <!-- Balance Trend Chart Section -->
        @if (chartData().length > 1) {
          <section class="chart-section">
            <h3 class="section-title">Balance Trend</h3>
            <div class="chart-card">
              <div class="chart-container">
                <canvas #balanceChart></canvas>
              </div>
            </div>
          </section>
        }

        <!-- Transactions Section -->
        <section class="transactions-section">
          <h3 class="section-title">
            <span>Transaction History</span>
            <span class="badge">{{ transactions().length }}</span>
          </h3>
          
          <div class="table-responsive">
            <table class="transaction-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Type</th>
                  <th>Date & Time</th>
                  <th class="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                @for (tx of transactions(); track tx.id) {
                  <tr [routerLink]="['/account', account()?.accountNumber, 'transaction', tx.id]" class="clickable-row">
                    <td class="tx-id">#{{ tx.id }}</td>
                    <td>
                      <span class="tx-type-badge" [class.deposit]="tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT'" [class.withdrawal]="tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'EXCHANGE_DEBIT'">
                        {{ tx.transactionType === 'EXCHANGE_DEBIT' ? 'EXCHANGE (DEBIT)' : tx.transactionType === 'EXCHANGE_CREDIT' ? 'EXCHANGE (CREDIT)' : tx.transactionType }}
                      </span>
                    </td>
                    <td class="tx-date">{{ tx.createdAt | date:'medium' }}</td>
                    <td class="tx-amount text-right" [class.positive]="tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT'" [class.negative]="tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'EXCHANGE_DEBIT'">
                      {{ (tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT') ? '+' : '-' }}{{ tx.amount | number:'1.2-2' }} {{ tx.currency }}
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="4" class="table-empty">
                      No transactions recorded for this account.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Scroll Sentinel for Infinite Scrolling -->
          @if (hasMoreTransactions()) {
            <div #scrollSentinel class="scroll-sentinel">
              <div class="mini-spinner"></div>
              <span>Loading more transactions...</span>
            </div>
          }
        </section>
      }
    </div>
  `
})
export class AccountOverviewComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(Store);
  private readonly accountService = inject(AccountService);

  // NgRx selectors mapped to Angular signals
  protected readonly account = this.store.selectSignal(selectSelectedAccount);
  protected readonly transactions = this.store.selectSignal(selectTransactions);
  protected readonly loading = this.store.selectSignal(selectLoadingDetails);
  protected readonly error = this.store.selectSignal(selectErrorDetails);

  // Pagination State
  private readonly currentPage = signal(0);
  protected readonly isLastPage = signal(false);
  protected readonly loadingMore = signal(false);
  private readonly pageSize = 10;

  protected readonly hasMoreTransactions = computed(() => {
    return !this.isLastPage();
  });

  // Selector for all accounts (so we can choose destination for exchange)
  private readonly allAccounts = this.store.selectSignal(selectAccounts);
  protected readonly otherAccounts = computed(() => {
    const curAcc = this.account();
    if (!curAcc) return [];
    return this.allAccounts().filter(a => a.accountNumber !== curAcc.accountNumber);
  });

  // Form Binding Signals / Properties
  protected readonly activeTab = signal<'deposit' | 'withdraw' | 'exchange'>('deposit');
  protected depositAmount: number | null = null;
  protected withdrawAmount: number | null = null;
  protected exchangeAmount: number | null = null;
  protected exchangeTargetNumber: string = '';

  // Feedback State
  protected readonly actionSuccess = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly actionLoading = signal<boolean>(false);

  // 2. Compute historical balance timeline for chart rendering
  protected readonly chartData = computed(() => {
    const txs = this.transactions();
    const acc = this.account();
    if (!acc || txs.length === 0) return [];
    
    // Sort transactions by date descending (newest to oldest)
    const sorted = [...txs].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const history: { date: Date; balance: number }[] = [];
    
    let currentBal = acc.balance;
    history.push({ date: new Date(), balance: currentBal });
    
    for (const tx of sorted) {
      if (tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT') {
        currentBal -= tx.amount;
      } else {
        currentBal += tx.amount;
      }
      history.push({ date: new Date(tx.createdAt), balance: currentBal });
    }
    
    // Base point before oldest tx
    if (sorted.length > 0) {
      const oldestTxTime = new Date(sorted[sorted.length - 1].createdAt).getTime();
      history.push({ date: new Date(oldestTxTime - 60000), balance: 0 });
    }
    
    // Sort ascending for chronological representation on the X-axis
    return history.sort((a, b) => a.date.getTime() - b.date.getTime());
  });

  // Chart variables
  private chartCanvas: ElementRef<HTMLCanvasElement> | null = null;
  private chart: Chart | null = null;

  @ViewChild('balanceChart') set balanceChart(content: ElementRef<HTMLCanvasElement>) {
    if (content) {
      this.chartCanvas = content;
      this.initChart();
    } else {
      this.chartCanvas = null;
      if (this.chart) {
        this.chart.destroy();
        this.chart = null;
      }
    }
  }

  // Infinite scroll Sentinel Observer
  private observer: IntersectionObserver | null = null;
  private sentinelEl: ElementRef<HTMLDivElement> | null = null;

  @ViewChild('scrollSentinel') set scrollSentinel(content: ElementRef<HTMLDivElement>) {
    if (content) {
      this.sentinelEl = content;
      this.initIntersectionObserver();
    } else {
      this.sentinelEl = null;
      if (this.observer) {
        this.observer.disconnect();
      }
    }
  }

  constructor() {
    // Reactive updater for Chart instances
    effect(() => {
      const data = this.chartData();
      const canvas = this.chartCanvas;
      if (data.length > 0 && canvas) {
        setTimeout(() => this.initChart(), 0);
      }
    });
  }

  ngOnInit() {
    const accountNumber = this.route.snapshot.paramMap.get('accountNumber');
    if (accountNumber) {
      this.fetchAccountOverview(accountNumber);
    }
  }

  ngOnDestroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    if (this.chart) {
      this.chart.destroy();
    }
  }

  private initChart() {
    if (!this.chartCanvas) return;
    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    if (this.chart) {
      this.chart.destroy();
    }

    const data = this.chartData();
    const labels = data.map(d => {
      return d.date.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + 
             d.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    });
    const balances = data.map(d => d.balance);
    const currencySymbol = this.account()?.currency === 'EUR' ? '€' : this.account()?.currency === 'USD' ? '$' : this.account()?.currency;

    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Balance',
          data: balances,
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79, 70, 229, 0.04)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          pointRadius: 4,
          pointBackgroundColor: '#4f46e5',
          pointHoverRadius: 6,
          pointBorderWidth: 1.5,
          pointBorderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a',
            titleFont: { family: 'Outfit', size: 12, weight: 'bold' },
            bodyFont: { family: 'Outfit', size: 12 },
            padding: 10,
            cornerRadius: 6,
            callbacks: {
              label: (context) => {
                const val = context.parsed.y;
                const formattedVal = val !== null && val !== undefined ? val.toFixed(2) : '0.00';
                return ` Balance: ${formattedVal} ${currencySymbol}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              font: { family: 'Outfit', size: 10 },
              color: '#64748b',
              maxRotation: 15,
              autoSkip: true,
              maxTicksLimit: 6
            }
          },
          y: {
            grid: { color: '#f1f5f9' },
            ticks: {
              font: { family: 'Outfit', size: 10 },
              color: '#64748b',
              callback: (value) => `${value} ${currencySymbol}`
            }
          }
        }
      }
    });
  }

  private initIntersectionObserver() {
    if (this.observer) {
      this.observer.disconnect();
    }

    this.observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (entry.isIntersecting && this.hasMoreTransactions() && !this.loadingMore()) {
        const accountNumber = this.route.snapshot.paramMap.get('accountNumber');
        if (accountNumber) {
          this.loadNextPage(accountNumber);
        }
      }
    }, {
      root: null,
      rootMargin: '80px',
      threshold: 0.1
    });

    if (this.sentinelEl) {
      this.observer.observe(this.sentinelEl.nativeElement);
    }
  }

  /**
   * Fetches account details and first page of transactions.
   * @param accountNumber The account identifier.
   */
  fetchAccountOverview(accountNumber: string) {
    this.store.dispatch(loadAccountDetails({ accountNumber }));
    this.accountService.getAccountDetails(accountNumber).subscribe({
      next: (account) => {
        this.store.dispatch(loadAccountDetailsSuccess({ account }));
        // Proactively fetch other accounts for the same owner to populate the exchange dropdown
        this.accountService.getAccounts(account.ownerName).subscribe({
          next: (accounts) => this.store.dispatch(loadAccountsSuccess({ accounts }))
        });
      },
      error: (err) => {
        const msg = err.statusText || err.message || 'Failed to fetch details';
        this.store.dispatch(loadAccountDetailsFailure({ error: msg }));
      }
    });

    // Reset pagination state
    this.currentPage.set(0);
    this.isLastPage.set(false);
    this.loadingMore.set(false);

    this.store.dispatch(loadTransactions({ accountNumber, page: 0 }));
    this.accountService.getTransactions(accountNumber, 0, this.pageSize).subscribe({
      next: (res) => {
        this.store.dispatch(loadTransactionsSuccess({ transactions: res.content, page: 0 }));
        this.isLastPage.set(res.last);
      },
      error: (err) => {
        const msg = err.statusText || err.message || 'Failed to fetch transactions';
        this.store.dispatch(loadTransactionsFailure({ error: msg }));
      }
    });
  }

  resetMessages() {
    this.actionSuccess.set(null);
    this.actionError.set(null);
  }

  onDeposit() {
    const amount = this.depositAmount;
    const acc = this.account();
    if (!amount || amount <= 0 || !acc) return;

    this.resetMessages();
    this.actionLoading.set(true);

    this.accountService.deposit(acc.accountNumber, amount, acc.currency).subscribe({
      next: (updatedAccount) => {
        // 1. Update account details in store (updates UI balance)
        this.store.dispatch(loadAccountDetailsSuccess({ account: updatedAccount }));
        // 2. Reload page 0 of transactions
        this.reloadTransactions(acc.accountNumber);
        // 3. Clear form and show success
        this.depositAmount = null;
        this.actionSuccess.set(`Successfully deposited ${amount.toFixed(2)} ${acc.currency}!`);
        this.actionLoading.set(false);
      },
      error: (err) => {
        const msg = err.error?.message || err.statusText || err.message || 'Deposit failed';
        this.actionError.set(msg);
        this.actionLoading.set(false);
      }
    });
  }

  onWithdraw() {
    const amount = this.withdrawAmount;
    const acc = this.account();
    if (!amount || amount <= 0 || !acc) return;

    this.resetMessages();
    this.actionLoading.set(true);

    this.accountService.withdraw(acc.accountNumber, amount, acc.currency).subscribe({
      next: (updatedAccount) => {
        this.store.dispatch(loadAccountDetailsSuccess({ account: updatedAccount }));
        this.reloadTransactions(acc.accountNumber);
        this.withdrawAmount = null;
        this.actionSuccess.set(`Successfully withdrew ${amount.toFixed(2)} ${acc.currency}!`);
        this.actionLoading.set(false);
      },
      error: (err) => {
        const msg = err.error?.message || err.statusText || err.message || 'Withdrawal failed';
        this.actionError.set(msg);
        this.actionLoading.set(false);
      }
    });
  }

  onExchange() {
    const amount = this.exchangeAmount;
    const targetAccNumber = this.exchangeTargetNumber;
    const acc = this.account();
    if (!amount || amount <= 0 || !targetAccNumber || !acc) return;

    this.resetMessages();
    this.actionLoading.set(true);

    this.accountService.exchangeCurrency(acc.accountNumber, targetAccNumber, amount).subscribe({
      next: () => {
        // Re-fetch details of both source account to get updated balance
        this.accountService.getAccountDetails(acc.accountNumber).subscribe({
          next: (updatedAccount) => {
            this.store.dispatch(loadAccountDetailsSuccess({ account: updatedAccount }));
            this.reloadTransactions(acc.accountNumber);
            
            // Also refresh the accounts list in background to update balances in the dropdown
            this.accountService.getAccounts(acc.ownerName).subscribe({
              next: (accounts) => this.store.dispatch(loadAccountsSuccess({ accounts }))
            });
            
            this.exchangeAmount = null;
            this.exchangeTargetNumber = '';
            this.actionSuccess.set(`Successfully exchanged ${amount.toFixed(2)} ${acc.currency} to target account!`);
            this.actionLoading.set(false);
          },
          error: (err) => {
            this.actionError.set(err.message || 'Failed to refresh account balance after exchange');
            this.actionLoading.set(false);
          }
        });
      },
      error: (err) => {
        const msg = err.error?.message || err.statusText || err.message || 'Currency exchange failed';
        this.actionError.set(msg);
        this.actionLoading.set(false);
      }
    });
  }

  private reloadTransactions(accountNumber: string) {
    this.currentPage.set(0);
    this.isLastPage.set(false);
    this.store.dispatch(loadTransactions({ accountNumber, page: 0 }));
    this.accountService.getTransactions(accountNumber, 0, this.pageSize).subscribe({
      next: (res) => {
        this.store.dispatch(loadTransactionsSuccess({ transactions: res.content, page: 0 }));
        this.isLastPage.set(res.last);
      }
    });
  }

  /**
   * Fetches the next page of transactions and appends it to the store.
   * @param accountNumber The account identifier.
   */
  loadNextPage(accountNumber: string) {
    if (this.isLastPage() || this.loadingMore()) return;
    this.loadingMore.set(true);
    const nextPage = this.currentPage() + 1;

    this.store.dispatch(loadTransactions({ accountNumber, page: nextPage }));
    this.accountService.getTransactions(accountNumber, nextPage, this.pageSize).subscribe({
      next: (res) => {
        this.store.dispatch(loadTransactionsSuccess({ transactions: res.content, page: nextPage }));
        this.currentPage.set(nextPage);
        this.isLastPage.set(res.last);
        this.loadingMore.set(false);
      },
      error: (err) => {
        const msg = err.statusText || err.message || 'Failed to fetch page';
        this.store.dispatch(loadTransactionsFailure({ error: msg }));
        this.loadingMore.set(false);
      }
    });
  }
}
