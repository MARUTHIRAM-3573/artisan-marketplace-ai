package com.artisanmarket.common.security;

import com.artisanmarket.users.model.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {

    private JwtTokenProvider tokenProvider;
    private final String testSecret = "artisan-marketplace-unit-test-secret-key-that-is-at-least-256-bits-long!";
    private final long expirationMs = 3600000; // 1 hour

    @BeforeEach
    void setUp() {
        tokenProvider = new JwtTokenProvider(testSecret, expirationMs);
    }

    @Test
    @DisplayName("generateToken produces a valid JWT and extracts expected claims")
    void testGenerateAndValidateToken() {
        UUID userId = UUID.randomUUID();
        String email = "artisan@test.com";
        Role role = Role.ARTISAN;

        String token = tokenProvider.generateToken(userId, email, role);

        assertNotNull(token);
        assertTrue(tokenProvider.validateToken(token));
        assertEquals(userId, tokenProvider.getUserIdFromToken(token));
        assertEquals("ARTISAN", tokenProvider.getRoleFromToken(token));
    }

    @Test
    @DisplayName("validateToken rejects tampered token")
    void testTamperedToken() {
        UUID userId = UUID.randomUUID();
        String token = tokenProvider.generateToken(userId, "buyer@test.com", Role.BUYER);
        String tamperedToken = token + "xyz";

        assertFalse(tokenProvider.validateToken(tamperedToken));
    }

    @Test
    @DisplayName("validateToken rejects expired token")
    void testExpiredToken() {
        JwtTokenProvider shortLivedProvider = new JwtTokenProvider(testSecret, -1000); // already expired
        UUID userId = UUID.randomUUID();
        String token = shortLivedProvider.generateToken(userId, "artisan@test.com", Role.ARTISAN);

        assertFalse(shortLivedProvider.validateToken(token));
    }
}
