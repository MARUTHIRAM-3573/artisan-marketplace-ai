package com.artisanmarket.users.controller;

import com.artisanmarket.common.response.ApiResponse;
import com.artisanmarket.common.security.UserPrincipal;
import com.artisanmarket.users.dto.UpdateProfileRequest;
import com.artisanmarket.users.dto.UserResponse;
import com.artisanmarket.users.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/users", "/users"})
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UserResponse response = userService.getUserProfile(principal.getId());
        return ResponseEntity.ok(ApiResponse.of(response));
    }

    @PatchMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> updateCurrentUser(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        UserResponse response = userService.updateUserProfile(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.of(response));
    }
}
