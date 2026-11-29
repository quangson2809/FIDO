package com.fido.modules.inventory.service;

import com.fido.modules.audit.service.AuditAction;
import com.fido.modules.audit.service.AuditEntityType;
import com.fido.modules.audit.service.AuditWriteEvent;
import com.fido.modules.audit.service.AuditWriteService;
import com.fido.modules.inventory.dto.request.GoodsReceiptActionRequest;
import com.fido.modules.inventory.dto.request.GoodsReceiptCreateRequest;
import com.fido.modules.inventory.dto.request.GoodsReceiptPatchRequest;
import com.fido.modules.inventory.dto.response.GoodsReceiptDetailDto;
import com.fido.modules.inventory.entity.GoodsReceipt;
import com.fido.modules.inventory.entity.GoodsReceiptItem;
import com.fido.modules.inventory.repository.GoodsReceiptItemRepository;
import com.fido.modules.inventory.repository.GoodsReceiptRepository;
import com.fido.modules.inventory.repository.SupplierRepository;
import com.fido.modules.inventory.service.stock.InventoryCommandService;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional
public class GoodsReceiptService {
    private static final String WRITE =
            "hasAnyAuthority('ROLE_SUPERADMIN','PERMISSION_INVENTORY_WRITE')";

    private final GoodsReceiptRepository receipts;
    private final GoodsReceiptItemRepository items;
    private final SupplierRepository suppliers;
    private final InventoryCommandService inventoryCommands;
    private final GoodsReceiptQueryService query;
    private final OperationalWarehouseService operationalWarehouse;
    private final AuditWriteService audit;

    public GoodsReceiptService(
            GoodsReceiptRepository receipts,
            GoodsReceiptItemRepository items,
            SupplierRepository suppliers,
            InventoryCommandService inventoryCommands,
            GoodsReceiptQueryService query,
            OperationalWarehouseService operationalWarehouse,
            AuditWriteService audit) {
        this.receipts = receipts;
        this.items = items;
        this.suppliers = suppliers;
        this.inventoryCommands = inventoryCommands;
        this.query = query;
        this.operationalWarehouse = operationalWarehouse;
        this.audit = audit;
    }

    @PreAuthorize(WRITE)
    public GoodsReceiptDetailDto create(Long actor, GoodsReceiptCreateRequest request) {
        return query.detailInternal(createDraft(actor, request));
    }

    private GoodsReceipt createDraft(Long actor, GoodsReceiptCreateRequest request) {
        requireActiveSupplier(request.supplier_id());
        Long warehouseId = operationalWarehouse.requireOperationalWarehouseId();
        var requestedItems = createItems(request.items());
        validateItems(requestedItems);

        GoodsReceipt receipt =
                GoodsReceipt.draft(
                        generateReceiptCode(), request.supplier_id(), warehouseId, actor);
        receipts.save(receipt);
        saveItems(receipt.getReceiptId(), requestedItems);

        audit.record(
                AuditWriteEvent.withChanges(
                        AuditAction.GOODS_RECEIPT_CREATE,
                        AuditEntityType.GOODS_RECEIPT,
                        receipt.getReceiptId().toString(),
                        Map.of(),
                        snapshot(
                                receipt.getReceiptStatus(),
                                warehouseId,
                                items.findAllByReceiptIdOrderByReceiptItemIdAsc(
                                        receipt.getReceiptId()))));
        return receipt;
    }

