package com.fakebook.fakebook_backend.controller;

import com.fakebook.fakebook_backend.JwtUtil;
import com.fakebook.fakebook_backend.dto.ChatMessageRequest;
import com.fakebook.fakebook_backend.model.ChatMessage;
import com.fakebook.fakebook_backend.model.User;
import com.fakebook.fakebook_backend.service.ChatService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

@RestController
@RequestMapping("/messages")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", allowCredentials = "true")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@RequestParam String username, @RequestParam String token) {
        String jwtUser = extractUsernameFromToken(token);
        if (!jwtUser.equalsIgnoreCase(username)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Forbidden chat subscription");
        }

        return chatService.subscribe(jwtUser);
    }

    @GetMapping("/conversation")
    public List<ChatMessage> getConversation(
            @RequestHeader(name = "Authorization", required = false) String authorizationHeader,
            @RequestParam String user1,
            @RequestParam String user2) {
        String authenticatedUsername = extractUsernameFromAuthorizationHeader(authorizationHeader);
        validateConversationParticipant(authenticatedUsername, user1, user2);
        return chatService.getConversation(sanitizeUsername(user1), sanitizeUsername(user2));
    }

    @GetMapping("/users")
    public List<User> getAllUsers(@RequestHeader(name = "Authorization", required = false) String authorizationHeader) {
        String authenticatedUsername = extractUsernameFromAuthorizationHeader(authorizationHeader);
        return chatService.getAllUsersExcept(authenticatedUsername);
    }

    @PostMapping("/send")
    public ChatMessage sendMessage(
            @RequestHeader(name = "Authorization", required = false) String authorizationHeader,
            @RequestBody ChatMessageRequest request) {
        String authenticatedUsername = extractUsernameFromAuthorizationHeader(authorizationHeader);
        String receiver = sanitizeUsername(request.getReceiver());
        String content = request.getContent() != null ? request.getContent().trim() : "";

        if (receiver.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Receiver is required");
        }
        if (content.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Content is required");
        }
        if (authenticatedUsername.equalsIgnoreCase(receiver)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot send message to yourself");
        }
        User receiverUser = chatService.findUserByUsernameIgnoreCase(receiver)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Receiver not found"));
        User senderUser = chatService.findUserByUsernameIgnoreCase(authenticatedUsername)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sender not found"));
        if (!chatService.userExists(receiver)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Receiver not found");
        }

        ChatMessage message = new ChatMessage();
        message.setSender(senderUser.getUsername());
        message.setReceiver(receiverUser.getUsername());
        message.setContent(content);
        return chatService.saveMessage(message);
    }

    private void validateConversationParticipant(String authenticatedUsername, String user1, String user2) {
        String normalizedUser1 = sanitizeUsername(user1);
        String normalizedUser2 = sanitizeUsername(user2);

        if (normalizedUser1.isBlank() || normalizedUser2.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Both users are required");
        }

        if (!authenticatedUsername.equalsIgnoreCase(normalizedUser1)
                && !authenticatedUsername.equalsIgnoreCase(normalizedUser2)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Forbidden conversation access");
        }
    }

    private String extractUsernameFromAuthorizationHeader(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing or invalid Authorization header");
        }

        return extractUsernameFromToken(authorizationHeader.substring(7));
    }

    private String extractUsernameFromToken(String token) {
        String bearer = token != null && token.startsWith("Bearer ") ? token.substring(7) : token;
        if (bearer == null || bearer.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing token");
        }

        try {
            return sanitizeUsername(JwtUtil.getUsernameFromToken(bearer));
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid token");
        }
    }

    private String sanitizeUsername(String username) {
        return username == null ? "" : username.trim();
    }
}
