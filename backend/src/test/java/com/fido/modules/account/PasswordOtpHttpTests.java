package com.fido.modules.account;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.fido.modules.account.entity.Otp;
import com.fido.modules.account.service.identity.EmailService;
import com.fido.modules.account.service.identity.OtpStorageService;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

class PasswordOtpHttpTests extends AccountHttpSupport {
    @MockitoBean EmailService mail;
    @Autowired OtpStorageService storage;

    record Identity(long id, String phone, String email, String token) {}

    @AfterEach
    void removeRecoveryAudit() {
        for (long id : created) {
            db.update(
                    "DELETE FROM audit_logs WHERE entity_type='ACCOUNT' AND entity_id=?",
                    Long.toString(id));
        }
    }

    @Test
    void publicOtpResetsPasswordOnceAndRevokesExistingJwt() throws Exception {
        var owner = identity();
        String code = issue(owner);
        assertTrue(code.matches("[0-9]{6}"));
        long ttl =
                Duration.between(Instant.now(), storage.getOtp(owner.email()).getExpiresAt())
                        .getSeconds();
        assertTrue(ttl >= 115 && ttl <= 120);
        assertEquals(400, reset(owner, wrong(code), "Changed-password-123").status());
        String token = verifyOtp(owner, code);
        assertNull(storage.getOtp(owner.email()));
        assertEquals(400, reset(owner, code, "Changed-password-123").status());
        assertEquals(200, call("GET", "/api/v1/me", owner.token(), null).status());
        assertEquals(
                204, confirm(token, "Changed-password-123", "Changed-password-123", null).status());
        assertEquals(401, call("GET", "/api/v1/me", owner.token(), null).status());
        assertEquals(
                400, confirm(token, "Second-password-123", "Second-password-123", null).status());
        assertEquals(
                401,
                call(
                                "POST",
                                "/api/v1/auth/login",
                                null,
                                Map.of("phone", owner.phone(), "password", PASSWORD))
                        .status());
        assertEquals(
                200,
                call(
                                "POST",
                                "/api/v1/auth/login",
                                null,
                                Map.of("phone", owner.phone(), "password", "Changed-password-123"))
                        .status());
    }

    @Test
    void sendOtpRequiresJsonBodyInsteadOfQueryFallback() throws Exception {
        var owner = identity();
        assertEquals(
                400,
                call("POST", "/api/v1/email/send-otp?email=" + owner.email(), null, null).status());
        verifyNoInteractions(mail);
        assertTrue(issue(owner).matches("[0-9]{6}"));
    }

    @Test
    void publicRecoveryAlsoWorksWhenCallerHasAValidJwt() throws Exception {
        var owner = identity();
        var caller = identity();
        String token = verifyOtp(owner, issue(owner));
        assertEquals(
                204,
                confirm(token, "Changed-password-123", "Changed-password-123", caller.token())
                        .status());
        assertEquals(200, call("GET", "/api/v1/me", caller.token(), null).status());
        assertEquals(
                1,
                db.queryForObject(
                        "SELECT COUNT(*) FROM audit_logs WHERE action='ACCOUNT_PASSWORD_RESET' AND entity_id=? AND actor_account_id=?",
                        Integer.class,
                        Long.toString(owner.id()),
                        caller.id()));
    }

    @Test
    void profileChangeUsesJwtOwnerAndStillRequiresThatOwnersOtp() throws Exception {
        var owner = identity();
        var other = identity();
        String otherCode = issue(other);
        assertEquals(
                400,
                call(
                                "POST",
                                "/api/v1/me/password",
                                owner.token(),
                                passwordBody(otherCode, "Changed-password-123"))
                        .status());
        assertEquals(
                401,
                call(
                                "POST",
                                "/api/v1/me/password",
                                null,
                                passwordBody(otherCode, "Changed-password-123"))
                        .status());
        String code = issue(owner);
        assertEquals(
                400,
                call(
                                "POST",
                                "/api/v1/me/password",
                                owner.token(),
                                Map.of(
                                        "password",
                                        "Changed-password-123",
                                        "confirm_password",
                                        "Changed-password-123"))
                        .status());
        assertEquals(
                204,
                call(
                                "POST",
                                "/api/v1/me/password",
                                owner.token(),
                                passwordBody(code, "Changed-password-123"))
                        .status());
        assertEquals(401, call("GET", "/api/v1/me", owner.token(), null).status());
        assertEquals(200, call("GET", "/api/v1/me", other.token(), null).status());
        assertEquals(204, reset(other, otherCode, "Other-password-123").status());
    }

