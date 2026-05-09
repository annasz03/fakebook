package com.fakebook.fakebook_backend.controller;

import com.fakebook.fakebook_backend.dto.SearchResponse;
import com.fakebook.fakebook_backend.model.Group;
import com.fakebook.fakebook_backend.model.Post;
import com.fakebook.fakebook_backend.model.User;
import com.fakebook.fakebook_backend.repository.GroupRepository;
import com.fakebook.fakebook_backend.repository.PostRepository;
import com.fakebook.fakebook_backend.repository.UserRepository;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@RestController
@RequestMapping("/search")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", allowCredentials = "true")
public class SearchController {

    private final UserRepository userRepository;
    private final GroupRepository groupRepository;
    private final PostRepository postRepository;

    public SearchController(UserRepository userRepository, GroupRepository groupRepository, PostRepository postRepository) {
        this.userRepository = userRepository;
        this.groupRepository = groupRepository;
        this.postRepository = postRepository;
    }

    @GetMapping
    public SearchResponse search(@RequestParam("q") String query) {
        String q = normalize(query);
        SearchResponse response = new SearchResponse();
        if (q.length() < 2) {
            return response;
        }

        List<User> users = userRepository.findAll().stream()
                .filter(u -> contains(u.getUsername(), q)
                        || contains(u.getFirstName(), q)
                        || contains(u.getLastName(), q))
                .sorted(Comparator.comparing(User::getUsername, Comparator.nullsLast(String::compareToIgnoreCase)))
                .limit(6)
                .toList();
        response.setUsers(users.stream().map(this::toUserItem).toList());

        List<Group> groups = groupRepository.findAll().stream()
                .filter(g -> contains(g.getName(), q) || contains(g.getDescription(), q))
                .sorted(Comparator.comparing(Group::getName, Comparator.nullsLast(String::compareToIgnoreCase)))
                .limit(6)
                .toList();
        response.setGroups(groups.stream().map(this::toGroupItem).toList());

        List<Post> posts = postRepository.findByGroupIdIsNull().stream()
                .filter(p -> contains(resolveSearchableText(p), q) || contains(p.getUsername(), q))
                .sorted((a, b) -> {
                    if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
                    return b.getCreatedAt().compareTo(a.getCreatedAt());
                })
                .limit(8)
                .toList();
        response.setPosts(posts.stream().map(this::toPostItem).toList());

        return response;
    }

    private SearchResponse.UserSearchItem toUserItem(User user) {
        SearchResponse.UserSearchItem item = new SearchResponse.UserSearchItem();
        item.setId(user.getId());
        item.setUsername(user.getUsername());
        String fullName = (safe(user.getFirstName()) + " " + safe(user.getLastName())).trim();
        item.setDisplayName(fullName.isBlank() ? user.getUsername() : fullName);
        item.setProfilePictureUrl(user.getProfilePictureUrl());
        return item;
    }

    private SearchResponse.GroupSearchItem toGroupItem(Group group) {
        SearchResponse.GroupSearchItem item = new SearchResponse.GroupSearchItem();
        item.setId(group.getId());
        item.setName(group.getName());
        item.setDescription(group.getDescription());
        item.setMemberCount(group.getMembers() != null ? group.getMembers().size() : 0);
        return item;
    }

    private SearchResponse.PostSearchItem toPostItem(Post post) {
        SearchResponse.PostSearchItem item = new SearchResponse.PostSearchItem();
        item.setId(post.getId());
        item.setUsername(post.getUsername());
        item.setTextPreview(trimPreview(resolveSearchableText(post)));
        Optional<User> author = userRepository.findByUsernameIgnoreCase(post.getUsername());
        author.ifPresent(user -> item.setProfilePictureUrl(user.getProfilePictureUrl()));
        return item;
    }

    private String resolveSearchableText(Post post) {
        if (post.getText() != null && !post.getText().isBlank()) {
            return post.getText();
        }
        if (post.getOriginalPostId() != null && !post.getOriginalPostId().isBlank()) {
            return postRepository.findById(post.getOriginalPostId())
                    .map(Post::getText)
                    .orElse("");
        }
        return "";
    }

    private String trimPreview(String text) {
        String t = safe(text).trim();
        if (t.length() <= 100) return t;
        return t.substring(0, 100).trim() + "...";
    }

    private boolean contains(String source, String q) {
        return normalize(source).contains(q);
    }

    private String normalize(String s) {
        return safe(s).toLowerCase(Locale.ROOT).trim();
    }

    private String safe(String s) {
        return s == null ? "" : s;
    }
}
