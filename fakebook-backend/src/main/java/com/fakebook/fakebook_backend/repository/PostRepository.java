package com.fakebook.fakebook_backend.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import com.fakebook.fakebook_backend.model.Post;

import java.util.List;

public interface PostRepository extends MongoRepository<Post, String> {
    List<Post> findByUsername(String username);
    List<Post> findByUsernameIgnoreCase(String username);
    List<Post> findByGroupId(String groupId);
    List<Post> findByGroupIdIsNull();
}
