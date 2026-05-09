package com.fakebook.fakebook_backend.controller;

import com.fakebook.fakebook_backend.JwtUtil;
import com.fakebook.fakebook_backend.model.Group;
import com.fakebook.fakebook_backend.repository.GroupRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/groups")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", allowCredentials = "true")
public class GroupController {

    private final GroupRepository groupRepository;

    public GroupController(GroupRepository groupRepository) {
        this.groupRepository = groupRepository;
    }

    @PostMapping
    public Group createGroup(@RequestHeader("Authorization") String authorizationHeader, @RequestBody Group group) {
        String username = JwtUtil.getUsernameFromToken(authorizationHeader.substring(7));
        group.setCreatedBy(username);
        if (group.getMembers() == null) {
            group.setMembers(new ArrayList<>());
        }
        if (!group.getMembers().contains(username)) {
            group.getMembers().add(username);
        }
        return groupRepository.save(group);
    }

    @GetMapping
    public List<Group> getAllGroups() {
        return groupRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Group> getGroupById(@PathVariable String id) {
        Optional<Group> optionalGroup = groupRepository.findById(id);
        return optionalGroup.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/join")
    public ResponseEntity<Group> joinGroup(@PathVariable String id, @RequestHeader("Authorization") String authorizationHeader) {
        String username = JwtUtil.getUsernameFromToken(authorizationHeader.substring(7));
        Optional<Group> optionalGroup = groupRepository.findById(id);
        if (optionalGroup.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Group group = optionalGroup.get();
        if (group.getMembers() == null) {
            group.setMembers(new ArrayList<>());
        }
        if (!group.getMembers().contains(username)) {
            group.getMembers().add(username);
            groupRepository.save(group);
        }
        return ResponseEntity.ok(group);
    }
}
