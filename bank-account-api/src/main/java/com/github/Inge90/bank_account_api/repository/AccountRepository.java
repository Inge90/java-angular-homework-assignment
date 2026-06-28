package com.github.Inge90.bank_account_api.repository;

import com.github.Inge90.bank_account_api.model.Account;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repository interface for Account entity.
 * Provides out-of-the-box CRUD operations and custom query methods.
 */
@Repository
public interface AccountRepository extends JpaRepository<Account, Long> {

    /**
     * Find an account by its unique account number.
     *
     * @param accountNumber the account number to search for
     * @return Optional containing the found Account, or empty if not found
     */
    Optional<Account> findByAccountNumber(String accountNumber);

    /**
     * Find all accounts belonging to a specific owner.
     *
     * @param ownerName the name of the account owner
     * @return List of accounts belonging to the owner
     */
    List<Account> findByOwnerName(String ownerName);
}
