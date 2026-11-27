package com.kalasetu.backend.security;

import com.kalasetu.backend.entity.Role;
import com.kalasetu.backend.entity.User;
import com.kalasetu.backend.exception.UnauthorizedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class JwtService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final Base64.Encoder BASE64_URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder BASE64_URL_DECODER = Base64.getUrlDecoder();
    private static final Pattern STRING_CLAIM = Pattern.compile("\"([^\"]+)\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
    private static final Pattern NUMBER_CLAIM = Pattern.compile("\"([^\"]+)\"\\s*:\\s*(-?\\d+)");

    private final byte[] secretBytes;
    private final long expirationSeconds;

    public JwtService(
            @Value("${kalasetu.jwt.secret:kalasetu-dev-secret-key-change-in-production-2026}") String secret,
            @Value("${kalasetu.jwt.expiration-seconds:86400}") long expirationSeconds) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.expirationSeconds = expirationSeconds;
    }

    public String generateToken(User user) {
        long now = Instant.now().getEpochSecond();
        long exp = now + expirationSeconds;

        String headerJson = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
        String payloadJson = "{"
                + "\"sub\":" + user.getId() + ","
                + "\"email\":\"" + escapeJson(user.getEmail()) + "\","
                + "\"name\":\"" + escapeJson(user.getName()) + "\","
                + "\"role\":\"" + user.getRole().name() + "\","
                + "\"iat\":" + now + ","
                + "\"exp\":" + exp
                + "}";

        String header = BASE64_URL_ENCODER.encodeToString(headerJson.getBytes(StandardCharsets.UTF_8));
        String payload = BASE64_URL_ENCODER.encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        String signingInput = header + "." + payload;
        String signature = sign(signingInput);

        return signingInput + "." + signature;
    }

    public AuthenticatedUser parseAndValidate(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Missing authentication token");
        }

        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new UnauthorizedException("Invalid authentication token");
        }

        String signingInput = parts[0] + "." + parts[1];
        String expectedSignature = sign(signingInput);

        if (!MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                parts[2].getBytes(StandardCharsets.UTF_8))) {
            throw new UnauthorizedException("Invalid token signature");
        }

        String payloadJson;
        try {
            payloadJson = new String(BASE64_URL_DECODER.decode(parts[1]), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            throw new UnauthorizedException("Malformed authentication token");
        }

        Map<String, String> stringClaims = extractStringClaims(payloadJson);
        Map<String, Long> numberClaims = extractNumberClaims(payloadJson);

        Long exp = numberClaims.get("exp");
        Long sub = numberClaims.get("sub");
        String email = stringClaims.get("email");
        String name = stringClaims.get("name");
        String roleStr = stringClaims.get("role");

        if (exp == null || sub == null || email == null || name == null || roleStr == null) {
            throw new UnauthorizedException("Incomplete authentication token");
        }

        if (Instant.now().getEpochSecond() >= exp) {
            throw new UnauthorizedException("Authentication token has expired");
        }

        try {
            return new AuthenticatedUser(sub, email, name, Role.valueOf(roleStr));
        } catch (IllegalArgumentException ex) {
            throw new UnauthorizedException("Invalid role in authentication token");
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALGORITHM));
            byte[] signatureBytes = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return BASE64_URL_ENCODER.encodeToString(signatureBytes);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to sign JWT", ex);
        }
    }

    private Map<String, String> extractStringClaims(String json) {
        Map<String, String> claims = new LinkedHashMap<>();
        Matcher matcher = STRING_CLAIM.matcher(json);
        while (matcher.find()) {
            claims.put(matcher.group(1), unescapeJson(matcher.group(2)));
        }
        return claims;
    }

    private Map<String, Long> extractNumberClaims(String json) {
        Map<String, Long> claims = new LinkedHashMap<>();
        Matcher matcher = NUMBER_CLAIM.matcher(json);
        while (matcher.find()) {
            claims.put(matcher.group(1), Long.parseLong(matcher.group(2)));
        }
        return claims;
    }

    private String escapeJson(String value) {
        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    private String unescapeJson(String value) {
        return value
                .replace("\\\"", "\"")
                .replace("\\n", "\n")
                .replace("\\r", "\r")
                .replace("\\t", "\t")
                .replace("\\\\", "\\");
    }
}
