package com.fakebook.fakebook_backend.controller;

import com.fakebook.fakebook_backend.JwtUtil;
import com.fakebook.fakebook_backend.model.Notification;
import com.fakebook.fakebook_backend.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/notifications")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", allowCredentials = "true")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<List<Notification>> getNotifications(@RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        List<Notification> notifications = notificationService.getNotificationsForUser(username);
        return ResponseEntity.ok(notifications);
    }

    @GetMapping("/unread")
    public ResponseEntity<List<Notification>> getUnreadNotifications(@RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        List<Notification> notifications = notificationService.getUnreadNotifications(username);
        return ResponseEntity.ok(notifications);
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Long> getUnreadCount(@RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        long count = notificationService.getUnreadCount(username);
        return ResponseEntity.ok(count);
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<String> markAsRead(
            @PathVariable String id,
            @RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        if (!notificationService.markAsRead(id, username)) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok("Notification marked as read");
    }

    @PostMapping("/mark-all-read")
    public ResponseEntity<String> markAllAsRead(@RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        notificationService.markAllAsRead(username);
        return ResponseEntity.ok("All notifications marked as read");
    }
}
