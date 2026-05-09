package com.fakebook.fakebook_backend.controller;

import com.fakebook.fakebook_backend.JwtUtil;
import com.fakebook.fakebook_backend.dto.FriendRequest;
import com.fakebook.fakebook_backend.dto.PostResponse;
import com.fakebook.fakebook_backend.model.Comment;
import com.fakebook.fakebook_backend.model.Post;
import com.fakebook.fakebook_backend.model.User;
import com.fakebook.fakebook_backend.repository.PostRepository;
import com.fakebook.fakebook_backend.repository.UserRepository;
import com.fakebook.fakebook_backend.service.ImageService;
import com.fakebook.fakebook_backend.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/users")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", allowCredentials = "true")
public class UserController {
    private static final DateTimeFormatter ISO_FMT = DateTimeFormatter.ISO_OFFSET_DATE_TIME;
    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final ImageService imageService;
    private final NotificationService notificationService;

    public UserController(UserRepository userRepository, PostRepository postRepository, ImageService imageService, NotificationService notificationService) {
        this.userRepository = userRepository;
        this.postRepository = postRepository;
        this.imageService = imageService;
        this.notificationService = notificationService;
    }

    @GetMapping(params = "username")
    public Optional<User> GetUserDataByUsername(@RequestParam String username){
        return userRepository.findByUsernameIgnoreCase(username);
    }

    @PostMapping("/send-request")
    public String sendFriendRequest(@RequestBody FriendRequest friendRequest) {
        Optional<User> senderOpt = userRepository.findByUsername(friendRequest.getSentBy());
        Optional<User> receiverOpt = userRepository.findByUsername(friendRequest.getRecievedBy());

        if (senderOpt.isPresent() && receiverOpt.isPresent()) {
            User receiver = receiverOpt.get();
            if (receiver.getFriendRequests() == null) {
                receiver.setFriendRequests(new java.util.ArrayList<>());
            }
            if (!receiver.getFriendRequests().contains(friendRequest.getSentBy())) {
                receiver.getFriendRequests().add(friendRequest.getSentBy());
                userRepository.save(receiver);
                
                // Értesítés küldése az ismerősnek jelölésről
                notificationService.createNotification("FRIEND_REQUEST", friendRequest.getSentBy(), friendRequest.getRecievedBy(), friendRequest.getRecievedBy(), "PROFILE");
                
                return "Friend request sent";
            } else {
                return "Friend request already sent";
            }
        }
        return "User not found";
    }

