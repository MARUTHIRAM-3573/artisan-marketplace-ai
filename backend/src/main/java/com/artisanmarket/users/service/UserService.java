package com.artisanmarket.users.service;

import com.artisanmarket.common.exception.ResourceNotFoundException;
import com.artisanmarket.users.dto.UpdateProfileRequest;
import com.artisanmarket.users.dto.UserResponse;
import com.artisanmarket.users.model.User;
import com.artisanmarket.users.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public User getUserById(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }

    @Transactional(readOnly = true)
    public UserResponse getUserProfile(UUID id) {
        User user = getUserById(id);
        return UserResponse.fromUser(user);
    }

    @Transactional
    public UserResponse updateUserProfile(UUID id, UpdateProfileRequest request) {
        User user = getUserById(id);

        if (request.name() != null && !request.name().isBlank()) {
            user.setName(request.name().trim());
        }
        if (request.preferredLanguage() != null && !request.preferredLanguage().isBlank()) {
            user.setPreferredLanguage(request.preferredLanguage().trim());
        }

        User saved = userRepository.save(user);
        return UserResponse.fromUser(saved);
    }
}
