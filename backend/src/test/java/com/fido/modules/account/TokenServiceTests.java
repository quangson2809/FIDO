package com.fido.modules.account;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

import com.fido.modules.account.service.identity.TokenService;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

class TokenServiceTests {
    @Test
    void resetTokenResolvesItsAccountUntilItIsRemoved() {
        var service = new TokenService(mock(JwtEncoder.class), "fido", 900, 120);
        var response = service.issuePasswordResetToken(7);
        assertNotNull(UUID.fromString(response.reset_token()));
        assertEquals(120, response.expires_in());
        assertEquals(7, service.requirePasswordResetAccountId(response.reset_token()));
        service.removePasswordResetToken(response.reset_token());
        var failure =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.requirePasswordResetAccountId(response.reset_token()));
        assertEquals("PASSWORD_RESET_TOKEN_INVALID", failure.getReason());
    }

    @Test
    void unknownResetTokenDoesNotResolveAnAccount() {
        var service = new TokenService(mock(JwtEncoder.class), "fido", 900, 120);
        var failure =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.requirePasswordResetAccountId(UUID.randomUUID().toString()));
        assertEquals("PASSWORD_RESET_TOKEN_INVALID", failure.getReason());
    }

    @Test
    void expiredResetTokenIsRejectedAndRemoved() throws Exception {
        var service = new TokenService(mock(JwtEncoder.class), "fido", 900, 1);
        String token = service.issuePasswordResetToken(7).reset_token();
        Thread.sleep(1100);
        var expired =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.requirePasswordResetAccountId(token));
        assertEquals("PASSWORD_RESET_TOKEN_EXPIRED", expired.getReason());
        var removed =
                assertThrows(
                        ResponseStatusException.class,
                        () -> service.requirePasswordResetAccountId(token));
        assertEquals("PASSWORD_RESET_TOKEN_INVALID", removed.getReason());
    }

    @Test
    void accessAndResetTtlMustBePositive() {
        var encoder = mock(JwtEncoder.class);
        assertThrows(
                IllegalArgumentException.class, () -> new TokenService(encoder, "fido", 0, 120));
        assertThrows(
                IllegalArgumentException.class, () -> new TokenService(encoder, "fido", 900, 0));
    }
}
