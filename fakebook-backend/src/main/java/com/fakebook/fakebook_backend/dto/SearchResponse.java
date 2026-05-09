package com.fakebook.fakebook_backend.dto;

import java.util.ArrayList;
import java.util.List;

public class SearchResponse {
    private List<UserSearchItem> users = new ArrayList<>();
    private List<GroupSearchItem> groups = new ArrayList<>();
    private List<PostSearchItem> posts = new ArrayList<>();

    public List<UserSearchItem> getUsers() {
        return users;
    }

    public void setUsers(List<UserSearchItem> users) {
        this.users = users;
    }

    public List<GroupSearchItem> getGroups() {
        return groups;
    }

    public void setGroups(List<GroupSearchItem> groups) {
        this.groups = groups;
    }

    public List<PostSearchItem> getPosts() {
        return posts;
    }

    public void setPosts(List<PostSearchItem> posts) {
        this.posts = posts;
    }

    public static class UserSearchItem {
        private String id;
        private String username;
        private String displayName;
        private String profilePictureUrl;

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

        public String getDisplayName() {
            return displayName;
        }

        public void setDisplayName(String displayName) {
            this.displayName = displayName;
        }

        public String getProfilePictureUrl() {
            return profilePictureUrl;
        }

        public void setProfilePictureUrl(String profilePictureUrl) {
            this.profilePictureUrl = profilePictureUrl;
        }
    }

    public static class GroupSearchItem {
        private String id;
        private String name;
        private String description;
        private int memberCount;

        public String getId() {
            return id;
        }

        public void setId(String id) {
            this.id = id;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public int getMemberCount() {
            return memberCount;
        }

        public void setMemberCount(int memberCount) {
            this.memberCount = memberCount;
        }
    }

    public static class PostSearchItem {
        private String id;
        private String username;
        private String textPreview;
        private String profilePictureUrl;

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

        public String getTextPreview() {
            return textPreview;
        }

        public void setTextPreview(String textPreview) {
            this.textPreview = textPreview;
        }

        public String getProfilePictureUrl() {
            return profilePictureUrl;
        }

        public void setProfilePictureUrl(String profilePictureUrl) {
            this.profilePictureUrl = profilePictureUrl;
        }
    }
}