    @PostMapping(value = "/upload-profile-picture", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public String uploadProfilePicture(@RequestParam("file") MultipartFile file, @RequestHeader("Authorization") String token) throws IOException {
        String username = JwtUtil.getUsernameFromToken(token.substring(7)); // Bearer
        Optional<User> optUser = userRepository.findByUsername(username);
        if (optUser.isPresent()) {
            User user = optUser.get();
            if (user.getProfilePictureUrl() != null) {
                imageService.deleteImage(user.getProfilePictureUrl());
            }
            String url = imageService.uploadImage(file, username);
            user.setProfilePictureUrl(url);
            userRepository.save(user);
            return url;
        }
        throw new RuntimeException("User not found");
    }

    @PostMapping(value = "/upload-cover-photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public String uploadCoverPhoto(@RequestParam("file") MultipartFile file, @RequestHeader("Authorization") String token) throws IOException {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> optUser = userRepository.findByUsername(username);
        if (optUser.isPresent()) {
            User user = optUser.get();
            if (user.getCoverImageUrl() != null) {
                imageService.deleteImage(user.getCoverImageUrl());
            }
            String url = imageService.uploadImage(file, username + "_cover");
            user.setCoverImageUrl(url);
            userRepository.save(user);
            return url;
        }
        throw new RuntimeException("User not found");
    }

    @PutMapping("/{username}")
    public User updateUser(@PathVariable String username, @RequestBody User updatedUser, @RequestHeader("Authorization") String token) {
        String currentUsername = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> currentUserOpt = userRepository.findByUsername(currentUsername);
        if (currentUserOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found");
        }

        if (!currentUsername.equalsIgnoreCase(username) && !currentUserOpt.get().isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Nem jogosult a profil módosítására");
        }

        Optional<User> targetUserOpt = userRepository.findByUsernameIgnoreCase(username);
        if (targetUserOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Felhasználó nem található");
        }

        User targetUser = targetUserOpt.get();
        if (updatedUser.getFirstName() != null) {
            targetUser.setFirstName(updatedUser.getFirstName());
        }
        if (updatedUser.getLastName() != null) {
            targetUser.setLastName(updatedUser.getLastName());
        }
        if (updatedUser.getGender() != null) {
            targetUser.setGender(updatedUser.getGender());
        }
        if (updatedUser.getBirth() != null) {
            targetUser.setBirth(updatedUser.getBirth());
        }
        if (updatedUser.getEmail() != null) {
            targetUser.setEmail(updatedUser.getEmail());
        }

        return userRepository.save(targetUser);
    }

    @DeleteMapping("/{username}")
    public String deleteUser(@PathVariable String username, @RequestHeader("Authorization") String token) {
        String currentUsername = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> currentUserOpt = userRepository.findByUsername(currentUsername);
        if (currentUserOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found");
        }

        User currentUser = currentUserOpt.get();
        boolean isOwnProfile = currentUsername.equalsIgnoreCase(username);
        boolean isAdmin = currentUser.isAdmin();
        
        if (!isOwnProfile && !isAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Nem jogosult a felhasználó törlésére");
        }

        Optional<User> targetUserOpt = userRepository.findByUsernameIgnoreCase(username);
        if (targetUserOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Felhasználó nem található");
        }

        User targetUser = targetUserOpt.get();
        postRepository.findByUsernameIgnoreCase(targetUser.getUsername()).forEach(postRepository::delete);
        if (targetUser.getProfilePictureUrl() != null) {
            imageService.deleteImage(targetUser.getProfilePictureUrl());
        }
        userRepository.delete(targetUser);
        return "deleted";
    }

    @GetMapping("/friends")
    public java.util.List<User> getFriends(@RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found");
        }

        User user = userOpt.get();
        java.util.List<String> friendUsernames = user.getFriends();
        if (friendUsernames == null || friendUsernames.isEmpty()) {
            return new java.util.ArrayList<>();
        }

        return userRepository.findByUsernameIn(friendUsernames).stream()
                .filter(u -> u != null)
                .collect(java.util.stream.Collectors.toList());
    }

    @GetMapping("/friend-requests")
    public java.util.List<User> getFriendRequests(@RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found");
        }

        User user = userOpt.get();
        java.util.List<String> requestUsernames = user.getFriendRequests();
        if (requestUsernames == null || requestUsernames.isEmpty()) {
            return new java.util.ArrayList<>();
        }

