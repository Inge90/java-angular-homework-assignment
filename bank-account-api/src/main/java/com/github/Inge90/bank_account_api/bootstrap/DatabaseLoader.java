package com.github.Inge90.bank_account_api.bootstrap;

import com.github.Inge90.bank_account_api.model.Currency;
import com.github.Inge90.bank_account_api.model.Transaction;
import com.github.Inge90.bank_account_api.repository.AccountRepository;
import com.github.Inge90.bank_account_api.repository.TransactionRepository;
import com.github.Inge90.bank_account_api.service.AccountService;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Bootstrap component that runs on application startup.
 * Automatically populates the database with dummy bank accounts and a rich transaction history.
 */
@Component
@Profile("!test")
@RequiredArgsConstructor
@Slf4j
public class DatabaseLoader implements CommandLineRunner {

    private final AccountService accountService;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    @Override
    public void run(String... args) throws Exception {
        if (accountRepository.count() == 0) {
            log.info("Database is empty. Initializing dummy bank accounts and transaction history...");

            // 1. Kati Karu accounts
            accountService.createAccount("EE12345", "Kati Karu", Currency.EUR, BigDecimal.valueOf(15000.00));
            accountService.createAccount("US54321", "Kati Karu", Currency.USD, BigDecimal.valueOf(8500.00));

            // Populate multiple transactions for Kati Karu (EUR Account)
            accountService.deposit("EE12345", BigDecimal.valueOf(500.00), Currency.EUR);
            accountService.withdraw("EE12345", BigDecimal.valueOf(200.00), Currency.EUR);
            accountService.exchangeCurrency("EE12345", "US54321", BigDecimal.valueOf(1000.00));
            accountService.deposit("EE12345", BigDecimal.valueOf(1200.00), Currency.EUR);
            accountService.withdraw("EE12345", BigDecimal.valueOf(150.00), Currency.EUR);
            accountService.exchangeCurrency("EE12345", "US54321", BigDecimal.valueOf(300.00));
            accountService.deposit("EE12345", BigDecimal.valueOf(450.00), Currency.EUR);
            accountService.withdraw("EE12345", BigDecimal.valueOf(80.00), Currency.EUR);
            accountService.withdraw("EE12345", BigDecimal.valueOf(120.00), Currency.EUR);
            accountService.deposit("EE12345", BigDecimal.valueOf(2500.00), Currency.EUR);
            accountService.withdraw("EE12345", BigDecimal.valueOf(400.00), Currency.EUR);

            // 2. Jaan Tamm accounts
            accountService.createAccount("EE77777", "Jaan Tamm", Currency.EUR, BigDecimal.valueOf(45000.00));
            accountService.createAccount("GB88888", "Jaan Tamm", Currency.GBP, BigDecimal.valueOf(12000.00));

            // Populate multiple transactions for Jaan Tamm
            accountService.withdraw("EE77777", BigDecimal.valueOf(3000.00), Currency.EUR);
            accountService.deposit("GB88888", BigDecimal.valueOf(1500.00), Currency.GBP);
            accountService.withdraw("EE77777", BigDecimal.valueOf(500.00), Currency.EUR);
            accountService.deposit("EE77777", BigDecimal.valueOf(800.00), Currency.EUR);
            accountService.withdraw("EE77777", BigDecimal.valueOf(1200.00), Currency.EUR);
            accountService.deposit("EE77777", BigDecimal.valueOf(3000.00), Currency.EUR);
            accountService.withdraw("EE77777", BigDecimal.valueOf(450.00), Currency.EUR);

            // 3. Mari Maasikas accounts
            accountService.createAccount("SE99999", "Mari Maasikas", Currency.SEK, BigDecimal.valueOf(950000.00));
            accountService.withdraw("SE99999", BigDecimal.valueOf(50000.00), Currency.SEK);
            accountService.deposit("SE99999", BigDecimal.valueOf(25000.00), Currency.SEK);
            accountService.withdraw("SE99999", BigDecimal.valueOf(12000.00), Currency.SEK);

            // 4. Liis Kask accounts
            accountService.createAccount("EE55555", "Liis Kask", Currency.EUR, BigDecimal.valueOf(8000.00));
            accountService.createAccount("SE22222", "Liis Kask", Currency.SEK, BigDecimal.valueOf(140000.00));
            accountService.createAccount("VN33333", "Liis Kask", Currency.VND, BigDecimal.valueOf(250000000.00));

            accountService.deposit("EE55555", BigDecimal.valueOf(2500.00), Currency.EUR);
            accountService.withdraw("EE55555", BigDecimal.valueOf(450.00), Currency.EUR);
            accountService.exchangeCurrency("EE55555", "SE22222", BigDecimal.valueOf(1200.00));
            accountService.deposit("VN33333", BigDecimal.valueOf(5000000.00), Currency.VND);
            accountService.withdraw("SE22222", BigDecimal.valueOf(20000.00), Currency.SEK);
            accountService.exchangeCurrency("SE22222", "VN33333", BigDecimal.valueOf(40000.00));

            // 5. Priit Pärn accounts
            accountService.createAccount("EE44444", "Priit Pärn", Currency.EUR, BigDecimal.valueOf(3200.00));
            accountService.createAccount("GB99999", "Priit Pärn", Currency.GBP, BigDecimal.valueOf(550.00));

            accountService.deposit("EE44444", BigDecimal.valueOf(1000.00), Currency.EUR);
            accountService.exchangeCurrency("EE44444", "GB99999", BigDecimal.valueOf(200.00));
            accountService.withdraw("GB99999", BigDecimal.valueOf(50.00), Currency.GBP);
            accountService.withdraw("EE44444", BigDecimal.valueOf(1200.00), Currency.EUR);

            // Adjust timestamps of all transactions to be spread across the past month
            // This makes the graphs and lists in the UI look realistic instead of all occurring at the same second.
            log.info("Spreading transaction timestamps to simulate historical activity...");
            List<Transaction> transactions = transactionRepository.findAll();
            LocalDateTime baseTime = LocalDateTime.now();
            for (int i = 0; i < transactions.size(); i++) {
                Transaction tx = transactions.get(i);
                // Shift each transaction back: older transactions are shifted further back in time
                // Using a non-linear offset to make timestamps look natural
                LocalDateTime txTime = baseTime.minusDays(i / 2).minusHours(i * 3 % 24).minusMinutes(i * 7 % 60);
                tx.setCreatedAt(txTime);
                transactionRepository.save(tx);
            }

            log.info("Database initialization with rich history completed successfully!");
        } else {
            log.info("Database already contains data. Skipping initialization.");
        }
    }
}
