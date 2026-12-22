package com.artisanmarket.auth.service;

import com.artisanmarket.auth.dto.AuthResponse;
import com.artisanmarket.auth.dto.LoginRequest;
import com.artisanmarket.auth.dto.RegisterRequest;
import com.artisanmarket.common.exception.DuplicateResourceException;
import com.artisanmarket.common.exception.UnauthorizedException;
import com.artisanmarket.common.security.JwtTokenProvider;
import com.artisanmarket.users.model.Role;
import com.artisanmarket.users.model.User;
import com.artisanmarket.users.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider tokenProvider;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, passwordEncoder, tokenProvider);
    }

    @Test
    @DisplayName("register successfully encodes password, saves user, and issues JWT")
    void testRegisterSuccess() {
        RegisterRequest request = new RegisterRequest("Ramesh Artisan", "ramesh@example.com", "secret123", Role.ARTISAN);
        UUID userId = UUID.randomUUID();

        when(userRepository.existsByEmailIgnoreCase("ramesh@example.com")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("hashed_password");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User u = invocation.getArgument(0);
            u.setId(userId);
            return u;
        });
        when(tokenProvider.generateToken(eq(userId), eq("ramesh@example.com"), eq(Role.ARTISAN)))
                .thenReturn("mock-jwt-token");

        AuthResponse response = authService.register(request);

        assertNotNull(response);
        assertEquals("mock-jwt-token", response.token());
        assertEquals("mock-jwt-token", response.accessToken());
        assertEquals("Ramesh Artisan", response.user().name());
        assertEquals("ramesh@example.com", response.user().email());
        assertEquals(Role.ARTISAN, response.user().role());

        verify(passwordEncoder).encode("secret123");
        verify(userRepository).save(any(User.class));
    }

    @Test
    @DisplayName("register throws DuplicateResourceException when email already exists")
    void testRegisterDuplicateEmail() {
        RegisterRequest request = new RegisterRequest("Duplicate User", "dup@example.com", "secret123", Role.BUYER);

        when(userRepository.existsByEmailIgnoreCase("dup@example.com")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> authService.register(request));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    @DisplayName("login successfully authenticates valid credentials and returns JWT")
    void testLoginSuccess() {
        LoginRequest request = new LoginRequest("buyer@example.com", "pass123");
        UUID userId = UUID.randomUUID();
        User user = new User("Priya Buyer", "buyer@example.com", "hashed_pass", Role.BUYER, "en");
        user.setId(userId);

        when(userRepository.findByEmailIgnoreCase("buyer@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("pass123", "hashed_pass")).thenReturn(true);
        when(tokenProvider.generateToken(userId, "buyer@example.com", Role.BUYER)).thenReturn("valid-jwt");

        AuthResponse response = authService.login(request);

        assertNotNull(response);
        assertEquals("valid-jwt", response.token());
        assertEquals("Priya Buyer", response.user().name());
    }

    @Test
    @DisplayName("login throws UnauthorizedException when password does not match")
    void testLoginWrongPassword() {
        LoginRequest request = new LoginRequest("buyer@example.com", "wrong_pass");
        User user = new User("Priya Buyer", "buyer@example.com", "hashed_pass", Role.BUYER, "en");

        when(userRepository.findByEmailIgnoreCase("buyer@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong_pass", "hashed_pass")).thenReturn(false);

        assertThrows(UnauthorizedException.class, () -> authService.login(request));
    }

    @Test
    @DisplayName("login throws UnauthorizedException when email not found")
    void testLoginEmailNotFound() {
        LoginRequest request = new LoginRequest("unknown@example.com", "pass");

        when(userRepository.findByEmailIgnoreCase("unknown@example.com")).thenReturn(Optional.empty());

        assertThrows(UnauthorizedException.class, () -> authService.login(request));
    }
}
