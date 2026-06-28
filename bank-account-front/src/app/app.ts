import { Component } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <header class="navbar-bank">
      <div class="navbar-container">
        <a routerLink="/" class="navbar-brand">
          <div class="logo-shield">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
          </div>
          <span>Bank</span>
        </a>
        <div class="navbar-actions">
          <div class="user-badge">
            <span class="user-name">Kati Karu</span>
            <div class="user-avatar">KK</div>
          </div>
        </div>
      </div>
    </header>

    <main class="main-content">
      <router-outlet></router-outlet>
    </main>

    <footer class="footer-bank">
      <div class="footer-container">
        <p>© 2026 Bank. Secured with 256-bit SSL Encryption. For educational purposes.</p>
      </div>
    </footer>
  `,
  styles: [],
})
export class App {}
