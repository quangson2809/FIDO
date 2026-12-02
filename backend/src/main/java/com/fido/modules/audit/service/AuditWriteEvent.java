package com.fido.modules.audit.service;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

/** Service sở hữu nghiệp vụ cung cấp sự kiện; actor lấy từ đăng nhập, ID/thời gian do DB sinh. */
public record AuditWriteEvent(
        AuditAction action,
        AuditEntityType entityType,
        String entityId,
        Map<String, ?> beforeData,
        Map<String, ?> afterData) {

    private static final Pattern SAFE_ENTITY_ID = Pattern.compile("[A-Za-z0-9._:-]{1,100}");

    public AuditWriteEvent {
        Objects.requireNonNull(action, "action");
        Objects.requireNonNull(entityType, "entityType");
        Objects.requireNonNull(entityId, "entityId");

        entityId = entityId.trim();
        if (!SAFE_ENTITY_ID.matcher(entityId).matches()) {
            throw new IllegalArgumentException(
                    "entityId phải ổn định và không chứa dữ liệu nhạy cảm");
        }

        beforeData = immutableCopy(beforeData);
        afterData = immutableCopy(afterData);
    }

    public static AuditWriteEvent of(
            AuditAction action, AuditEntityType entityType, String entityId) {
        return new AuditWriteEvent(action, entityType, entityId, Map.of(), Map.of());
    }

    public static AuditWriteEvent withChanges(
            AuditAction action,
            AuditEntityType entityType,
            String entityId,
            Map<String, ?> beforeData,
            Map<String, ?> afterData) {
        return new AuditWriteEvent(action, entityType, entityId, beforeData, afterData);
    }

    private static Map<String, ?> immutableCopy(Map<String, ?> source) {
        if (source == null || source.isEmpty()) {
            return Map.of();
        }
        return Collections.unmodifiableMap(new LinkedHashMap<>(source));
    }
}
