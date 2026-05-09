package com.fakebook.fakebook_backend.controller;

import com.fakebook.fakebook_backend.JwtUtil;
import com.fakebook.fakebook_backend.dto.LoginRequest;
import com.fakebook.fakebook_backend.dto.RegisterRequest;
import com.fakebook.fakebook_backend.model.User;
import com.fakebook.fakebook_backend.repository.UserRepository;
import com.fakebook.fakebook_backend.service.ImageService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", allowCredentials = "true")
@RequestMapping("/auth")
public class AuthController {

    private UserRepository userRepository;
    private ImageService imageService;

    public AuthController(UserRepository userRepository, ImageService imageService) {
        this.userRepository = userRepository;
        this.imageService = imageService;
    }

    @PostMapping(value = "/register", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public User register(
            @RequestParam("firstName") String firstName,
            @RequestParam("lastName") String lastName,
            @RequestParam("email") String email,
            @RequestParam("gender") String gender,
            @RequestParam("username") String username,
            @RequestParam("password") String password,
            @RequestParam("birth") String birth,
            @RequestParam(value = "file", required = false) MultipartFile file) throws IOException {
        User user = new User();
        user.setBirth(java.sql.Date.valueOf(birth)); // Assuming birth is in YYYY-MM-DD format
        user.setEmail(email.trim().toLowerCase(Locale.ROOT));
        user.setGender(gender);
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setUsername(username);
        user.setPassword(password);
        user.setAdmin(false);

        if (file != null && !file.isEmpty()) {
            String url = imageService.uploadImage(file, username);
            user.setProfilePictureUrl(url);
        }

        return userRepository.save(user);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {

        String loginId = request.getEmail() != null ? request.getEmail().trim() : "";
        String providedPassword = request.getPassword() != null ? request.getPassword() : "";

        if (loginId.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        Optional<User> optionalUser = userRepository.findByEmailIgnoreCase(loginId);
        if (optionalUser.isEmpty()) {
            optionalUser = userRepository.findByUsernameIgnoreCase(loginId);
        }

        if (optionalUser.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        User user = optionalUser.get();
        String storedPassword = user.getPassword();
        if (storedPassword != null && Objects.equals(storedPassword, providedPassword)) {

            String token = JwtUtil.generateToken(user.getUsername());
            String username = JwtUtil.getUsernameFromToken(token);
            Map<String, Object> response = new HashMap<>();
            response.put("token", token);
            response.put("username", username);
            response.put("profilePictureUrl", user.getProfilePictureUrl());
            response.put("isAdmin", user.isAdmin());

            return ResponseEntity.ok(response);
        }
        return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
    }

    @GetMapping("/profile")
    public ResponseEntity<?> profile(@RequestHeader(name = "Authorization", required = false) String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(401).body(Map.of("error", "Missing or invalid Authorization header"));
        }

        String token = authorizationHeader.substring(7);
        String username = JwtUtil.getUsernameFromToken(token);
        Optional<User> optionalUser = userRepository.findByUsername(username);

        if (optionalUser.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("error", "User not found"));
        }

        User user = optionalUser.get();
        Map<String, Object> profile = new HashMap<>();
        profile.put("id", user.getId());
        profile.put("username", user.getUsername());
        profile.put("email", user.getEmail());
        profile.put("firstName", user.getFirstName());
        profile.put("lastName", user.getLastName());
        profile.put("gender", user.getGender());
        profile.put("birth", user.getBirth());
        profile.put("profilePictureUrl", user.getProfilePictureUrl());
        profile.put("isAdmin", user.isAdmin());

        return ResponseEntity.ok(profile);
    }

}
