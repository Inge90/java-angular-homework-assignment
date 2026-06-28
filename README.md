# Bank Account Portal (Java Spring Boot + Angular SPA)

This is a self-contained web portal for managing bank accounts, processing deposits, withdrawals, and currency exchanges, and viewing transaction histories with live balance charts. The project is split into a Java Spring Boot REST API backend and an Angular Single Page Application (SPA) frontend.

---

## Architecture Overview

- **Backend (`bank-account-api`)**:
  - Built with Java 25, Spring Boot 3.5, and Spring Data JPA.
  - Utilizes **SQLite** for lightweight, file-based database storage.
  - Implements REST API endpoints for deposit, withdrawal, currency exchange, and paginated transaction history queries.
  - Performs simulated logging to an external system (via HTTP requests to `https://httpstat.us/`) before processing debit transactions. If the external service is offline or unreachable, the transaction falls back gracefully and proceeds after logging a warning.
- **Frontend (`bank-account-front`)**:
  - Single Page Application (SPA) built with Angular 22 and NgRx (Redux state management).
  - Clean, premium dark/glassmorphic responsive UI layout using custom CSS variables (no TailwindCSS dependencies).
  - Renders dynamic line charts showing balance trends using **Chart.js**.
  - Implements **infinite scrolling / lazy loading** for transaction history utilizing an HTML5 `IntersectionObserver` coupled with server-side pagination.
  - Offers a print-ready **PDF Receipt Generator** utilizing `jspdf` to download transaction slips directly.

---

## User Interface Screenshots

### 1. Main Dashboard (Bank Accounts Portal)
![Main Dashboard](docs/screenshots/dashboard.png)

### 2. Account Overview (Balance Trend & Transaction History)
![Account Details and Trend](docs/screenshots/account_overview.png)

---

## Core Features

1. **Multiple Accounts per Owner**:
   - A user can search or enter their name (e.g. Kati Karu) to retrieve all associated accounts.
   - Each account has exactly one currency (`EUR`, `USD`, `SEK`, `GBP`, `VND`) with isolated balances.
2. **Deposit & Withdraw (Debit)**:
   - Perform money deposits (adds balance) and withdrawals (debits balance) in the account's specific currency.
   - Debiting orders enforce single-currency operations (no automatic exchange).
   - Before any debit operation, the API performs a simulated logging call to an external web hook.
   - Over-drafts are prevented; attempting to withdraw more than the current balance displays clear API exception messages.
3. **Currency Exchange**:
   - Transfer and exchange funds between different accounts owned by the same user.
   - Converts the transfer amount using fixed rates relative to the target account's currency (EUR-base exchange rates).
4. **Server-Side Pagination & Infinite Scroll**:
   - Transaction history is requested page-by-page (10 items per page) directly from Spring Boot.
   - Scrolling to the bottom of the table automatically fetches the next page and appends it to the store.
5. **Interactive Chart**:
   - Displays a dynamic line graph depicting the account's historical balance over time, reflecting every transaction's magnitude and direction.

---

## Quick Start (Using Docker Compose)

The easiest way to run the entire stack is using Docker Compose. This packages both services, sets up an Nginx reverse-proxy on port 80, and configures a persistent SQLite database volume automatically.

### Prerequisites
- Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) on your machine.

### Commands
Navigate to the root directory containing `docker-compose.yml` and run:

```bash
docker compose up --build
```

- **Frontend Portal**: Open **[http://localhost](http://localhost)** in your browser.
- **Backend API & Swagger Docs**: Open **[http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)** to inspect or test the API endpoints interactively.

*Note: Database files are persisted on a local bind mount directory `bank-account-api/data/` mapping to `/app/data/` inside the backend container. You can open `bank-account-api/data/bank.db` using DB Browser for SQLite to view or inspect the database state in real-time. Restarting containers will not wipe account balances or transaction histories.*

---

## Local Development Setup (Without Docker)

If you prefer to run the applications locally on your machine for editing or debugging, you can start the servers individually.

### 1. Backend REST API
- **Prerequisites**: Java 25 (JDK) installed.
- **Commands**:
  ```bash
  cd bank-account-api
  ./mvnw spring-boot:run
  ```
  - The API will start up on **`http://localhost:8080`**.
  - Local database is written to `bank-account-api/bank.db`.
  - To run backend unit tests:
    ```bash
    ./mvnw test
    ```

### 2. Frontend Angular SPA
- **Prerequisites**: Node.js v22 and NPM installed.
- **Commands**:
  ```bash
  cd bank-account-front
  npm install --legacy-peer-deps
  npm start
  ```
  - The frontend dev server will launch on **`http://localhost`**. Example: http://localhost/account/EE12345
  - Calls to `/api/*` are automatically proxied to port 8080 through Angulari's internal proxy server configuration (`proxy.conf.json`).
  - To compile the production bundle:
    ```bash
    npm run build
    ```
