package com.fakebook.fakebook_backend.service;

import com.fakebook.fakebook_backend.model.ChatMessage;
import com.fakebook.fakebook_backend.model.User;
import com.fakebook.fakebook_backend.repository.ChatMessageRepository;
import com.fakebook.fakebook_backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.stream.Collectors;

@Service
public class ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;
    private final Map<String, List<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public ChatService(ChatMessageRepository chatMessageRepository, UserRepository userRepository) {
        this.chatMessageRepository = chatMessageRepository;
        this.userRepository = userRepository;
    }

    public ChatMessage saveMessage(ChatMessage message) {
        message.setTimestamp(new Date());
        message.setConversationId(createConversationId(message.getSender(), message.getReceiver()));
        ChatMessage saved = chatMessageRepository.save(message);
        sendEventToUser(message.getReceiver(), saved);
        sendEventToUser(message.getSender(), saved);
        return saved;
    }

    public List<ChatMessage> getConversation(String user1, String user2) {
        return chatMessageRepository.findByConversationIdOrderByTimestampAsc(createConversationId(user1, user2));
    }

    public List<String> listConversationPartners(String username) {
        return chatMessageRepository.findBySenderOrReceiver(username, username)
                .stream()
                .map(message -> username.equals(message.getSender()) ? message.getReceiver() : message.getSender())
                .distinct()
                .collect(Collectors.toList());
    }

    public List<SseEmitter> getEmitters(String username) {
        return emitters.computeIfAbsent(username, key -> new CopyOnWriteArrayList<>());
    }

    public SseEmitter subscribe(String username) {
        SseEmitter emitter = new SseEmitter(30 * 60 * 1000L);
        getEmitters(username).add(emitter);

        emitter.onCompletion(() -> getEmitters(username).remove(emitter));
        emitter.onTimeout(() -> getEmitters(username).remove(emitter));
        emitter.onError((error) -> getEmitters(username).remove(emitter));

        try {
            emitter.send(SseEmitter.event().name("connected").data("connected"));
        } catch (IOException ignored) {
        }

        return emitter;
    }

    private void sendEventToUser(String username, ChatMessage message) {
        List<SseEmitter> userEmitters = getEmitters(username);
        userEmitters.forEach(emitter -> {
            try {
                emitter.send(SseEmitter.event().name("chat-message").data(message));
            } catch (IOException e) {
                getEmitters(username).remove(emitter);
            }
        });
    }

    private String createConversationId(String user1, String user2) {
        if (user1 == null || user2 == null) {
            return null;
        }
        if (user1.compareTo(user2) < 0) {
            return user1 + "_" + user2;
        }
        return user2 + "_" + user1;
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public List<User> getAllUsersExcept(String username) {
        return userRepository.findAll().stream()
                .filter(user -> user.getUsername() != null)
                .filter(user -> !user.getUsername().equalsIgnoreCase(username))
                .sorted(Comparator.comparing(User::getFirstName, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
                        .thenComparing(User::getLastName, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
                        .thenComparing(User::getUsername, String.CASE_INSENSITIVE_ORDER))
                .collect(Collectors.toList());
    }

    public boolean userExists(String username) {
        return username != null && userRepository.findByUsernameIgnoreCase(username).isPresent();
    }

    public Optional<User> findUserByUsernameIgnoreCase(String username) {
        if (username == null) {
            return Optional.empty();
        }
        return userRepository.findByUsernameIgnoreCase(username.trim());
    }
}
