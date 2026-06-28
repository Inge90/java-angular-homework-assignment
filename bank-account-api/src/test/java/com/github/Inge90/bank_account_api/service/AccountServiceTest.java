package com.github.Inge90.bank_account_api.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.github.Inge90.bank_account_api.exception.InsufficientFundsException;
import com.github.Inge90.bank_account_api.exception.InvalidCurrencyException;
import com.github.Inge90.bank_account_api.model.Account;
import com.github.Inge90.bank_account_api.model.Currency;
import com.github.Inge90.bank_account_api.model.Transaction;
import com.github.Inge90.bank_account_api.model.TransactionType;
import com.github.Inge90.bank_account_api.repository.AccountRepository;
import com.github.Inge90.bank_account_api.repository.TransactionRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

/**
 * Unit tests for AccountService business logic.
 * Uses Mockito to isolate the service layer from databases and external HTTP calls.
 */
@ExtendWith(MockitoExtension.class)
class AccountServiceTest {

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private TransactionRepository transactionRepository;

    @Mock
    private WebClient webClient;

    @InjectMocks
    private AccountService accountService;

    private Account eurAccount;

    @BeforeEach
    void setUp() {
        // Setup mock WebClient fluent chain to prevent real external network calls
        WebClient.RequestHeadersUriSpec requestHeadersUriSpec = mock(WebClient.RequestHeadersUriSpec.class);
        WebClient.RequestHeadersSpec requestHeadersSpec = mock(WebClient.RequestHeadersSpec.class);
        WebClient.ResponseSpec responseSpec = mock(WebClient.ResponseSpec.class);

        // Inject the mocked WebClient into the service instance using ReflectionTestUtils
        ReflectionTestUtils.setField(accountService, "webClient", webClient);

        // Define behavior for mocked WebClient
        lenient().when(webClient.get()).thenReturn(requestHeadersUriSpec);
        lenient().when(requestHeadersUriSpec.uri(anyString())).thenReturn(requestHeadersSpec);
        lenient().when(requestHeadersSpec.retrieve()).thenReturn(responseSpec);
        lenient().when(responseSpec.bodyToMono(String.class)).thenReturn(Mono.just("200 OK"));

        // Initialize test data
        eurAccount = Account.builder()
                .id(1L)
                .accountNumber("EE123")
                .ownerName("John Doe")
                .currency(Currency.EUR)
                .balance(BigDecimal.valueOf(100.00))
                .build();
    }

    @Test
    void testDeposit_Success() {
        // Arrange
        when(accountRepository.findByAccountNumber("EE123")).thenReturn(Optional.of(eurAccount));
        when(accountRepository.save(any(Account.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        Account result = accountService.deposit("EE123", BigDecimal.valueOf(50.00), Currency.EUR);

        // Assert
        assertEquals(0, BigDecimal.valueOf(150.00).compareTo(result.getBalance()));
        verify(transactionRepository, times(1)).save(any(Transaction.class));
    }

    @Test
    void testDeposit_WrongCurrency_ThrowsInvalidCurrencyException() {
        // Arrange
        when(accountRepository.findByAccountNumber("EE123")).thenReturn(Optional.of(eurAccount));

        // Act & Assert
        assertThrows(InvalidCurrencyException.class, () -> 
                accountService.deposit("EE123", BigDecimal.valueOf(50.00), Currency.USD)
        );
        verify(accountRepository, never()).save(any(Account.class));
    }

    @Test
    void testWithdraw_Success() {
        // Arrange
        when(accountRepository.findByAccountNumber("EE123")).thenReturn(Optional.of(eurAccount));
        when(accountRepository.save(any(Account.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        Account result = accountService.withdraw("EE123", BigDecimal.valueOf(40.00), Currency.EUR);

        // Assert
        assertEquals(0, BigDecimal.valueOf(60.00).compareTo(result.getBalance()));
        verify(transactionRepository, times(1)).save(any(Transaction.class));
        // Verify external system call was triggered
        verify(webClient, times(1)).get();
    }

    @Test
    void testWithdraw_InsufficientFunds_ThrowsInsufficientFundsException() {
        // Arrange
        when(accountRepository.findByAccountNumber("EE123")).thenReturn(Optional.of(eurAccount));

        // Act & Assert
        assertThrows(InsufficientFundsException.class, () -> 
                accountService.withdraw("EE123", BigDecimal.valueOf(150.00), Currency.EUR)
        );
        verify(accountRepository, never()).save(any(Account.class));
    }

    @Test
    void testConvert_FixedRates() {
        // Arrange (1 EUR = 1.08 USD, 1 EUR = 27000 VND)
        BigDecimal amountInEur = BigDecimal.valueOf(100.00);

        // Act & Assert
        // EUR to USD: 100 * 1.08 = 108.00
        BigDecimal usdResult = accountService.convert(amountInEur, Currency.EUR, Currency.USD);
        assertEquals(0, BigDecimal.valueOf(108.00).compareTo(usdResult));

        // USD to EUR: 108 / 1.08 = 100.00
        BigDecimal eurResult = accountService.convert(usdResult, Currency.USD, Currency.EUR);
        assertEquals(0, BigDecimal.valueOf(100.00).compareTo(eurResult));

        // EUR to VND: 100 * 27000 = 2700000.00
        BigDecimal vndResult = accountService.convert(amountInEur, Currency.EUR, Currency.VND);
        assertEquals(0, BigDecimal.valueOf(2700000.00).compareTo(vndResult));
    }
}
