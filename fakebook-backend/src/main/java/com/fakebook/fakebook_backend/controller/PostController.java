package com.fakebook.fakebook_backend.controller;

import com.fakebook.fakebook_backend.JwtUtil;
import com.fakebook.fakebook_backend.dto.PostResponse;
import com.fakebook.fakebook_backend.model.Comment;
import com.fakebook.fakebook_backend.model.Post;
import com.fakebook.fakebook_backend.model.User;
import com.fakebook.fakebook_backend.repository.PostRepository;
import com.fakebook.fakebook_backend.repository.UserRepository;
import com.fakebook.fakebook_backend.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/posts")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", allowCredentials = "true")
public class PostController {

    private static final DateTimeFormatter ISO_FMT = DateTimeFormatter.ISO_OFFSET_DATE_TIME;

    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public PostController(PostRepository postRepository, UserRepository userRepository, NotificationService notificationService) {
        this.postRepository = postRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @PostMapping
    public PostResponse createPost(@RequestHeader("Authorization") String token, @RequestBody Post post) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        post.setUsername(username);
        post.setOriginalPostId(null);
        if (post.getCreatedAt() == null) {
            post.setCreatedAt(new Date());
        }
        normalizeMedia(post);
        Post saved = postRepository.save(post);
        return toPostResponse(saved, true);
    }

    @GetMapping
    public List<PostResponse> getAllPosts() {
        List<Post> posts = new ArrayList<>(postRepository.findByGroupIdIsNull());
        posts.sort(byNewestFirst());
        return posts.stream().map(p -> toPostResponse(p, true)).toList();
    }

    @GetMapping(params = "groupId")
    public List<PostResponse> getPostsByGroup(@RequestParam String groupId) {
        List<Post> posts = new ArrayList<>(postRepository.findByGroupId(groupId));
        posts.sort(byNewestFirst());
        return posts.stream().map(p -> toPostResponse(p, true)).toList();
    }

    @GetMapping(params = "username")
    public List<PostResponse> getPostsByUsername(@RequestParam String username) {
        List<Post> posts = new ArrayList<>(postRepository.findByUsernameIgnoreCase(username));
        posts.removeIf(p -> p.getGroupId() != null);
        posts.sort(byNewestFirst());
        return posts.stream().map(p -> toPostResponse(p, true)).toList();
    }

    @PostMapping("/{id}/like")
    public PostResponse likePost(@PathVariable String id, @RequestHeader("Authorization") String token) {
        String liker = JwtUtil.getUsernameFromToken(token.substring(7));

        Post post = postRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Post not found"));

        List<String> likedBy = post.getLikedBy();
        if (likedBy == null) {
            likedBy = new ArrayList<>();
            post.setLikedBy(likedBy);
        }

        Post targetForNotification = post;
        if (!likedBy.contains(liker)) {
            post.setLike(post.getLike() + 1);
            likedBy.add(liker);
            notificationService.createNotification("LIKE", liker, targetForNotification.getUsername(), targetForNotification.getId(), "POST", targetForNotification.getGroupId());
        } else {
            post.setLike(Math.max(0, post.getLike() - 1));
            likedBy.remove(liker);
        }
        post = postRepository.save(post);

        return toPostResponse(post, true);
    }

    @PostMapping("/{id}/share")
    public PostResponse sharePost(@PathVariable String id, @RequestHeader("Authorization") String token) {
        String sharer = JwtUtil.getUsernameFromToken(token.substring(7));
        Post target = postRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Post not found"));

        Post root = resolveRootOriginal(target);
        root.setShares(root.getShares() + 1);
        postRepository.save(root);

        Post reshare = new Post();
        reshare.setUsername(sharer);
        reshare.setOriginalPostId(target.getId());
        reshare.setText("");
        reshare.setImageBase64("");
        reshare.setComments(new ArrayList<>());
        reshare.setLikedBy(new ArrayList<>());
        reshare.setLike(0);
        reshare.setComment(0);
        reshare.setShares(0);
        reshare.setGroupId(null);
        reshare.setCreatedAt(new Date());

        Post saved = postRepository.save(reshare);

        notificationService.createNotification(
                "SHARE",
                sharer,
                root.getUsername(),
                root.getId(),
                "POST",
                root.getGroupId()
        );

        return toPostResponse(saved, true);
    }

