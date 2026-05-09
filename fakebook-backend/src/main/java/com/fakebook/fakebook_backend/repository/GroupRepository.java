package com.fakebook.fakebook_backend.repository;

import com.fakebook.fakebook_backend.model.Group;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface GroupRepository extends MongoRepository<Group, String> {
}