    @Test
    void resendReplacesCodeAndExpiryRejectsBeforePasswordChanges() throws Exception {
        var owner = identity();
        String first = issue(owner);
        Otp previous = storage.getOtp(owner.email());
        String next = issue(owner);
        Otp current = storage.getOtp(owner.email());
        assertNotSame(previous, current);
        assertFalse(storage.removeOtp(owner.email(), previous));
        assertEquals(next, storage.getOtp(owner.email()).getCode());
        if (!first.equals(next))
            assertEquals(400, reset(owner, first, "Changed-password-123").status());
        storage.storeOtp(new Otp(owner.id(), owner.email(), next, Instant.now().minusSeconds(1)));
        var expired = reset(owner, next, "Changed-password-123");
        assertEquals(400, expired.status());
        assertEquals("OTP_EXPIRED", expired.data().get("code").asText());
        assertEquals(200, call("GET", "/api/v1/me", owner.token(), null).status());
    }

    @Test
    void failedResendKeepsPreviouslyDeliveredCode() throws Exception {
        var owner = identity();
        String code = issue(owner);
        doThrow(new ResponseStatusException(HttpStatus.BAD_GATEWAY, "EMAIL_DELIVERY_FAILED"))
                .when(mail)
                .sendOtp(eq(owner.email()), anyString());
        var failed = call("POST", "/api/v1/email/send-otp", null, Map.of("email", owner.email()));
        assertEquals(502, failed.status());
        assertEquals("EMAIL_DELIVERY_FAILED", failed.data().get("code").asText());
        assertEquals(code, storage.getOtp(owner.email()).getCode());
        assertEquals(204, reset(owner, code, "Changed-password-123").status());
    }

    @Test
    void validationAndMismatchedPasswordsDoNotConsumeResetToken() throws Exception {
        var owner = identity();
        assertEquals(
                400,
                call("POST", "/api/v1/email/send-otp", null, Map.of("email", "invalid")).status());
        var missing =
                call(
                        "POST",
                        "/api/v1/email/send-otp",
                        null,
                        Map.of("email", "missing-" + UUID.randomUUID() + "@example.test"));
        assertEquals(404, missing.status());
        assertEquals("RECOVERY_ACCOUNT_NOT_FOUND", missing.data().get("code").asText());
        assertEquals(
                "Không tìm thấy tài khoản đang hoạt động với email này.",
                missing.data().get("message").asText());
        String token = verifyOtp(owner, issue(owner));
        var mismatch = confirm(token, "Changed-password-123", "Different-password-123", null);
        assertEquals(400, mismatch.status());
        assertEquals("PASSWORDS_DO_NOT_MATCH", mismatch.data().get("code").asText());
        assertEquals(400, confirm(token, "é".repeat(40), "é".repeat(40), null).status());
        assertEquals(
                204, confirm(token, "Changed-password-123", "Changed-password-123", null).status());
    }

    @Test
    void resetTokenCannotAuthenticateAndTheFinalBodyCannotChooseAnAccount() throws Exception {
        var owner = identity();
        String code = issue(owner);
        assertEquals(
                400,
                call(
                                "POST",
                                "/api/v1/auth/password-reset/confirm",
                                null,
                                Map.of(
                                        "email",
                                        owner.email(),
                                        "otp",
                                        code,
                                        "password",
                                        "Changed-password-123",
                                        "confirm_password",
                                        "Changed-password-123"))
                        .status());
        String token = verifyOtp(owner, code);
        assertEquals(401, call("GET", "/api/v1/me", token, null).status());
        assertEquals(
                400,
                confirm(owner.token(), "Changed-password-123", "Changed-password-123", null)
                        .status());
        assertEquals(
                400,
                call(
                                "POST",
                                "/api/v1/auth/password-reset/confirm",
                                null,
                                Map.of(
                                        "reset_token",
                                        token,
                                        "account_id",
                                        owner.id(),
                                        "password",
                                        "Changed-password-123",
                                        "confirm_password",
                                        "Changed-password-123"))
                        .status());
        assertEquals(
                204, confirm(token, "Changed-password-123", "Changed-password-123", null).status());
    }

