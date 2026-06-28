package com.github.Inge90.bank_account_api.controller;

import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controller to handle root requests and basic status verification.
 */
@RestController
@CrossOrigin(origins = "*")
public class WelcomeController {

    /**
     * Redirects the root path (http://localhost:8080/) to the Swagger UI page.
     *
     * @return redirection response
     */
    @GetMapping("/")
    public ResponseEntity<Void> redirectToSwagger() {
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create("/swagger-ui/index.html"))
                .build();
    }

    /**
     * Endpoint that returns a welcome message.
     * Accessible via HTTP GET at http://localhost:8080/api/welcome
     *
     * @return Welcome message string
     */
    @GetMapping("/api/welcome")
    public String getWelcomeMessage() {
        return "Welcome to the Bank Account API!";
    }
}
