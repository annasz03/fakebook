package com.fakebook.fakebook_backend.repository;

import com.fakebook.fakebook_backend.model.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends MongoRepository<Notification, String> {
    List<Notification> findByReceiverOrderByCreatedAtDesc(String receiver);
    List<Notification> findByReceiverAndReadOrderByCreatedAtDesc(String receiver, boolean read);
    long countByReceiverAndRead(String receiver, boolean read);
}
