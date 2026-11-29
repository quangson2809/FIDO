package com.fido.config.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

@Configuration
public class JwtConfig {
    // Dấu băm nhận diện khóa dev từng công khai để từ chối dùng lại; đây không phải khóa ký.
    private static final String REVOKED_PUBLIC_KEY_SHA256 =
            "565d07b454cc4bfebf2ac2d045ba9b49284c27af61af3138d9228e6290fe4dd8";

    /**
     * secret lấy từ JWT_SECRET_BASE64 qua cấu hình; giải mã và kiểm tra độ dài trước khi tạo khóa
     * HS256.
     * Từ chối khóa dev từng công khai để cấu hình nhầm không biến thành khóa ký đang dùng.
     */
    @Bean
    SecretKey jwtKey(@Value("${app.jwt.secret-base64}") String secret) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("Cần cấu hình JWT_SECRET_BASE64");
        }

        byte[] bytes;

        try {
            bytes = Base64.getDecoder().decode(secret);
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException("Khóa JWT phải được mã hóa Base64");
        }

        if (bytes.length < 32) {
            throw new IllegalStateException("Khóa JWT phải có ít nhất 256 bit");
        }

        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(bytes);
            if (HexFormat.of().formatHex(digest).equals(REVOKED_PUBLIC_KEY_SHA256)) {
                throw new IllegalStateException(
                        "Khóa JWT phát triển đã công khai không được phép dùng");
            }
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("Cần SHA-256 để kiểm tra khóa ký JWT", ex);
        }

        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKey key) {
        return NimbusJwtEncoder.withSecretKey(key).algorithm(MacAlgorithm.HS256).build();
    }

    @Bean
    JwtDecoder jwtDecoder(SecretKey key, @Value("${app.jwt.issuer}") String issuer) {
        NimbusJwtDecoder decoder =
                NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();

        OAuth2TokenValidator<Jwt> claims =
                jwt -> {
                    try {
                        boolean validSubject = Long.parseLong(jwt.getSubject()) > 0;
                        boolean hasIssuedAt = jwt.getIssuedAt() != null;
                        boolean hasExpiresAt = jwt.getExpiresAt() != null;

                        boolean validTimeline =
                                hasIssuedAt
                                        && hasExpiresAt
                                        && jwt.getExpiresAt().isAfter(jwt.getIssuedAt())
                                        && !jwt.getIssuedAt().isAfter(Instant.now());

                        if (validSubject && validTimeline) {
                            return OAuth2TokenValidatorResult.success();
                        }
                    } catch (RuntimeException ignored) {
                        // Subject hoặc claim sai định dạng cùng bị từ chối như token không hợp lệ ở
                        // bước dưới.
                    }

                    return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
                };

        decoder.setJwtValidator(
                new DelegatingOAuth2TokenValidator<>(
                        JwtValidators.createDefaultWithIssuer(issuer), claims));

        return decoder;
    }
}