    /** SKU mới và phiếu nhập dùng cùng giao dịch tạo sản phẩm. */
    @PreAuthorize(WRITE)
    @Transactional(propagation = Propagation.MANDATORY)
    public void receiveInitialStock(
            Long actor,
            Long productId,
            Long supplierId,
            int quantity,
            Long unitCost,
            boolean confirmNow) {
        if (supplierId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "GOODS_RECEIPT_SUPPLIER_REQUIRED");
        }
        if (unitCost == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "GOODS_RECEIPT_UNIT_COST_REQUIRED");
        }
        GoodsReceipt receipt =
                createDraft(
                        actor,
                        new GoodsReceiptCreateRequest(
                                supplierId,
                                List.of(
                                        new GoodsReceiptCreateRequest.ItemInput(
                                                productId, quantity, unitCost))));
        if (confirmNow) confirm(actor, receipt.getReceiptId());
    }

    @PreAuthorize(WRITE)
    public GoodsReceiptDetailDto update(
            Long actor, Long receiptId, GoodsReceiptPatchRequest request) {
        GoodsReceipt receipt = receiptForUpdate(receiptId);
        receipt.requireEditable();
        List<GoodsReceiptItem> beforeItems =
                items.findAllByReceiptIdOrderByReceiptItemIdAsc(receiptId);
        Map<String, Object> before =
                snapshot(receipt.getReceiptStatus(), receipt.getWarehouseId(), beforeItems);

        if (request.getSupplierId() != null) {
            requireActiveSupplier(request.getSupplierId());
            receipt.changeSupplier(request.getSupplierId());
        }

        if (request.isItemsPresent()) {
            var requestedItems = patchItems(request.getItems());
            validateItems(requestedItems);
            items.deleteByReceiptId(receiptId);
            saveItems(receiptId, requestedItems);
        }
        receipts.save(receipt);

        List<GoodsReceiptItem> afterItems =
                items.findAllByReceiptIdOrderByReceiptItemIdAsc(receiptId);
        audit.record(
                AuditWriteEvent.withChanges(
                        AuditAction.GOODS_RECEIPT_UPDATE,
                        AuditEntityType.GOODS_RECEIPT,
                        receiptId.toString(),
                        before,
                        snapshot(
                                receipt.getReceiptStatus(), receipt.getWarehouseId(), afterItems)));
        return query.detailInternal(receipt);
    }

    /**
     * actor từ JWT, receiptId từ URL; request chọn CONFIRM hoặc CANCEL, không gửi số lượng tồn mới.
     * Xác nhận đọc lại các dòng phiếu để nhập kho; hủy chỉ đổi phiếu DRAFT và không tác động kho.
     */
    @PreAuthorize(WRITE)
    public GoodsReceiptDetailDto action(
            Long actor, Long receiptId, GoodsReceiptActionRequest request) {
        return switch (request.action()) {
            case "CONFIRM" -> query.detailInternal(confirm(actor, receiptId));
            case "CANCEL" -> cancel(actor, receiptId);
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        };
    }

    private GoodsReceipt confirm(Long actor, Long receiptId) {
        // Khóa phiếu nguồn trước dòng hàng và số dư kho để mọi lệnh dùng cùng thứ tự khóa.
        GoodsReceipt current = receiptForUpdate(receiptId);
        if (InventoryPolicy.RECEIPT_CONFIRMED.equals(current.getReceiptStatus())) {
            return current;
        }
        current.requireEditable();

        List<GoodsReceiptItem> receiptItems =
                items.findAllByReceiptIdOrderByReceiptItemIdAsc(receiptId);
        if (receiptItems.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "GOODS_RECEIPT_EMPTY");
        }
        validateStoredItems(receiptItems);
        Map<String, Object> before =
                snapshot(current.getReceiptStatus(), current.getWarehouseId(), receiptItems);

        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        // Đổi trạng thái dưới khóa phiếu; nếu ghi kho hoặc audit lỗi, cả trạng thái và dòng kho đều
        // rollback.
        current.confirm(actor, now);

        var stockLines =
                receiptItems.stream()
                        .map(
                                item ->
                                        new InventoryCommandService.StockLine(
                                                item.getProductId(),
                                                item.getQuantity(),
                                                null,
                                                item.getReceiptItemId()))
                        .toList();

        // Ghi số dư/version và ledger theo từng dòng phiếu trong cùng giao dịch xác nhận.
        inventoryCommands.receiveGoods(actor, receiptId, current.getWarehouseId(), stockLines);

        audit.record(
                AuditWriteEvent.withChanges(
                        AuditAction.GOODS_RECEIPT_CONFIRM,
                        AuditEntityType.GOODS_RECEIPT,
                        receiptId.toString(),
                        before,
                        snapshot(
                                current.getReceiptStatus(),
                                current.getWarehouseId(),
                                receiptItems)));
        return current;
    }

    private GoodsReceiptDetailDto cancel(Long actor, Long receiptId) {
        GoodsReceipt current = receiptForUpdate(receiptId);
        if (InventoryPolicy.RECEIPT_CANCELLED.equals(current.getReceiptStatus())) {
            return query.detailInternal(current);
        }
        current.requireEditable();

        List<GoodsReceiptItem> currentItems =
                items.findAllByReceiptIdOrderByReceiptItemIdAsc(receiptId);
        Map<String, Object> before =
                snapshot(current.getReceiptStatus(), current.getWarehouseId(), currentItems);
        current.cancel(LocalDateTime.now(ZoneOffset.UTC));
        audit.record(
                AuditWriteEvent.withChanges(
                        AuditAction.GOODS_RECEIPT_CANCEL,
                        AuditEntityType.GOODS_RECEIPT,
                        receiptId.toString(),
                        before,
                        snapshot(
                                current.getReceiptStatus(),
                                current.getWarehouseId(),
                                currentItems)));
        return query.detailInternal(current);
    }

    private Map<String, Object> snapshot(
            String status, Long warehouseId, List<GoodsReceiptItem> rows) {
        long totalQuantity =
                rows.stream().map(item -> (long) item.getQuantity()).reduce(0L, Math::addExact);
        return Map.of(
                "status", status,
                "warehouse_id", warehouseId,
                "item_count", rows.size(),
                "total_quantity", totalQuantity,
                "item_changes",
                        rows.stream()
                                .sorted(
                                        java.util.Comparator.comparing(
                                                GoodsReceiptItem::getProductId))
                                .map(
                                        item ->
                                                Map.of(
                                                        "product_id",
                                                        item.getProductId(),
                                                        "quantity",
                                                        item.getQuantity(),
                                                        "unit_cost",
                                                        item.getUnitCost()))
                                .toList());
    }

    private void saveItems(Long receiptId, List<ReceiptItemInput> requested) {
        for (var item : requested) {
            GoodsReceiptItem row = new GoodsReceiptItem();
            row.setReceiptId(receiptId);
            row.setProductId(item.productId());
            row.setUnitCost(item.unitCost());
            row.setQuantity(item.quantity());
            items.save(row);
        }
    }

    private void validateItems(List<ReceiptItemInput> requested) {
        if (requested == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var productIds = new HashSet<Long>();
        for (var item : requested) {
            if (item == null
                    || item.productId() == null
                    || item.quantity() == null
                    || item.quantity() <= 0
                    || item.unitCost() == null
                    || item.unitCost() < 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            }
            inventoryCommands.requireTrackedProduct(item.productId());
            if (!productIds.add(item.productId())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "GOODS_RECEIPT_DUPLICATE_PRODUCT");
            }
        }
    }

    private List<ReceiptItemInput> createItems(
            List<GoodsReceiptCreateRequest.ItemInput> requested) {
        if (requested == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return requested.stream()
                .map(
                        item -> {
                            if (item == null)
                                throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                            return new ReceiptItemInput(
                                    item.product_id(), item.quantity_received(), item.unit_cost());
                        })
                .toList();
    }

    private List<ReceiptItemInput> patchItems(List<GoodsReceiptPatchRequest.ItemInput> requested) {
        if (requested == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return requested.stream()
                .map(
                        item -> {
                            if (item == null)
                                throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                            return new ReceiptItemInput(
                                    item.product_id(), item.quantity_received(), item.unit_cost());
                        })
                .toList();
    }

    private void validateStoredItems(List<GoodsReceiptItem> storedItems) {
        if (storedItems.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "GOODS_RECEIPT_EMPTY");
        }
        var productIds = new HashSet<Long>();
        for (GoodsReceiptItem item : storedItems) {
            if (item.getQuantity() == null || item.getQuantity() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "GOODS_RECEIPT_INVALID_ITEM");
            }
            inventoryCommands.requireTrackedProduct(item.getProductId());
            if (!productIds.add(item.getProductId())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "GOODS_RECEIPT_DUPLICATE_PRODUCT");
            }
        }
    }

    private void requireActiveSupplier(Long supplierId) {
        var supplier =
                suppliers
                        .findById(supplierId)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "GOODS_RECEIPT_SUPPLIER_NOT_FOUND"));
        if (!InventoryPolicy.SUPPLIER_ACTIVE.equals(supplier.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "GOODS_RECEIPT_SUPPLIER_INACTIVE");
        }
    }

    private GoodsReceipt receiptForUpdate(Long receiptId) {
        return receipts.findByIdForUpdate(receiptId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private String generateReceiptCode() {
        return "GR-" + UUID.randomUUID().toString().replace("-", "").toUpperCase(Locale.ROOT);
    }

    private record ReceiptItemInput(Long productId, Integer quantity, Long unitCost) {}
}
