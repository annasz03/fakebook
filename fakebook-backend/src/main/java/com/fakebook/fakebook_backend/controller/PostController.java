package com.fakebook.fakebook_backend.controller;

import com.fakebook.fakebook_backend.model.Post;
import com.fakebook.fakebook_backend.repository.PostRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/posts")
@CrossOrigin(origins = "http://localhost:5173")
public class PostController {

    private final PostRepository postRepository;

    public PostController(PostRepository postRepository) {
        this.postRepository = postRepository;
    }

    @PostMapping
    public Post createPost(@RequestBody Post post) {
        System.out.println("POST kérés érkezett: " + post.getText());
        Post saved = postRepository.save(post);
        System.out.println("Mentett post ID: " + saved.getId());
        return saved;
    }

    @GetMapping
    public List<Post> getAllPosts() {
        return postRepository.findAll();
    }
}