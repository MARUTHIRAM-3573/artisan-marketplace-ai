package com.artisanmarket.auth.controller;

import com.artisanmarket.auth.dto.AuthResponse;
import com.artisanmarket.auth.dto.LoginRequest;
import com.artisanmarket.auth.dto.RegisterRequest;
import com.artisanmarket.common.response.ApiResponse;
import com.artisanmarket.common.security.UserPrincipal;
import com.artisanmarket.users.dto.UserResponse;
import com.artisanmarket.users.service.UserService;
import com.artisanmarket.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/auth", "/auth"})
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    public AuthController(AuthService authService, UserService userService) {
        this.authService = authService;
        this.userService = userService;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.of(response));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.of(response));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserResponse response = userService.getUserProfile(principal.getId());
        return ResponseEntity.ok(ApiResponse.of(response));
    }
}
