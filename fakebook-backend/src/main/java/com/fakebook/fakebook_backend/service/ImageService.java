package com.fakebook.fakebook_backend.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Service
public class ImageService {

    private final String uploadDir = "uploads/";

    public String uploadImage(MultipartFile file, String username) throws IOException {
        if (file.isEmpty()) {
            return null;
        }
        String originalFilename = file.getOriginalFilename();
        String extension = originalFilename.substring(originalFilename.lastIndexOf("."));
        String filename = username + "_" + System.currentTimeMillis() + extension;
        Path path = Paths.get(uploadDir + filename);
        Files.createDirectories(path.getParent());
        Files.write(path, file.getBytes());
        return "/uploads/" + filename;
    }

    public void deleteImage(String url) {
        if (url != null && url.startsWith("/uploads/")) {
            String filename = url.substring(9); // /uploads/ után
            Path path = Paths.get(uploadDir + filename);
            try {
                Files.deleteIfExists(path);
            } catch (IOException e) {
                // Log error
                System.err.println("Failed to delete image: " + path);
            }
        }
    }
}