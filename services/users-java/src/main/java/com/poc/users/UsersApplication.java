package com.poc.users;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@SpringBootApplication
@RestController
@CrossOrigin(origins = "*")
public class UsersApplication {

    public static void main(String[] args) {
        SpringApplication.run(UsersApplication.class, args);
    }

    @GetMapping("/")
    public List<Map<String, Object>> getUsers() {
        return List.of(
            Map.of("id", 1, "name", "Alice Johnson", "email", "alice@example.com", "role", "admin"),
            Map.of("id", 2, "name", "Bob Smith", "email", "bob@example.com", "role", "user"),
            Map.of("id", 3, "name", "Charlie Brown", "email", "charlie@example.com", "role", "user")
        );
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "healthy", "service", "users-java");
    }
}