    @Test
    void changedOrReassignedEmailCannotUsePreviousAccountsOtp() throws Exception {
        var owner = identity();
        String code = issue(owner);
        db.update("UPDATE accounts SET email=? WHERE id=?", "new-" + owner.email(), owner.id());
        var other = identity();
        db.update("UPDATE accounts SET email=? WHERE id=?", owner.email(), other.id());
        assertEquals(400, reset(owner, code, "Changed-password-123").status());
        assertEquals(200, call("GET", "/api/v1/me", owner.token(), null).status());
        assertEquals(200, call("GET", "/api/v1/me", other.token(), null).status());
    }

    @Test
    void ambiguousOrLockedAccountsDoNotReceiveOtp() throws Exception {
        var owner = identity();
        var other = identity();
        db.update("UPDATE accounts SET email=? WHERE id=?", owner.email(), other.id());
        var ambiguous =
                call("POST", "/api/v1/email/send-otp", null, Map.of("email", owner.email()));
        assertEquals(409, ambiguous.status());
        assertEquals("RECOVERY_EMAIL_AMBIGUOUS", ambiguous.data().get("code").asText());
        assertEquals(
                "Email đang được nhiều tài khoản sử dụng. Vui lòng cập nhật email riêng trong hồ sơ.",
                ambiguous.data().get("message").asText());

        db.update("UPDATE accounts SET status='LOCKED' WHERE id IN (?,?)", owner.id(), other.id());
        var locked = call("POST", "/api/v1/email/send-otp", null, Map.of("email", owner.email()));
        assertEquals(404, locked.status());
        assertEquals("RECOVERY_ACCOUNT_NOT_FOUND", locked.data().get("code").asText());
        verifyNoInteractions(mail);
    }

    private Identity identity() throws Exception {
        String phone = phone();
        long id = register(phone);
        String email = "otp-" + UUID.randomUUID() + "@example.test";
        db.update("UPDATE accounts SET email=? WHERE id=?", email, id);
        return new Identity(id, phone, email, login(phone));
    }

    private String issue(Identity owner) throws Exception {
        var sent =
                call(
                        "POST",
                        "/api/v1/email/send-otp",
                        null,
                        Map.of("email", owner.email().toUpperCase(Locale.ROOT)));
        assertEquals(202, sent.status(), sent.body());
        var code = ArgumentCaptor.forClass(String.class);
        verify(mail, atLeastOnce()).sendOtp(eq(owner.email()), code.capture());
        return code.getValue();
    }

    private Result reset(Identity owner, String code, String password) throws Exception {
        Result verification =
                call(
                        "POST",
                        "/api/v1/auth/email/verify-otp",
                        null,
                        Map.of("email", owner.email(), "otp", code));
        if (verification.status() != 200) return verification;
        String token = verification.data().get("data").get("reset_token").asText();
        return confirm(token, password, password, null);
    }

    private String verifyOtp(Identity owner, String code) throws Exception {
        Result response =
                call(
                        "POST",
                        "/api/v1/auth/email/verify-otp",
                        null,
                        Map.of("email", owner.email(), "otp", code));
        assertEquals(200, response.status(), response.body());
        assertEquals(120, response.data().get("data").get("expires_in").asLong());
        String token = response.data().get("data").get("reset_token").asText();
        assertNotNull(UUID.fromString(token));
        return token;
    }

    private Result confirm(
            String token, String password, String confirmPassword, String callerToken)
            throws Exception {
        return call(
                "POST",
                "/api/v1/auth/password-reset/confirm",
                callerToken,
                Map.of(
                        "reset_token",
                        token,
                        "password",
                        password,
                        "confirm_password",
                        confirmPassword));
    }

    private Map<String, String> passwordBody(String code, String password) {
        return Map.of("otp", code, "password", password, "confirm_password", password);
    }

    private String wrong(String code) {
        return code.equals("000000") ? "000001" : "000000";
    }
}
