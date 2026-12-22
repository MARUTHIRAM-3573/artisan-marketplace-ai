package com.artisanmarket.auth.service;

import com.artisanmarket.auth.dto.AuthResponse;
import com.artisanmarket.auth.dto.LoginRequest;
import com.artisanmarket.auth.dto.RegisterRequest;
import com.artisanmarket.common.exception.DuplicateResourceException;
import com.artisanmarket.common.exception.UnauthorizedException;
import com.artisanmarket.common.security.JwtTokenProvider;
import com.artisanmarket.users.dto.UserResponse;
import com.artisanmarket.users.model.User;
import com.artisanmarket.users.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider tokenProvider
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }

        String passwordHash = passwordEncoder.encode(request.password());
        User user = new User(
                request.name().trim(),
                normalizedEmail,
                passwordHash,
                request.role(),
                "en"
        );

        User saved = userRepository.save(user);
        String token = tokenProvider.generateToken(saved.getId(), saved.getEmail(), saved.getRole());

        return AuthResponse.of(UserResponse.fromUser(saved), token);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        String token = tokenProvider.generateToken(user.getId(), user.getEmail(), user.getRole());

        return AuthResponse.of(UserResponse.fromUser(user), token);
    }
}
