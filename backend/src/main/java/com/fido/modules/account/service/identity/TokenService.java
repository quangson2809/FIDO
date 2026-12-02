package com.fido.modules.account.service.identity;

import com.fido.modules.account.dto.response.AccountDto;
import com.fido.modules.account.dto.response.LoginResponse;
import com.fido.modules.account.dto.response.PasswordResetTokenResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class TokenService {

    private final JwtEncoder encoder;
    private final String issuer;
    private final long ttl;
    private final long resetTokenTtl;
    private final Map<String, PasswordResetToken> resetTokens = new HashMap<>();

    public TokenService(
            JwtEncoder encoder,
            @Value("${app.jwt.issuer}") String issuer,
            @Value("${app.jwt.ttl-seconds}") long ttl,
            @Value("${app.password-reset.ttl-seconds}") long resetTokenTtl) {
        if (ttl <= 0 || resetTokenTtl <= 0) {
            throw new IllegalArgumentException("Thời hạn token phải lớn hơn 0");
        }

        this.encoder = encoder;
        this.issuer = issuer;
        this.ttl = ttl;
        this.resetTokenTtl = resetTokenTtl;
    }

    /**
     * account là tài khoản đã được service xác thực hoặc vừa đăng ký thành công; subject JWT là
     * account.id.
     * issuer và ttl lấy cấu hình máy chủ, ttl tính bằng giây; quyền không được lấy từ dữ liệu client.
     */
    public LoginResponse issue(AccountDto account) {
        return issue(account, 0L);
    }

    public LoginResponse issue(AccountDto account, long authVersion) {
        Instant now = Instant.now();

        var claims =
                JwtClaimsSet.builder()
                        .issuer(issuer)
                        .subject(account.id().toString())
                        .claim("account_version", authVersion)
                        .issuedAt(now)
                        .expiresAt(now.plusSeconds(ttl))
                        .build();

        var header = JwsHeader.with(MacAlgorithm.HS256).build();

        String token = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();

        return new LoginResponse(token, "Bearer", ttl, account);
    }

    public PasswordResetTokenResponse issuePasswordResetToken(long accountId) {
        String token = UUID.randomUUID().toString();

        Instant expiresAt = Instant.now().plusSeconds(resetTokenTtl);

        resetTokens.put(token, new PasswordResetToken(accountId, expiresAt));

        return new PasswordResetTokenResponse(token, resetTokenTtl);
    }

    public long requirePasswordResetAccountId(String token) {
        PasswordResetToken resetToken = resetTokens.get(token);
        if (resetToken == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "PASSWORD_RESET_TOKEN_INVALID");
        }
        if (!resetToken.expiresAt().isAfter(Instant.now())) {
            resetTokens.remove(token);
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "PASSWORD_RESET_TOKEN_EXPIRED");
        }
        return resetToken.accountId();
    }

    public void removePasswordResetToken(String token) {
        resetTokens.remove(token);
    }

    private record PasswordResetToken(long accountId, Instant expiresAt) {}
}
