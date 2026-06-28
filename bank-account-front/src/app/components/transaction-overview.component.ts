import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Store } from '@ngrx/store';
import { jsPDF } from 'jspdf';
import { AccountService } from '../services/account.service';
import { 
  loadAccountDetails, 
  loadAccountDetailsSuccess, 
  loadAccountDetailsFailure,
  loadTransactions,
  loadTransactionsSuccess,
  loadTransactionsFailure
} from '../state/account.actions';
import { selectTransactionById, selectLoadingDetails, selectErrorDetails, selectSelectedAccount, selectTransactions } from '../state/account.selectors';

@Component({
  selector: 'app-transaction-overview',
  standalone: true,
  imports: [RouterLink, DecimalPipe, DatePipe],
  template: `
    <div class="app-container">
      <!-- Back navigation -->
      <div class="nav-back">
        <a [routerLink]="['/account', accountNumber]" class="btn-back">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          Back to Account Overview
        </a>
      </div>

      <!-- Loading State -->
      @if (loading() && !transaction()) {
        <div class="loading-container">
          <div class="spinner"></div>
          <p class="loading-text">Retrieving transaction details...</p>
        </div>
      } @else if (transaction(); as tx) {
        <!-- Receipt Design Layout -->
        <div class="receipt-card">
          <!-- Top Decorative Bar -->
          <div class="receipt-accent" [class.deposit]="tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT'" [class.withdrawal]="tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'EXCHANGE_DEBIT'"></div>
          
          <!-- Icon Indicator -->
          <div class="receipt-icon-wrapper" [class.deposit]="tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT'" [class.withdrawal]="tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'EXCHANGE_DEBIT'">
            @if (tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT') {
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="12" y1="19" x2="12" y2="5"></line>
                <polyline points="5 12 12 5 19 12"></polyline>
              </svg>
            } @else {
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <polyline points="19 12 12 19 5 12"></polyline>
              </svg>
            }
          </div>

          <!-- Transaction Headline -->
          <div class="receipt-headline">
            <h3>Transaction Overview</h3>
            <p>
              @if (tx.transactionType === 'EXCHANGE_DEBIT') {
                Currency Exchange (DEBIT)
              } @else if (tx.transactionType === 'EXCHANGE_CREDIT') {
                Currency Exchange (CREDIT)
              } @else if (tx.transactionType === 'DEPOSIT') {
                Deposit Received
              } @else {
                Funds Withdrawn
              }
            </p>
          </div>

          <!-- Prominent Amount Display -->
          <div class="receipt-amount-display" [class.positive]="tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT'" [class.negative]="tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'EXCHANGE_DEBIT'">
            <span class="sign">{{ (tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT') ? '+' : '-' }}</span>
            <span class="value">{{ tx.amount | number:'1.2-2' }}</span>
            <span class="currency">{{ tx.currency }}</span>
          </div>

          <!-- Detailed Receipt Info Grid -->
          <div class="receipt-details">
            <div class="receipt-row">
              <span class="row-label">Transaction ID</span>
              <span class="row-value font-mono">#{{ tx.id }}</span>
            </div>
            
            <div class="receipt-row">
              <span class="row-label">Type</span>
              <span class="row-value">
                <span class="tx-type-badge" [class.deposit]="tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT'" [class.withdrawal]="tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'EXCHANGE_DEBIT'">
                  {{ tx.transactionType === 'EXCHANGE_DEBIT' ? 'EXCHANGE (DEBIT)' : tx.transactionType === 'EXCHANGE_CREDIT' ? 'EXCHANGE (CREDIT)' : tx.transactionType }}
                </span>
              </span>
            </div>
            
            <div class="receipt-row">
              <span class="row-label">Status</span>
              <span class="row-value">
                <span class="status-badge-success">Completed</span>
              </span>
            </div>

            <div class="receipt-row">
              <span class="row-label">Execution Date</span>
              <span class="row-value">{{ tx.createdAt | date:'medium' }}</span>
            </div>

            <div class="receipt-row">
              <span class="row-label">Account Owner</span>
              <span class="row-value">{{ tx.account.ownerName }}</span>
            </div>

            <div class="receipt-row">
              <span class="row-label">Account Number</span>
              <span class="row-value font-mono">{{ tx.account.accountNumber }}</span>
            </div>
          </div>

          <!-- Receipt Action Button -->
          <div class="receipt-actions">
            <button (click)="exportAsPDF(tx)" class="btn-export">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              Download PDF Receipt
            </button>
          </div>

          <!-- Receipt Footer Decorative Jagged Cut -->
          <div class="receipt-footer-cut"></div>
        </div>
      } @else {
        <div class="empty-state">
          <div class="empty-title">Transaction Not Found</div>
          <p class="empty-description">
            We couldn't retrieve transaction details. Please check the ID or return to the overview page.
          </p>
        </div>
      }
    </div>
  `
})
export class TransactionOverviewComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(Store);
  private readonly accountService = inject(AccountService);

  protected readonly loading = this.store.selectSignal(selectLoadingDetails);
  protected readonly error = this.store.selectSignal(selectErrorDetails);
  
  private transactionId = signal<number | null>(null);
  
  // Select account and raw transactions from store
  private readonly account = this.store.selectSignal(selectSelectedAccount);
  private readonly rawTransaction = computed(() => {
    const id = this.transactionId();
    if (id === null) return null;
    return this.store.selectSignal(selectTransactionById(id))();
  });

  // Direct representation of the transaction, no DFS required
  protected readonly transaction = computed(() => {
    return this.rawTransaction();
  });

  protected accountNumber: string = '';

  ngOnInit() {
    this.accountNumber = this.route.snapshot.paramMap.get('accountNumber') || '';
    const transactionIdStr = this.route.snapshot.paramMap.get('transactionId') || '';
    const transactionId = parseInt(transactionIdStr, 10);

    if (isNaN(transactionId)) return;

    this.transactionId.set(transactionId);

    // Fallback: If not in state (e.g. manual page refresh), load details
    if (!this.transaction()) {
      this.fetchData(this.accountNumber);
    }
  }

  /**
   * Triggers background fetch of account details and transaction history.
   * @param accountNumber The account identifier.
   */
  private fetchData(accountNumber: string) {
    this.store.dispatch(loadAccountDetails({ accountNumber }));
    this.accountService.getAccountDetails(accountNumber).subscribe({
      next: (account) => this.store.dispatch(loadAccountDetailsSuccess({ account })),
      error: (err) => this.store.dispatch(loadAccountDetailsFailure({ error: err.message }))
    });

    this.store.dispatch(loadTransactions({ accountNumber, page: 0 }));
    this.accountService.getTransactions(accountNumber, 0, 100).subscribe({
      next: (res) => this.store.dispatch(loadTransactionsSuccess({ transactions: res.content, page: 0 })),
      error: (err) => this.store.dispatch(loadTransactionsFailure({ error: err.message }))
    });
  }

  /**
   * Generates and downloads a clean, print-ready PDF receipt slip.
   * @param tx Resolved transaction entity.
   */
  exportAsPDF(tx: any) {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a5'
    });

    const primaryColor = '#4f46e5';
    const darkColor = '#0f172a';
    const lightColor = '#64748b';
    const accentColor = tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT' ? '#10b981' : '#ef4444';
    
    // Receipt outer background fill
    doc.setFillColor(244, 247, 250);
    doc.rect(0, 0, 148, 210, 'F');
    
    // Outer shadow box
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(10, 10, 128, 190, 4, 4, 'F');

    // Accent line at the top
    const r = tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT' ? 16 : 239;
    const g = tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT' ? 185 : 68;
    const b = tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT' ? 129 : 68;
    doc.setFillColor(r, g, b);
    doc.rect(10, 10, 128, 3, 'F');

    // Title / Header
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(darkColor);
    doc.text('Bank Accounts Portal', 74, 26, { align: 'center' });
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(lightColor);
    doc.text('Official Transaction Receipt', 74, 32, { align: 'center' });

    // Divider
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.5);
    doc.line(20, 39, 128, 39);

    // Headline
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(darkColor);
    const headline = tx.transactionType === 'EXCHANGE_DEBIT' 
      ? 'Currency Exchange (DEBIT)' 
      : tx.transactionType === 'EXCHANGE_CREDIT'
      ? 'Currency Exchange (CREDIT)'
      : tx.transactionType === 'DEPOSIT' ? 'Deposit Received' : 'Funds Withdrawn';
    doc.text(headline, 74, 49, { align: 'center' });

    // Prominent Amount
    doc.setFontSize(22);
    doc.setTextColor(accentColor);
    const sign = tx.transactionType === 'DEPOSIT' || tx.transactionType === 'EXCHANGE_CREDIT' ? '+' : '-';
    const amountStr = `${sign}${tx.amount.toFixed(2)} ${tx.currency}`;
    doc.text(amountStr, 74, 62, { align: 'center' });

    // Divider
    doc.line(20, 72, 128, 72);

    // Detail Fields
    doc.setFontSize(9);
    let y = 84;
    const addRow = (label: string, value: string, isMono = false) => {
      doc.setFont('Helvetica', 'bold');
      doc.setTextColor(lightColor);
      doc.text(label, 20, y);
      
      doc.setFont(isMono ? 'Courier' : 'Helvetica', isMono ? 'bold' : 'normal');
      doc.setTextColor(darkColor);
      doc.text(value, 128, y, { align: 'right' });
      y += 11;
    };

    addRow('Transaction ID', `#${tx.id}`, true);
    addRow('Type', tx.transactionType === 'EXCHANGE_DEBIT' ? 'EXCHANGE (DEBIT)' : tx.transactionType === 'EXCHANGE_CREDIT' ? 'EXCHANGE (CREDIT)' : tx.transactionType);
    addRow('Status', 'Completed');
    
    const dateFormatted = new Date(tx.createdAt).toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
    addRow('Execution Date', dateFormatted);
    addRow('Account Owner', tx.account.ownerName);
    addRow('Account Number', tx.account.accountNumber, true);

    // Divider
    doc.setLineDashPattern([2, 2], 0);
    doc.line(20, 162, 128, 162);
    doc.setLineDashPattern([], 0);

    // Footer Info
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(lightColor);
    doc.text('This is a secure system-generated receipt.', 74, 175, { align: 'center' });
    doc.text(`Generated on ${new Date().toLocaleString()}`, 74, 180, { align: 'center' });

    // Save PDF
    doc.save(`transaction-receipt-${tx.id}.pdf`);
  }
}
