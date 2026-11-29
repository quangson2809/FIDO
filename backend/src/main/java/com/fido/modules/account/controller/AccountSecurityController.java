package com.fido.modules.account.controller;

import com.fido.common.response.ApiResponse;
import com.fido.modules.account.dto.request.EmailRequest;
import com.fido.modules.account.dto.request.OtpVerificationRequest;
import com.fido.modules.account.dto.request.PasswordChangeRequest;
import com.fido.modules.account.dto.request.PasswordResetRequest;
import com.fido.modules.account.dto.response.PasswordResetTokenResponse;
import com.fido.modules.account.service.identity.AccountSecurityService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class AccountSecurityController {
    private final AccountSecurityService security;

    public AccountSecurityController(AccountSecurityService security) {
        this.security = security;
    }

    @PostMapping("/email/send-otp")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void sendOtp(@Valid @RequestBody EmailRequest request) {
        security.sendOtp(request.email());
    }

    @PostMapping("/auth/email/verify-otp")
    public ApiResponse<PasswordResetTokenResponse> verify(
            @Valid @RequestBody OtpVerificationRequest request) {
        return ApiResponse.of(security.verifyOtp(request.email(), request.otp()));
    }

    @PostMapping("/auth/password-reset/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public ApiResponse<String> reset(
            @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PasswordResetRequest request) {
        security.resetPassword(
                request.reset_token(), request.password(), request.confirm_password(), jwt != null);
        return ApiResponse.of("Đổi mật khẩu thành công");
    }

    @PostMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public ApiResponse<String> change(
            @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PasswordChangeRequest request) {
        security.changePassword(
                Long.parseLong(jwt.getSubject()),
                request.otp(),
                request.password(),
                request.confirm_password());
        return ApiResponse.of("Đổi mật khẩu thành công");
    }
}
