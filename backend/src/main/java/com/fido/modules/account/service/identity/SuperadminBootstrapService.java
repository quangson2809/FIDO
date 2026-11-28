package com.fido.modules.account.service.identity;

import com.fido.modules.account.entity.Account;
import com.fido.modules.account.entity.AccountRole;
import com.fido.modules.account.entity.Role;
import com.fido.modules.account.repository.AccountRepository;
import com.fido.modules.account.repository.AccountRoleRepository;
import com.fido.modules.account.repository.RoleRepository;
import com.fido.modules.audit.service.AuditAction;
import com.fido.modules.audit.service.AuditEntityType;
import com.fido.modules.audit.service.AuditWriteEvent;
import com.fido.modules.audit.service.AuditWriteService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class SuperadminBootstrapService {

    private final RoleRepository roles;
    private final AccountRepository accounts;
    private final AccountRoleRepository assignments;
    private final AuthenticationService authentication;
    private final AccountAccessService access;
    private final PhoneNumberCanonicalizer phoneNumbers;
    private final AuditWriteService audit;

    public SuperadminBootstrapService(
            RoleRepository roles,
            AccountRepository accounts,
            AccountRoleRepository assignments,
            AuthenticationService authentication,
            AccountAccessService access,
            PhoneNumberCanonicalizer phoneNumbers,
            AuditWriteService audit) {
        this.roles = roles;
        this.accounts = accounts;
        this.assignments = assignments;
        this.authentication = authentication;
        this.access = access;
        this.phoneNumbers = phoneNumbers;
        this.audit = audit;
    }

    /**
     * phone/password nhận từ cấu hình bootstrap phía máy chủ, chỉ chạy khi bật chủ động.
     * Tạo quản trị viên mới hoặc kiểm tra tài khoản đã có, không tự đổi mật khẩu hay nâng quyền.
     */
    @Transactional
    public void initialize(String phone, String password) {
        if (phone == null
                || phone.isBlank()
                || phone.length() > 40
                || password == null
                || password.isBlank()) {
            throw new IllegalStateException(
                    "Cần cấu hình số điện thoại và mật khẩu để tạo quản trị viên ban đầu");
        }

        String canonicalPhone = phoneNumbers.canonicalize(phone);
        Role role = roles.lockSuperadminRole().orElseThrow();

        List<Account> matchingAccounts =
                accounts.findByPhoneIn(phoneNumbers.lookupValues(canonicalPhone));
        if (matchingAccounts.size() > 1) {
            throw new IllegalStateException("Số điện thoại cấu hình trùng với nhiều tài khoản cũ");
        }

        if (!matchingAccounts.isEmpty()) {
            Account existing = matchingAccounts.get(0);
            if (existing.getDeletedAt() != null) {
                throw new IllegalStateException("Số điện thoại thuộc tài khoản đã xóa");
            }
            if (!access.isSuperadmin(existing.getAccountId())) {
                throw new IllegalStateException(
                        "Số điện thoại cấu hình thuộc tài khoản thiếu quyền quản trị cao nhất");
            }

            // Không đặt lại mật khẩu hoặc tự nâng quyền tài khoản đã tồn tại khi khởi tạo quản trị
            // viên.
            return;
        }

        if (assignments.existsByRoleId(role.getRoleId())) {
            return;
        }

        Account account = new Account();
        account.setFullName("Quản trị hệ thống");
        account.setPhone(canonicalPhone);
        account.setPasswordHash(authentication.hashPassword(password));

        accounts.save(account);

        AccountRole mapping = new AccountRole();
        mapping.setAccountId(account.getAccountId());
        mapping.setRoleId(role.getRoleId());

        assignments.save(mapping);

        audit.recordSystemEvent(
                AuditWriteEvent.withChanges(
                        AuditAction.SUPERADMIN_BOOTSTRAP,
                        AuditEntityType.ACCOUNT,
                        account.getAccountId().toString(),
                        Map.of(),
                        Map.of("status", "ACTIVE", "active", true, "role_count", 1)));
    }
}
