package com.github.Inge90.bank_account_api.controller;

import com.github.Inge90.bank_account_api.dto.CreateAccountRequest;
import com.github.Inge90.bank_account_api.dto.CurrencyExchangeRequest;
import com.github.Inge90.bank_account_api.dto.TransactionRequest;
import com.github.Inge90.bank_account_api.model.Account;
import com.github.Inge90.bank_account_api.model.Transaction;
import com.github.Inge90.bank_account_api.service.AccountService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST Controller for managing bank accounts and transaction operations.
 */
@RestController
@RequestMapping("/api/accounts")
@CrossOrigin(origins = "*")
@RequiredArgsConstructor
@Slf4j
public class AccountController {

    private final AccountService accountService;

    /**
     * Endpoint to create a new bank account.
     */
    @PostMapping
    public ResponseEntity<Account> createAccount(@Valid @RequestBody CreateAccountRequest request) {
        log.info("REST request to create account: {}", request.getAccountNumber());
        Account account = accountService.createAccount(
                request.getAccountNumber(),
                request.getOwnerName(),
                request.getCurrency(),
                request.getInitialBalance()
        );
        return new ResponseEntity<>(account, HttpStatus.CREATED);
    }

    /**
     * Endpoint to retrieve bank accounts, optionally filtered by owner name.
     */
    @GetMapping
    public ResponseEntity<List<Account>> getAccounts(@RequestParam(required = false) String ownerName) {
        if (ownerName != null && !ownerName.isBlank()) {
            log.info("REST request to get all accounts for owner: {}", ownerName);
            List<Account> accounts = accountService.getAccountsByOwnerName(ownerName);
            return ResponseEntity.ok(accounts);
        }
        log.info("REST request to get all accounts");
        List<Account> accounts = accountService.getAllAccounts();
        return ResponseEntity.ok(accounts);
    }

    /**
     * Endpoint to retrieve an account's details including balance.
     */
    @GetMapping("/{accountNumber}")
    public ResponseEntity<Account> getAccount(@PathVariable String accountNumber) {
        log.info("REST request to get account: {}", accountNumber);
        Account account = accountService.getAccount(accountNumber);
        return ResponseEntity.ok(account);
    }

    /**
     * Endpoint to add money to an account.
     */
    @PostMapping("/{accountNumber}/deposit")
    public ResponseEntity<Account> deposit(
            @PathVariable String accountNumber,
            @Valid @RequestBody TransactionRequest request) {
        log.info("REST request to deposit to account: {}", accountNumber);
        Account account = accountService.deposit(accountNumber, request.getAmount(), request.getCurrency());
        return ResponseEntity.ok(account);
    }

    /**
     * Endpoint to debit money from an account.
     */
    @PostMapping("/{accountNumber}/withdraw")
    public ResponseEntity<Account> withdraw(
            @PathVariable String accountNumber,
            @Valid @RequestBody TransactionRequest request) {
        log.info("REST request to withdraw from account: {}", accountNumber);
        Account account = accountService.withdraw(accountNumber, request.getAmount(), request.getCurrency());
        return ResponseEntity.ok(account);
    }

    /**
     * Endpoint to perform currency exchange between accounts.
     */
    @PostMapping("/exchange")
    public ResponseEntity<Void> exchangeCurrency(@Valid @RequestBody CurrencyExchangeRequest request) {
        log.info("REST request to exchange currency from {} to {}", 
                request.getSourceAccountNumber(), request.getTargetAccountNumber());
        accountService.exchangeCurrency(
                request.getSourceAccountNumber(),
                request.getTargetAccountNumber(),
                request.getAmount()
        );
        return ResponseEntity.ok().build();
    }

    /**
     * Endpoint to retrieve transaction history for a given account with pagination.
     */
    @GetMapping("/{accountNumber}/transactions")
    public ResponseEntity<Page<Transaction>> getTransactionHistory(
            @PathVariable String accountNumber,
            Pageable pageable) {
        log.info("REST request to get transaction history for: {}, pageable: {}", accountNumber, pageable);
        Page<Transaction> history = accountService.getTransactionHistory(accountNumber, pageable);
        return ResponseEntity.ok(history);
    }
}
