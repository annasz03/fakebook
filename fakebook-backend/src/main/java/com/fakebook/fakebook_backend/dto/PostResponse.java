package com.fakebook.fakebook_backend.dto;

import com.fakebook.fakebook_backend.model.Comment;

import java.util.ArrayList;
import java.util.List;

public class PostResponse {
    private String id;
    private String username;
    private String text;
    private String createdAt;
    private String imageBase64;
    private String videoBase64;
    private String groupId;
    private String originalPostId;
    /** A beágyazott eredeti (gyökér) poszt — csak újraosztásnál */
    private PostResponse sharedOriginal;
    private int like;
    private int shares;
    private List<Comment> comments;
    private List<String> likedBy = new ArrayList<>();
    private String profilePictureUrl;

    // Getters and setters

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(String createdAt) {
        this.createdAt = createdAt;
    }

    public String getImageBase64() {
        return imageBase64;
    }

    public void setImageBase64(String imageBase64) {
        this.imageBase64 = imageBase64;
    }

    public String getGroupId() {
        return groupId;
    }

    public String getVideoBase64() {
        return videoBase64;
    }

    public void setVideoBase64(String videoBase64) {
        this.videoBase64 = videoBase64;
    }

    public void setGroupId(String groupId) {
        this.groupId = groupId;
    }

    public String getOriginalPostId() {
        return originalPostId;
    }

    public void setOriginalPostId(String originalPostId) {
        this.originalPostId = originalPostId;
    }

    public PostResponse getSharedOriginal() {
        return sharedOriginal;
    }

    public void setSharedOriginal(PostResponse sharedOriginal) {
        this.sharedOriginal = sharedOriginal;
    }

    public List<String> getLikedBy() {
        return likedBy;
    }

    public void setLikedBy(List<String> likedBy) {
        this.likedBy = likedBy != null ? likedBy : new ArrayList<>();
    }

    public int getLike() {
        return like;
    }

    public void setLike(int like) {
        this.like = like;
    }

    public int getShares() {
        return shares;
    }

    public void setShares(int shares) {
        this.shares = shares;
    }

    public List<Comment> getComments() {
        return comments;
    }

    public void setComments(List<Comment> comments) {
        this.comments = comments;
    }

    public String getProfilePictureUrl() {
        return profilePictureUrl;
    }

    public void setProfilePictureUrl(String profilePictureUrl) {
        this.profilePictureUrl = profilePictureUrl;
    }
}