    @PutMapping("/{id}")
    public PostResponse updatePost(@PathVariable String id, @RequestBody Post updatedPost, @RequestHeader("Authorization") String token) {
        String currentUsername = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> currentUserOpt = userRepository.findByUsername(currentUsername);
        if (currentUserOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found");
        }

        Post existing = postRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
        User currentUser = currentUserOpt.get();
        if (!existing.getUsername().equalsIgnoreCase(currentUsername) && !currentUser.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Nem jogosult a poszt módosítására");
        }

        if (updatedPost.getText() != null) {
            existing.setText(updatedPost.getText());
        }
        if (updatedPost.getImageBase64() != null) {
            existing.setImageBase64(updatedPost.getImageBase64());
            if (!updatedPost.getImageBase64().isBlank()) {
                existing.setVideoBase64("");
            }
        }
        if (updatedPost.getVideoBase64() != null) {
            existing.setVideoBase64(updatedPost.getVideoBase64());
            if (!updatedPost.getVideoBase64().isBlank()) {
                existing.setImageBase64("");
            }
        }

        normalizeMedia(existing);
        Post saved = postRepository.save(existing);
        return toPostResponse(saved, true);
    }

    @DeleteMapping("/{id}")
    public String deletePost(@PathVariable String id, @RequestHeader("Authorization") String token) {
        String currentUsername = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> currentUserOpt = userRepository.findByUsername(currentUsername);
        if (currentUserOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found");
        }

        Post existing = postRepository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
        User currentUser = currentUserOpt.get();
        if (!existing.getUsername().equalsIgnoreCase(currentUsername) && !currentUser.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Nem jogosult a poszt törlésére");
        }

        postRepository.delete(existing);
        return "deleted";
    }

    @PostMapping("/{id}/comment")
    public PostResponse addComment(@PathVariable String id, @RequestBody Comment comment, @RequestHeader(value = "Authorization", required = false) String authHeader) {
        String commenter = comment.getUsername();
        if (authHeader != null && authHeader.startsWith("Bearer ") && authHeader.length() > 7) {
            commenter = JwtUtil.getUsernameFromToken(authHeader.substring(7));
            comment.setUsername(commenter);
        }

        Post post = postRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Post not found"));

        comment.setId(UUID.randomUUID().toString());
        comment.setCreatedAt(System.currentTimeMillis());
        comment.setLike(0);
        comment.setLikedBy(new ArrayList<>());

        Optional<User> userOpt = userRepository.findByUsernameIgnoreCase(comment.getUsername());
        userOpt.ifPresent(user -> comment.setProfilePictureUrl(user.getProfilePictureUrl()));

        if (post.getComments() == null) {
            post.setComments(new ArrayList<>());
        }
        post.getComments().add(comment);
        post.setComment(post.getComments().size());

        notificationService.createNotification(
                "COMMENT",
                comment.getUsername(),
                post.getUsername(),
                post.getId(),
                "POST",
                post.getGroupId()
        );

        post = postRepository.save(post);
        return toPostResponse(post, true);
    }

