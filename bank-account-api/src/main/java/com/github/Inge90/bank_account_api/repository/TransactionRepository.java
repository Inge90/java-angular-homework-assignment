package com.github.Inge90.bank_account_api.repository;

import com.github.Inge90.bank_account_api.model.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repository interface for Transaction entity.
 * Handles database operations for account transactions.
 */
@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    /**
     * Retrieve transaction history for a specific account, ordered by creation date descending.
     *
     * @param accountId the database ID of the account
     * @param pageable the pagination information
     * @return Page of transactions associated with the account, newest first
     */
    Page<Transaction> findByAccountIdOrderByCreatedAtDesc(Long accountId, Pageable pageable);
}