        return userRepository.findByUsernameIn(requestUsernames).stream()
                .filter(u -> u != null)
                .collect(java.util.stream.Collectors.toList());
    }

    @PostMapping("/accept-friend/{friendUsername}")
    public String acceptFriendRequest(@PathVariable String friendUsername, @RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> userOpt = userRepository.findByUsername(username);
        Optional<User> friendOpt = userRepository.findByUsername(friendUsername);

        if (userOpt.isEmpty() || friendOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }

        User user = userOpt.get();
        User friend = friendOpt.get();

        // Remove from friend requests
        if (user.getFriendRequests() != null) {
            user.getFriendRequests().remove(friendUsername);
        }

        // Add to friends list for both users
        if (user.getFriends() == null) {
            user.setFriends(new java.util.ArrayList<>());
        }
        if (friend.getFriends() == null) {
            friend.setFriends(new java.util.ArrayList<>());
        }

        if (!user.getFriends().contains(friendUsername)) {
            user.getFriends().add(friendUsername);
        }
        if (!friend.getFriends().contains(username)) {
            friend.getFriends().add(username);
        }

        userRepository.save(user);
        userRepository.save(friend);

        // Create notification for friend request acceptance
        notificationService.createNotification("FRIEND_REQUEST_ACCEPTED", username, friendUsername, friendUsername, "PROFILE");

        return "Friend request accepted";
    }

    @PostMapping("/decline-friend/{friendUsername}")
    public String declineFriendRequest(@PathVariable String friendUsername, @RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> userOpt = userRepository.findByUsername(username);

        if (userOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }

        User user = userOpt.get();

        // Remove from friend requests
        if (user.getFriendRequests() != null) {
            user.getFriendRequests().remove(friendUsername);
            userRepository.save(user);
        }

        return "Friend request declined";
    }

    @DeleteMapping("/friends/{friendUsername}")
    public String removeFriend(@PathVariable String friendUsername, @RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> userOpt = userRepository.findByUsername(username);
        Optional<User> friendOpt = userRepository.findByUsername(friendUsername);

        if (userOpt.isEmpty() || friendOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }

        User user = userOpt.get();
        User friend = friendOpt.get();

        // Remove from friends list for both users
        if (user.getFriends() != null) {
            user.getFriends().remove(friendUsername);
        }
        if (friend.getFriends() != null) {
            friend.getFriends().remove(username);
        }

        userRepository.save(user);
        userRepository.save(friend);

        return "Friend removed";
    }

    @PostMapping("/save-post/{postId}")
    public String savePost(@PathVariable String postId, @RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> userOpt = userRepository.findByUsername(username);

        if (userOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }

        // Check if post exists
        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found");
        }

        User user = userOpt.get();
        if (user.getSavedPosts() == null) {
            user.setSavedPosts(new java.util.ArrayList<>());
        }

        if (!user.getSavedPosts().contains(postId)) {
            user.getSavedPosts().add(postId);
            userRepository.save(user);
            return "Post saved";
        } else {
            return "Post already saved";
        }
    }

    @DeleteMapping("/save-post/{postId}")
    public String unsavePost(@PathVariable String postId, @RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> userOpt = userRepository.findByUsername(username);

        if (userOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }

        User user = userOpt.get();
        if (user.getSavedPosts() != null) {
            user.getSavedPosts().remove(postId);
            userRepository.save(user);
        }

        return "Post unsaved";
    }

    @GetMapping("/saved-posts")
    public java.util.List<PostResponse> getSavedPosts(@RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> userOpt = userRepository.findByUsername(username);

        if (userOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found");
        }

        User user = userOpt.get();
        java.util.List<String> savedPostIds = user.getSavedPosts();
        if (savedPostIds == null || savedPostIds.isEmpty()) {
            return new java.util.ArrayList<>();
        }

        return postRepository.findAllById(savedPostIds).stream()
                .filter(p -> p != null)
                .map(this::toPostResponse)
                .sorted(Comparator.comparing(PostResponse::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .collect(Collectors.toList());
    }

    @GetMapping("/birthdays")
    public java.util.List<User> getUpcomingBirthdays(@RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> currentUserOpt = userRepository.findByUsername(username);
        if (currentUserOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found");
        }

        User currentUser = currentUserOpt.get();
        java.util.List<String> friendUsernames = currentUser.getFriends();
        if (friendUsernames == null || friendUsernames.isEmpty()) {
            return new java.util.ArrayList<>();
        }

        java.util.Date today = new java.util.Date();
        java.util.Calendar cal = java.util.Calendar.getInstance();
        cal.setTime(today);
        int currentYear = cal.get(java.util.Calendar.YEAR);
        int currentMonth = cal.get(java.util.Calendar.MONTH);
        int currentDay = cal.get(java.util.Calendar.DAY_OF_MONTH);

        // Get friends with upcoming birthdays in the next 7 days
        return userRepository.findByUsernameIn(friendUsernames).stream()
                .filter(user -> {
                    if (user.getBirth() == null) return false;
                    java.util.Calendar userCal = java.util.Calendar.getInstance();
                    userCal.setTime(user.getBirth());

                    // Set the birth date to this year
                    userCal.set(java.util.Calendar.YEAR, currentYear);

                    // If the birthday has already passed this year, set it to next year
                    if (userCal.get(java.util.Calendar.MONTH) < currentMonth ||
                        (userCal.get(java.util.Calendar.MONTH) == currentMonth &&
                         userCal.get(java.util.Calendar.DAY_OF_MONTH) < currentDay)) {
                        userCal.set(java.util.Calendar.YEAR, currentYear + 1);
                    }

                    // Calculate days until birthday
                    long diffInMillies = userCal.getTimeInMillis() - today.getTime();
                    long diffInDays = diffInMillies / (24 * 60 * 60 * 1000);

                    return diffInDays >= 0 && diffInDays <= 7;
                })
                .sorted((u1, u2) -> {
                    // Sort by upcoming birthday date
                    java.util.Calendar cal1 = java.util.Calendar.getInstance();
                    cal1.setTime(u1.getBirth());
                    cal1.set(java.util.Calendar.YEAR, currentYear);
                    if (cal1.get(java.util.Calendar.MONTH) < currentMonth ||
                        (cal1.get(java.util.Calendar.MONTH) == currentMonth &&
                         cal1.get(java.util.Calendar.DAY_OF_MONTH) < currentDay)) {
                        cal1.set(java.util.Calendar.YEAR, currentYear + 1);
                    }

                    java.util.Calendar cal2 = java.util.Calendar.getInstance();
                    cal2.setTime(u2.getBirth());
                    cal2.set(java.util.Calendar.YEAR, currentYear);
                    if (cal2.get(java.util.Calendar.MONTH) < currentMonth ||
                        (cal2.get(java.util.Calendar.MONTH) == currentMonth &&
                         cal2.get(java.util.Calendar.DAY_OF_MONTH) < currentDay)) {
                        cal2.set(java.util.Calendar.YEAR, currentYear + 1);
                    }

                    return Long.compare(cal1.getTimeInMillis(), cal2.getTimeInMillis());
                })
                .collect(java.util.stream.Collectors.toList());
    }

    private PostResponse toPostResponse(Post post) {
        enrichCommentAvatars(post);

        PostResponse response = new PostResponse();
        response.setId(post.getId());
        response.setUsername(post.getUsername());
        response.setText(post.getText() != null ? post.getText() : "");
        setCreatedAtField(post, response);
        response.setImageBase64(post.getImageBase64());
        response.setVideoBase64(post.getVideoBase64());
        response.setGroupId(post.getGroupId());
        response.setLike(post.getLike());
        response.setShares(post.getShares());
        response.setComments(post.getComments());

        List<String> likedBy = post.getLikedBy();
        response.setLikedBy(likedBy != null ? new ArrayList<>(likedBy) : new ArrayList<>());

        userRepository.findByUsernameIgnoreCase(post.getUsername())
                .ifPresent(u -> response.setProfilePictureUrl(u.getProfilePictureUrl()));

        if (post.getOriginalPostId() != null && !post.getOriginalPostId().isBlank()) {
            response.setOriginalPostId(post.getOriginalPostId());
            postRepository.findById(post.getOriginalPostId()).ifPresent(immediate -> {
                Post root = resolveRootOriginal(immediate);
                if (root != null) {
                    response.setSharedOriginal(toPostResponse(root));
                }
            });
        }

        return response;
    }

    private void enrichCommentAvatars(Post post) {
        if (post.getComments() == null) {
            return;
        }
        for (Comment comment : post.getComments()) {
            userRepository.findByUsernameIgnoreCase(comment.getUsername())
                    .ifPresent(u -> comment.setProfilePictureUrl(u.getProfilePictureUrl()));
        }
    }

    private void setCreatedAtField(Post post, PostResponse response) {
        if (post.getCreatedAt() != null) {
            response.setCreatedAt(ISO_FMT.format(post.getCreatedAt().toInstant().atOffset(ZoneOffset.UTC)));
        }
    }

    private Post resolveRootOriginal(Post post) {
        if (post.getOriginalPostId() == null || post.getOriginalPostId().isBlank()) {
            return post;
        }
        return postRepository.findById(post.getOriginalPostId())
                .map(this::resolveRootOriginal)
                .orElse(post);
    }

    @GetMapping("/friendship-status/{otherUsername}")
    public Map<String, Object> getFriendshipStatus(@PathVariable String otherUsername, @RequestHeader("Authorization") String token) {
        String username = JwtUtil.getUsernameFromToken(token.substring(7));
        Optional<User> userOpt = userRepository.findByUsername(username);
        Optional<User> otherOpt = userRepository.findByUsername(otherUsername);

        if (userOpt.isEmpty() || otherOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }

        User user = userOpt.get();
        User other = otherOpt.get();

        Map<String, Object> status = new HashMap<>();
        status.put("isFriend", user.getFriends() != null && user.getFriends().contains(otherUsername));
        status.put("hasSentRequest", other.getFriendRequests() != null && other.getFriendRequests().contains(username));
        status.put("hasReceivedRequest", user.getFriendRequests() != null && user.getFriendRequests().contains(otherUsername));

        return status;
    }
}
