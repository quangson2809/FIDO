package com.fido.modules.order.service.lifecycle;

import com.fido.common.response.ApiListResponse;
import com.fido.common.response.Pagination;
import com.fido.modules.order.dto.response.OrderAdminDetailDto;
import com.fido.modules.order.dto.response.OrderCustomerDetailDto;
import com.fido.modules.order.dto.response.OrderSummaryDto;
import com.fido.modules.order.entity.Order;
import com.fido.modules.order.entity.OrderAddress;
import com.fido.modules.order.entity.OrderItem;
import com.fido.modules.order.entity.Payment;
import com.fido.modules.order.mapper.OrderMapper;
import com.fido.modules.order.repository.OrderAddressRepository;
import com.fido.modules.order.repository.OrderItemRepository;
import com.fido.modules.order.repository.OrderRepository;
import com.fido.modules.order.repository.PaymentRepository;
import com.fido.modules.order.service.OrderPolicy;
import com.fido.modules.order.service.OrderSpecifications;
import com.fido.modules.order.service.OrderSummaryReadService;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
public class OrderQueryService {

    private static final String READ = "hasAnyAuthority('ROLE_SUPERADMIN','PERMISSION_ORDER_READ')";

    private final OrderRepository orders;
    private final OrderAddressRepository addresses;
    private final OrderItemRepository items;
    private final PaymentRepository payments;
    private final OrderSummaryReadService summaryReader;
    private final OrderActionPolicy actionPolicy;
    private static final AuthorityAuthorizationManager<Object> ORDER_EDITOR =
            AuthorityAuthorizationManager.hasAnyAuthority(
                    "ROLE_SUPERADMIN", "PERMISSION_ORDER_EDIT");

    public OrderQueryService(
            OrderRepository orders,
            OrderAddressRepository addresses,
            OrderItemRepository items,
            PaymentRepository payments,
            OrderSummaryReadService summaryReader,
            OrderActionPolicy actionPolicy) {
        this.orders = orders;
        this.addresses = addresses;
        this.items = items;
        this.payments = payments;
        this.summaryReader = summaryReader;
        this.actionPolicy = actionPolicy;
    }

    public ApiListResponse<OrderSummaryDto> customerOrders(
            Long accountId, String orderStatus, Integer page, Integer pageSize) {
        if (orderStatus != null) {
            OrderPolicy.requireOrderStatus(orderStatus);
        }
        Pagination pagination = Pagination.of(page, pageSize);
        Specification<Order> specification =
                OrderSpecifications.customerOrders(accountId, orderStatus);
        var result = orders.findAll(specification, pagination.toPageable());
        return ApiListResponse.of(
                summaryReader.summaries(result.getContent()),
                pagination.meta(result.getTotalElements()));
    }

    /**
     * accountId lấy từ JWT, orderId từ URL; chỉ đọc đơn thuộc tài khoản đó, sai chủ trả như không tìm
     * thấy.
     */
    public OrderCustomerDetailDto customerDetail(Long accountId, Long orderId) {
        return customerDetailInternal(customerOrder(accountId, orderId));
    }

    @PreAuthorize(READ)
    public ApiListResponse<OrderSummaryDto> adminOrders(
            String orderCode,
            String orderStatus,
            String paymentStatus,
            LocalDateTime createdFrom,
            LocalDateTime createdTo,
            Integer page,
            Integer pageSize) {
        if (orderStatus != null) {
            OrderPolicy.requireOrderStatus(orderStatus);
        }
        if (paymentStatus != null
                && !List.of(OrderPolicy.UNPAID, OrderPolicy.PAID, OrderPolicy.REFUNDED)
                        .contains(paymentStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        if (createdFrom != null && createdTo != null && createdFrom.isAfter(createdTo)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        Pagination pagination = Pagination.of(page, pageSize);
        var result =
                orders.findAll(
                        OrderSpecifications.adminOrders(
                                orderCode, orderStatus, paymentStatus, createdFrom, createdTo),
                        pagination.toPageable());
        return ApiListResponse.of(
                summaryReader.summaries(result.getContent()),
                pagination.meta(result.getTotalElements()));
    }

    @PreAuthorize(READ)
    public OrderAdminDetailDto adminDetail(Long orderId, Authentication authentication) {
        return adminDetailInternal(order(orderId), authentication);
    }

    OrderCustomerDetailDto customerDetailInternal(Order order) {
        var orderItems = orderItems(order.getOrderId());
        Payment payment = payment(order.getOrderId());
        OrderAddress address = address(order.getOrderId());

        return new OrderCustomerDetailDto(
                order.getOrderId(),
                order.getOrderCode(),
                order.getOrderStatus(),
                OrderMapper.recipient(address),
                orderItems,
                order.getSubtotal(),
                order.getDiscountAmount(),
                order.getShippingFee(),
                order.getTotalAmount(),
                OrderMapper.paymentPublic(payment),
                payment.getCollectedAt(),
                payment.getRefundedAt(),
                order.getCreatedAt(),
                order.getUpdatedAt(),
                actionPolicy.customerAllowedActions(order, payment));
    }

    OrderAdminDetailDto adminDetailInternal(Order order, Authentication authentication) {
        var orderItems = orderItems(order.getOrderId());
        Payment payment = payment(order.getOrderId());
        OrderAddress address = address(order.getOrderId());

        return new OrderAdminDetailDto(
                order.getOrderId(),
                order.getOrderCode(),
                order.getOrderStatus(),
                OrderMapper.recipient(address),
                orderItems,
                order.getSubtotal(),
                order.getDiscountAmount(),
                order.getShippingFee(),
                order.getTotalAmount(),
                payment.getCollectedAt(),
                payment.getRefundedAt(),
                order.getCreatedAt(),
                order.getUpdatedAt(),
                order.getCustomerAccountId(),
                order.getVoucherId(),
                OrderMapper.paymentAdmin(payment),
                // Nút hiển thị phải vừa hợp lệ theo trạng thái vừa thuộc quyền của người quản trị
                // hiện tại.
                allowedActions(order, payment, authentication));
    }

    private List<String> allowedActions(
            Order order, Payment payment, Authentication authentication) {
        if (authentication == null) return List.of();
        var decision = ORDER_EDITOR.authorize(() -> authentication, order);
        return decision != null && decision.isGranted()
                ? actionPolicy.allowedActions(order, payment)
                : List.of();
    }

    private OrderAddress address(Long orderId) {
        return addresses
                .findById(orderId)
                .orElseThrow(() -> new IllegalStateException("Thiếu địa chỉ đã lưu theo đơn hàng"));
    }

    private List<com.fido.modules.order.dto.response.OrderItemDto> orderItems(Long orderId) {
        List<OrderItem> orderItems = items.findAllByOrderIdOrderByOrderItemIdAsc(orderId);
        return orderItems.stream().map(OrderMapper::item).toList();
    }

    private Order customerOrder(Long accountId, Long orderId) {
        Order order = order(orderId);
        if (!Objects.equals(order.getCustomerAccountId(), accountId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return order;
    }

    private Order order(Long orderId) {
        return orders.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private Payment payment(Long orderId) {
        return payments.findById(orderId).orElseThrow(this::missingPayment);
    }

    private IllegalStateException missingPayment() {
        return new IllegalStateException("Đơn hàng thiếu thông tin thanh toán");
    }
}
