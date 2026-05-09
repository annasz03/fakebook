package com.fakebook.fakebook_backend.repository;

import com.fakebook.fakebook_backend.model.ChatMessage;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ChatMessageRepository extends MongoRepository<ChatMessage, String> {
    List<ChatMessage> findByConversationIdOrderByTimestampAsc(String conversationId);
    List<ChatMessage> findBySenderOrReceiver(String sender, String receiver);
}
