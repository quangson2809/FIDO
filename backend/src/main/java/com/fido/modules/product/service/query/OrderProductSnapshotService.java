package com.fido.modules.product.service.query;

import com.fido.modules.product.repository.ProductAttributeValueRepository;
import com.fido.modules.product.repository.ProductRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class OrderProductSnapshotService {
    private final ObjectMapper json;
    private final ProductAttributeValueRepository values;
    private final ProductRepository products;

    public OrderProductSnapshotService(
            ObjectMapper json, ProductAttributeValueRepository values, ProductRepository products) {
        this.products = products;
        this.json = json;
        this.values = values;
    }

    /** Giữ giá Product ổn định trong giao dịch kiểm tra đồng ý và tạo đơn. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void lockForOrder(Collection<Long> productIds) {
        for (Long id : productIds.stream().distinct().sorted().toList()) {
            var product =
                    products.findByIdForUpdate(id)
                            .orElseThrow(
                                    () ->
                                            new ResponseStatusException(
                                                    HttpStatus.CONFLICT, "PRODUCT_NOT_AVAILABLE"));
            if (product.isDeleted())
                throw new ResponseStatusException(HttpStatus.CONFLICT, "PRODUCT_NOT_AVAILABLE");
        }
    }

    /**
     * productIds lấy từ các dòng giỏ khi đặt đơn; trả Product ID → JSON thuộc tính tại thời điểm đọc.
     * Lưu cả mã/tên Attribute và value/label Option để chỉnh metadata sau này không đổi đơn cũ.
     */
    public Map<Long, String> attributeSnapshots(Collection<Long> productIds) {
        if (productIds == null || productIds.isEmpty()) return Map.of();
        List<Long> ids = productIds.stream().filter(java.util.Objects::nonNull).distinct().toList();
        if (ids.isEmpty()) return Map.of();

        Map<Long, List<Map<String, Object>>> byProduct = new HashMap<>();
        ids.forEach(id -> byProduct.put(id, new ArrayList<>()));
        for (var row : values.findOrderSnapshots(ids)) {
            if (row.getOptionId() == null
                    || row.getOptionValue() == null
                    || row.getOptionLabel() == null) {
                throw new IllegalStateException(
                        "Dữ liệu thuộc tính lưu theo đơn hàng không hợp lệ");
            }
            Map<String, Object> snapshot = new LinkedHashMap<>();
            snapshot.put("attribute_id", row.getAttributeId());
            snapshot.put("attribute_code_snapshot", row.getAttributeCode());
            snapshot.put("attribute_name_snapshot", row.getAttributeName());
            snapshot.put("attribute_value_id", row.getOptionId());
            snapshot.put("option_value_snapshot", row.getOptionValue());
            snapshot.put("option_label_snapshot", row.getOptionLabel());
            byProduct.get(row.getProductId()).add(snapshot);
        }

        Map<Long, String> result = new HashMap<>();
        for (Long id : ids) {
            try {
                String snapshot = json.writeValueAsString(byProduct.get(id));
                // Chặn snapshot vượt sức chứa cột trước khi ghi OrderItem để không lưu lịch sử bị
                // cắt mất dữ liệu.
                if (snapshot.codePointCount(0, snapshot.length()) > 2000) {
                    throw new ResponseStatusException(
                            HttpStatus.UNPROCESSABLE_ENTITY, "ORDER_ATTRIBUTE_SNAPSHOT_TOO_LARGE");
                }
                result.put(id, snapshot);
            } catch (JacksonException exception) {
                throw new IllegalStateException("Không thể lưu thuộc tính lúc đặt hàng", exception);
            }
        }
        return Map.copyOf(result);
    }
}
