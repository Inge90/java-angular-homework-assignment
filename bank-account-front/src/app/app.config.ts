import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Routes } from '@angular/router';
import { provideStore } from '@ngrx/store';
import { accountReducer } from './state/account.reducer';
import { DashboardComponent } from './components/dashboard.component';
import { AccountOverviewComponent } from './components/account-overview.component';
import { TransactionOverviewComponent } from './components/transaction-overview.component';

const routes: Routes = [
  { path: '', component: DashboardComponent },
  { path: 'account/:accountNumber', component: AccountOverviewComponent },
  { path: 'account/:accountNumber/transaction/:transactionId', component: TransactionOverviewComponent },
  { path: '**', redirectTo: '' }
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes),
    provideStore({ accounts: accountReducer }),
  ],
};