    @PostMapping("/{postId}/comment/{commentId}/like")
    public PostResponse likeComment(
            @PathVariable String postId,
            @PathVariable String commentId,
            @RequestHeader("Authorization") String token
    ) {
        String liker = JwtUtil.getUsernameFromToken(token.substring(7));
        Post post = postRepository.findById(postId).orElseThrow(() -> new IllegalArgumentException("Post not found"));

        if (post.getComments() == null) {
            throw new IllegalArgumentException("Comment not found");
        }

        Comment comment = post.getComments().stream()
                .filter(c -> commentId.equals(c.getId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Comment not found"));

        if (comment.getLikedBy() == null) {
            comment.setLikedBy(new ArrayList<>());
        }

        if (comment.getLikedBy().contains(liker)) {
            comment.setLike(Math.max(0, comment.getLike() - 1));
            comment.getLikedBy().remove(liker);
        } else {
            comment.setLike(comment.getLike() + 1);
            comment.getLikedBy().add(liker);
            notificationService.createNotification(
                    "LIKE",
                    liker,
                    comment.getUsername(),
                    post.getId(),
                    "POST",
                    post.getGroupId()
            );
        }

        post = postRepository.save(post);
        return toPostResponse(post, true);
    }

    private Comparator<Post> byNewestFirst() {
        return (a, b) -> {
            Date da = a.getCreatedAt();
            Date db = b.getCreatedAt();
            if (da == null && db == null) {
                return Optional.ofNullable(b.getId()).orElse("").compareTo(Optional.ofNullable(a.getId()).orElse(""));
            }
            if (da == null) {
                return 1;
            }
            if (db == null) {
                return -1;
            }
            int cmp = db.compareTo(da);
            if (cmp != 0) {
                return cmp;
            }
            return Optional.ofNullable(b.getId()).orElse("").compareTo(Optional.ofNullable(a.getId()).orElse(""));
        };
    }

    /**
     * A lánc legalsó, „saját” tartalmat hordozó poszt (újraosztás-lánc gyökere).
     */
    private Post resolveRootOriginal(Post p) {
        if (p.getOriginalPostId() == null || p.getOriginalPostId().isBlank()) {
            return p;
        }
        return postRepository.findById(p.getOriginalPostId())
                .map(this::resolveRootOriginal)
                .orElse(p);
    }

    private void enrichCommentAvatars(Post post) {
        if (post.getComments() == null) {
            return;
        }
        for (Comment c : post.getComments()) {
            userRepository.findByUsernameIgnoreCase(c.getUsername())
                    .ifPresent(u -> c.setProfilePictureUrl(u.getProfilePictureUrl()));
        }
    }

    private void setCreatedAtField(Post post, PostResponse r) {
        if (post.getCreatedAt() != null) {
            r.setCreatedAt(ISO_FMT.format(post.getCreatedAt().toInstant().atOffset(ZoneOffset.UTC)));
        }
    }

    private PostResponse toPostResponse(Post post, boolean embedShared) {
        enrichCommentAvatars(post);

        PostResponse r = new PostResponse();
        r.setId(post.getId());
        r.setUsername(post.getUsername());
        r.setText(post.getText() != null ? post.getText() : "");
        setCreatedAtField(post, r);
        r.setImageBase64(post.getImageBase64());
        r.setVideoBase64(post.getVideoBase64());
        r.setGroupId(post.getGroupId());
        r.setLike(post.getLike());
        r.setShares(post.getShares());
        r.setComments(post.getComments());

        List<String> lb = post.getLikedBy();
        r.setLikedBy(lb != null ? new ArrayList<>(lb) : new ArrayList<>());

        userRepository.findByUsernameIgnoreCase(post.getUsername())
                .ifPresent(u -> r.setProfilePictureUrl(u.getProfilePictureUrl()));

        if (embedShared && post.getOriginalPostId() != null && !post.getOriginalPostId().isBlank()) {
            r.setOriginalPostId(post.getOriginalPostId());
            postRepository.findById(post.getOriginalPostId()).ifPresent(immediate -> {
                Post root = resolveRootOriginal(immediate);
                if (root != null) {
                    r.setSharedOriginal(toPostResponse(root, false));
                }
            });
        }

        return r;
    }

    private void normalizeMedia(Post post) {
        if (post.getImageBase64() == null) {
            post.setImageBase64("");
        }
        if (post.getVideoBase64() == null) {
            post.setVideoBase64("");
        }

        if (!post.getImageBase64().isBlank() && !post.getVideoBase64().isBlank()) {
            post.setVideoBase64("");
        }
    }
}
