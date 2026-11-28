package com.fido.modules.order.service;

import com.fido.modules.order.dto.response.OrderSummaryDto;
import com.fido.modules.order.entity.Order;
import com.fido.modules.order.entity.OrderItem;
import com.fido.modules.order.entity.Payment;
import com.fido.modules.order.mapper.OrderMapper;
import com.fido.modules.order.repository.OrderItemRepository;
import com.fido.modules.order.repository.PaymentRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class OrderSummaryReadService {

    private final OrderItemRepository items;
    private final PaymentRepository payments;

    public OrderSummaryReadService(OrderItemRepository items, PaymentRepository payments) {
        this.items = items;
        this.payments = payments;
    }

    /**
     * orders là trang đơn vừa truy vấn; đọc Payment và ảnh snapshot theo lô cho các ID này.
     * Ảnh xem trước lấy từ OrderItem đầu tiên, không đọc ảnh catalog hiện tại.
     */
    public boolean hasOpenProductObligations(Long productId) {
        return items.hasOpenProductObligations(productId);
    }

    public List<OrderSummaryDto> summaries(List<Order> orders) {
        if (orders.isEmpty()) {
            return List.of();
        }

        List<Long> orderIds = orders.stream().map(Order::getOrderId).toList();
        Map<Long, Payment> paymentsByOrderId =
                payments.findAllByOrderIdIn(orderIds).stream()
                        .collect(Collectors.toMap(Payment::getOrderId, Function.identity()));
        Map<Long, OrderItem> firstItemsByOrderId =
                items.findFirstItemsByOrderIdIn(orderIds).stream()
                        .collect(Collectors.toMap(OrderItem::getOrderId, Function.identity()));

        return orders.stream()
                .map(
                        order ->
                                OrderMapper.summary(
                                        order,
                                        payment(paymentsByOrderId, order.getOrderId()),
                                        previewImage(firstItemsByOrderId.get(order.getOrderId()))))
                .toList();
    }

    private String previewImage(OrderItem firstItem) {
        return firstItem == null ? null : firstItem.getImageUrlSnapshot();
    }

    private Payment payment(Map<Long, Payment> paymentsByOrderId, Long orderId) {
        Payment payment = paymentsByOrderId.get(orderId);
        if (payment == null) {
            throw new IllegalStateException("Đơn hàng thiếu thông tin thanh toán");
        }
        return payment;
    }
}
