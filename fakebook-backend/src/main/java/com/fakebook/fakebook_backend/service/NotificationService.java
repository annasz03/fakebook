package com.fakebook.fakebook_backend.service;

import com.fakebook.fakebook_backend.model.Notification;
import com.fakebook.fakebook_backend.model.User;
import com.fakebook.fakebook_backend.repository.NotificationRepository;
import com.fakebook.fakebook_backend.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.Optional;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    public Notification createNotification(String type, String sender, String receiver, String referenceId, String referenceType) {
        return createNotification(type, sender, receiver, referenceId, referenceType, null);
    }

    public Notification createNotification(String type, String sender, String receiver, String referenceId, String referenceType, String groupId) {
        if (sender != null && receiver != null && sender.equals(receiver)) {
            return null;
        }
        Notification notification = new Notification();
        notification.setType(type);
        notification.setSender(sender);
        notification.setReceiver(receiver);
        notification.setReferenceId(referenceId);
        notification.setReferenceType(referenceType);
        notification.setGroupId(groupId);
        notification.setRead(false);
        if (notification.getCreatedAt() == null) {
            notification.setCreatedAt(new Date());
        }

        Optional<User> senderOpt = userRepository.findByUsername(sender);
        if (senderOpt.isPresent()) {
            notification.setSenderProfilePicture(senderOpt.get().getProfilePictureUrl());
        }

        return notificationRepository.save(notification);
    }

    public List<Notification> getNotificationsForUser(String username) {
        return notificationRepository.findByReceiverOrderByCreatedAtDesc(username);
    }

    public List<Notification> getUnreadNotifications(String username) {
        return notificationRepository.findByReceiverAndReadOrderByCreatedAtDesc(username, false);
    }

    public long getUnreadCount(String username) {
        return notificationRepository.countByReceiverAndRead(username, false);
    }

    public boolean markAsRead(String notificationId, String receiverUsername) {
        Optional<Notification> notificationOpt = notificationRepository.findById(notificationId);
        if (notificationOpt.isEmpty()) {
            return false;
        }
        Notification notification = notificationOpt.get();
        if (!receiverUsername.equals(notification.getReceiver())) {
            return false;
        }
        notification.setRead(true);
        notificationRepository.save(notification);
        return true;
    }

    public void markAllAsRead(String username) {
        List<Notification> unreadNotifications = getUnreadNotifications(username);
        unreadNotifications.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unreadNotifications);
    }
}
