package com.fido.modules.audit.service;

import org.springframework.security.authentication.AuthenticationTrustResolver;
import org.springframework.security.authentication.AuthenticationTrustResolverImpl;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
public class AuditActorResolver {
    private final AuthenticationTrustResolver trust = new AuthenticationTrustResolverImpl();

    /** Chặn ghi sự kiện hệ thống với actor null nếu request đang có người dùng đăng nhập. */
    public void requireSystemContext() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (trust.isAuthenticated(authentication)) {
            throw new IllegalStateException(
                    "Không thể ghi sự kiện hệ thống dưới danh nghĩa người dùng đã đăng nhập");
        }
    }

    /** Chỉ lấy người thực hiện từ JWT đã xác thực; không tin ID trong DTO, sự kiện hay tham số nghiệp vụ. */
    public Long requireAuthenticatedAccountId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication instanceof JwtAuthenticationToken jwtAuthentication)
                || !authentication.isAuthenticated()) {
            throw new IllegalStateException(
                    "Cần JWT đã xác thực để ghi sự kiện do người dùng thực hiện");
        }

        try {
            long accountId = Long.parseLong(jwtAuthentication.getToken().getSubject());
            if (accountId > 0) {
                return accountId;
            }
        } catch (RuntimeException ignored) {
            // Subject thiếu hoặc không hợp lệ không được dùng làm người thực hiện audit.
        }

        throw new IllegalStateException("Phiên đã xác thực thiếu mã tài khoản hợp lệ");
    }
}
