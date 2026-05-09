package com.fakebook.fakebook_backend;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import java.nio.charset.StandardCharsets;
import java.security.Key;

public class JwtUtil {

    private static final Key key = Keys.hmacShaKeyFor(
            "sfghjnkml,.é-rdtfgzhujnkml,é.á-edrtfgzhujikol,é.á-".getBytes(StandardCharsets.UTF_8)
    );

    public static String generateToken(String username) {
        return Jwts.builder()
                .setSubject(username)
                .signWith(key)
                .compact();
    }

    public static String getUsernameFromToken(String token) {
        Claims claims = Jwts.parserBuilder()
                .setSigningKey(key)
                .build()
                .parseClaimsJws(token)
                .getBody();

        return claims.getSubject();
    }

}