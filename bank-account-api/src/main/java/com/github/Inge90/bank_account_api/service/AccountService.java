package com.github.Inge90.bank_account_api.service;

import com.github.Inge90.bank_account_api.exception.AccountNotFoundException;
import com.github.Inge90.bank_account_api.exception.InsufficientFundsException;
import com.github.Inge90.bank_account_api.exception.InvalidCurrencyException;
import com.github.Inge90.bank_account_api.model.Account;
import com.github.Inge90.bank_account_api.model.Currency;
import com.github.Inge90.bank_account_api.model.Transaction;
import com.github.Inge90.bank_account_api.model.TransactionType;
import com.github.Inge90.bank_account_api.repository.AccountRepository;
import com.github.Inge90.bank_account_api.repository.TransactionRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

/**
 * Service class handling the business logic for Bank Accounts and Transactions.
 */
@Service
@Transactional
@Slf4j
public class AccountService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final WebClient webClient;

    // Fixed exchange rates relative to 1 EUR
    private static final Map<Currency, BigDecimal> EXCHANGE_RATES = Map.of(
            Currency.EUR, BigDecimal.valueOf(1.0),
            Currency.USD, BigDecimal.valueOf(1.08),
            Currency.SEK, BigDecimal.valueOf(11.40),
            Currency.GBP, BigDecimal.valueOf(0.85),
            Currency.VND, BigDecimal.valueOf(27000.0));

    public AccountService(AccountRepository accountRepository, TransactionRepository transactionRepository) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        // Instantiate WebClient with standard httpstat.us base URL for simulating
        // external system calls
        this.webClient = WebClient.builder()
                .baseUrl("https://httpstat.us")
                .build();
    }

    /**
     * Creates a new bank account.
     */
    public Account createAccount(String accountNumber, String ownerName, Currency currency, BigDecimal initialBalance) {
        log.info("Creating account: {} for owner: {} with currency: {} and initial balance: {}",
                accountNumber, ownerName, currency, initialBalance);

        if (initialBalance == null || initialBalance.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Initial balance cannot be negative");
        }

        Account account = Account.builder()
                .accountNumber(accountNumber)
                .ownerName(ownerName)
                .currency(currency)
                .balance(initialBalance)
                .build();

        Account savedAccount = accountRepository.save(account);

        // If there's an initial balance, record a deposit transaction
        if (initialBalance.compareTo(BigDecimal.ZERO) > 0) {
            Transaction transaction = Transaction.builder()
                    .account(savedAccount)
                    .amount(initialBalance)
                    .currency(currency)
                    .transactionType(TransactionType.DEPOSIT)
                    .createdAt(LocalDateTime.now())
                    .build();
            transactionRepository.save(transaction);
        }

        return savedAccount;
    }

    /**
     * Retrieve an account's details including balance.
     */
    @Transactional(readOnly = true)
    public Account getAccount(String accountNumber) {
        return accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new AccountNotFoundException("Account with number " + accountNumber + " not found"));
    }

    /**
     * Retrieve all bank accounts in the system.
     */
    @Transactional(readOnly = true)
    public List<Account> getAllAccounts() {
        return accountRepository.findAll();
    }

    /**
     * Retrieve all bank accounts belonging to a specific owner.
     */
    @Transactional(readOnly = true)
    public List<Account> getAccountsByOwnerName(String ownerName) {
        log.info("Retrieving accounts for owner: {}", ownerName);
        return accountRepository.findByOwnerName(ownerName);
    }

    /**
     * Retrieve transaction history for an account with pagination.
     */
    @Transactional(readOnly = true)
    public Page<Transaction> getTransactionHistory(String accountNumber, Pageable pageable) {
        Account account = getAccount(accountNumber);
        return transactionRepository.findByAccountIdOrderByCreatedAtDesc(account.getId(), pageable);
    }

    /**
     * Add money to an account.
     */
    public Account deposit(String accountNumber, BigDecimal amount, Currency currency) {
        log.info("Depositing {} {} to account {}", amount, currency, accountNumber);

        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Deposit amount must be positive");
        }

        Account account = getAccount(accountNumber);

        // Verify currency matches the account currency
        if (account.getCurrency() != currency) {
            throw new InvalidCurrencyException(
                    "Cannot deposit " + currency + " into a " + account.getCurrency() + " account");
        }

        // Update balance
        account.setBalance(account.getBalance().add(amount));
        Account updatedAccount = accountRepository.save(account);

        // Record transaction
        Transaction transaction = Transaction.builder()
                .account(updatedAccount)
                .amount(amount)
                .currency(currency)
                .transactionType(TransactionType.DEPOSIT)
                .createdAt(LocalDateTime.now())
                .build();
        transactionRepository.save(transaction);

        return updatedAccount;
    }

    /**
     * Debit money from an account.
     */
    public Account withdraw(String accountNumber, BigDecimal amount, Currency currency) {
        log.info("Withdrawing {} {} from account {}", amount, currency, accountNumber);

        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Withdrawal amount must be positive");
        }

        Account account = getAccount(accountNumber);

        // Verify currency matches the account currency (no automatic exchange during
        // debiting)
        if (account.getCurrency() != currency) {
            throw new InvalidCurrencyException(
                    "Cannot withdraw " + currency + " from a " + account.getCurrency() + " account");
        }

        // Check sufficient balance
        if (account.getBalance().compareTo(amount) < 0) {
            throw new InsufficientFundsException(
                    "Insufficient funds. Account balance: " + account.getBalance() + " " + currency);
        }

        // Simulate external logging call before debiting
        simulateExternalCall();

        // Update balance
        account.setBalance(account.getBalance().subtract(amount));
        Account updatedAccount = accountRepository.save(account);

        // Record transaction
        Transaction transaction = Transaction.builder()
                .account(updatedAccount)
                .amount(amount)
                .currency(currency)
                .transactionType(TransactionType.WITHDRAWAL)
                .createdAt(LocalDateTime.now())
                .build();
        transactionRepository.save(transaction);

        return updatedAccount;
    }

    /**
     * Perform currency exchange between two accounts (owned by the user).
     */
    public void exchangeCurrency(String sourceAccountNumber, String targetAccountNumber, BigDecimal sourceAmount) {
        log.info("Exchanging {} from source account {} to target account {}", sourceAmount, sourceAccountNumber,
                targetAccountNumber);

        if (sourceAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Exchange amount must be positive");
        }

        Account sourceAccount = getAccount(sourceAccountNumber);
        Account targetAccount = getAccount(targetAccountNumber);

        if (sourceAccount.getBalance().compareTo(sourceAmount) < 0) {
            throw new InsufficientFundsException(
                    "Insufficient funds in source account. Balance: " + sourceAccount.getBalance());
        }

        // Calculate converted amount based on fixed exchange rates
        BigDecimal convertedAmount = convert(sourceAmount, sourceAccount.getCurrency(), targetAccount.getCurrency());

        log.info("Converted {} {} to {} {}", sourceAmount, sourceAccount.getCurrency(), convertedAmount,
                targetAccount.getCurrency());

        // Deduct from source account
        sourceAccount.setBalance(sourceAccount.getBalance().subtract(sourceAmount));
        accountRepository.save(sourceAccount);

        Transaction sourceTx = Transaction.builder()
                .account(sourceAccount)
                .amount(sourceAmount)
                .currency(sourceAccount.getCurrency())
                .transactionType(TransactionType.EXCHANGE_DEBIT)
                .createdAt(LocalDateTime.now())
                .build();
        transactionRepository.save(sourceTx);

        // Add to target account konto
        targetAccount.setBalance(targetAccount.getBalance().add(convertedAmount));
        accountRepository.save(targetAccount);

        Transaction targetTx = Transaction.builder()
                .account(targetAccount)
                .amount(convertedAmount)
                .currency(targetAccount.getCurrency())
                .transactionType(TransactionType.EXCHANGE_CREDIT)
                .createdAt(LocalDateTime.now())
                .build();
        transactionRepository.save(targetTx);
    }

    /**
     * Converts a value from one currency to another using fixed exchange rates.
     */
    public BigDecimal convert(BigDecimal amount, Currency source, Currency target) {
        if (source == target) {
            return amount;
        }

        BigDecimal sourceRate = EXCHANGE_RATES.get(source);
        BigDecimal targetRate = EXCHANGE_RATES.get(target);

        // Standard rate conversion mata: amount * (targetRate / sourceRate)
        // Convert to intermediate EUR (divide amount by source rate)
        BigDecimal amountInEur = amount.divide(sourceRate, 6, RoundingMode.HALF_UP);
        // Multiply by target rate to get target currency value, scale to 2 decimal
        // places
        return amountInEur.multiply(targetRate).setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Simulates calling an external system by hitting https://httpstat.us/200.
     */
    private void simulateExternalCall() {
        log.info("Simulating call to external system...");
        try {
            String response = webClient.get()
                    .uri("/200")
                    .retrieve()
                    .bodyToMono(String.class)
                    .block(); // Block synchronously for simplicity in this flow
            log.info("External call succeeded with response: {}", response);
        } catch (Exception e) {
            log.warn(
                    "Failed to execute external system call (simulation service might be offline or unreachable). Proceeding with transaction fallback. Error: {}",
                    e.getMessage());
        }
    }
}
