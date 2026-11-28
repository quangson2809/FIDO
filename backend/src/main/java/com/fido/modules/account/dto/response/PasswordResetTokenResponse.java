package com.fido.modules.account.dto.response;

public record PasswordResetTokenResponse(String reset_token, long expires_in) {}
