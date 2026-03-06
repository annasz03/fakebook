package com.fakebook.fakebook_backend.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import com.fakebook.fakebook_backend.model.Post;

public interface PostRepository extends MongoRepository<Post, String> {
}