package com.fido.modules.account.service.identity;

import com.fido.modules.account.dto.response.PasswordResetTokenResponse;
import com.fido.modules.account.entity.Account;
import com.fido.modules.account.entity.Otp;
import com.fido.modules.account.repository.AccountRepository;
import com.fido.modules.audit.service.AuditAction;
import com.fido.modules.audit.service.AuditEntityType;
import com.fido.modules.audit.service.AuditWriteEvent;
import com.fido.modules.audit.service.AuditWriteService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;

@Service
public class AccountSecurityService {
    private final AccountRepository accounts;
    private final AuthenticationService authentication;
    private final EmailService mail;
    private final OtpStorageService storage;
    private final TokenService tokens;
    private final AuditWriteService audit;
    private final SecureRandom random = new SecureRandom();

    public AccountSecurityService(
            AccountRepository accounts,
            AuthenticationService authentication,
            EmailService mail,
            OtpStorageService storage,
            TokenService tokens,
            AuditWriteService audit) {
        this.accounts = accounts;
        this.authentication = authentication;
        this.mail = mail;
        this.storage = storage;
        this.tokens = tokens;
        this.audit = audit;
    }

    @Transactional
    public void sendOtp(String email) {
        email = normalizeEmail(email);

        Account account = requireEmailAccount(email);

        String code = String.format(Locale.ROOT, "%06d", random.nextInt(1_000_000));

        // Chỉ thay mã đang lưu khi gửi email thành công.
        mail.sendOtp(email, code);
        storage.storeOtp(
                new Otp(account.getAccountId(), email, code, Instant.now().plusSeconds(120)));
    }

    public PasswordResetTokenResponse verifyOtp(String email, String code) {
        String normalized = normalizeEmail(email);

        Account account = requireEmailAccount(normalized);

        Otp otp = requireOtp(account, normalized, code);

        if (!storage.removeOtp(normalized, otp)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "OTP_INVALID");
        }

        return tokens.issuePasswordResetToken(account.getAccountId());
    }

    @Transactional
    public void resetPassword(
            String resetToken, String password, String confirmPassword, boolean authenticated) {

        long accountId = tokens.requirePasswordResetAccountId(resetToken);
        Account account = requireActiveAccount(accountId);

        String hash = requirePasswordHash(password, confirmPassword);
        replacePassword(account, hash, authenticated);
        tokens.removePasswordResetToken(resetToken);
    }

    @Transactional
    public void changePassword(long actor, String code, String password, String confirmPassword) {
        Account account = requireActiveAccount(actor);

        String email = normalizeEmail(account.getEmail());

        Otp otp = requireOtp(account, email, code);

        String hash = requirePasswordHash(password, confirmPassword);

        replacePassword(account, hash, true);

        storage.removeOtp(email, otp);
    }

    private String requirePasswordHash(String password, String confirmPassword) {
        if (password == null || !password.equals(confirmPassword)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PASSWORDS_DO_NOT_MATCH");
        }
        return authentication.hashPassword(password);
    }

    private void replacePassword(Account account, String hash, boolean authenticated) {
        account.setPasswordHash(hash);

        account.revokeAccessTokens();

        accounts.save(account);

        var event =
                AuditWriteEvent.of(
                        AuditAction.ACCOUNT_PASSWORD_RESET,
                        AuditEntityType.ACCOUNT,
                        Long.toString(account.getAccountId()));

        if (authenticated) {
            audit.record(event);
        } else {
            audit.recordSystemEvent(event);
        }
    }

    private Otp requireOtp(Account account, String email, String code) {
        Otp otp = storage.getOtp(email);
        if (otp == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "OTP_MISSING");
        }
        if (otp.isExpired(Instant.now())) {
            storage.removeOtp(email, otp);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "OTP_EXPIRED");
        }
        if (otp.getAccountId() != account.getAccountId() || !otp.getCode().equals(code)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "OTP_INVALID");
        }
        return otp;
    }

    private Account requireEmailAccount(String email) {
        var matches =
                accounts.findTop2ByEmailIgnoreCaseAndStatusAndDeletedAtIsNull(email, "ACTIVE");
        if (matches.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "RECOVERY_ACCOUNT_NOT_FOUND");
        }
        if (matches.size() > 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "RECOVERY_EMAIL_AMBIGUOUS");
        }
        return matches.get(0);
    }

    private Account requireActiveAccount(long id) {
        return accounts.findById(id)
                .filter(Account::isEnabled)
                .orElseThrow(
                        () ->
                                new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST, "RECOVERY_ACCOUNT_NOT_FOUND"));
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "EMAIL_REQUIRED");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
