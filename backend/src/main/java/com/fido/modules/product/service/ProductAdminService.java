package com.fido.modules.product.service;

import com.fido.modules.audit.service.AuditAction;
import com.fido.modules.audit.service.AuditEntityType;
import com.fido.modules.audit.service.AuditWriteEvent;
import com.fido.modules.audit.service.AuditWriteService;
import com.fido.modules.inventory.service.GoodsReceiptService;
import com.fido.modules.product.dto.request.ProductCreateRequest;
import com.fido.modules.product.dto.request.ProductPatchRequest;
import com.fido.modules.product.dto.response.AdminProductDetailDto;
import com.fido.modules.product.entity.Product;
import com.fido.modules.product.entity.ProductAttributeValue;
import com.fido.modules.product.repository.ProductAttributeValueRepository;
import com.fido.modules.product.repository.ProductRepository;
import com.fido.modules.product.service.query.CatalogReferenceService;

import jakarta.persistence.EntityManager;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;

@Service
@Transactional
public class ProductAdminService {

    private static final String WRITE =
            "hasAnyAuthority('ROLE_SUPERADMIN','PERMISSION_CATALOG_WRITE')";

    private final ProductRepository products;
    private final ProductFamilyValidationService families;
    private final ProductImageAdminService gallery;
    private final ProductAttributeValueRepository productAttributeValues;
    private final ProductAttributeValueValidator attributeValueValidator;
    private final CatalogReferenceService references;
    private final AdminCatalogQueryService query;
    private final AuditWriteService audit;
    private final EntityManager em;
    private final GoodsReceiptService receipts;
    private final com.fido.modules.inventory.service.InventoryAvailabilityService stock;
    private final com.fido.modules.order.service.OrderSummaryReadService orderObligations;

    public ProductAdminService(
            ProductRepository products,
            ProductFamilyValidationService families,
            ProductImageAdminService gallery,
            ProductAttributeValueRepository productAttributeValues,
            ProductAttributeValueValidator attributeValueValidator,
            CatalogReferenceService references,
            AdminCatalogQueryService query,
            AuditWriteService audit,
            EntityManager em,
            GoodsReceiptService receipts,
            com.fido.modules.inventory.service.InventoryAvailabilityService stock,
            com.fido.modules.order.service.OrderSummaryReadService orderObligations) {
        this.products = products;
        this.families = families;
        this.gallery = gallery;
        this.productAttributeValues = productAttributeValues;
        this.attributeValueValidator = attributeValueValidator;
        this.references = references;
        this.query = query;
        this.audit = audit;
        this.em = em;
        this.receipts = receipts;
        this.stock = stock;
        this.orderObligations = orderObligations;
    }

    /**
     * actor lấy từ JWT; request là một Product độc lập với SKU/giá riêng và danh sách ID Option.
     * parent_product_id chỉ liên kết Product đã có, metadata không tự sinh tổ hợp hoặc Product con.
     */
    @PreAuthorize(WRITE)
    public AdminProductDetailDto createProduct(Long actor, ProductCreateRequest request) {
        families.beginProductWrite();
        if (request.category_id() != null) references.requireActiveCategory(request.category_id());
        if (request.brand_id() != null) references.requireActiveBrand(request.brand_id());
        validateParent(null, request.parent_product_id());

        String sku = request.sku().trim();
        if (products.existsBySku(sku)) conflict("PRODUCT_SKU_ALREADY_EXISTS");
        String status = request.status() == null ? "DRAFT" : request.status();
        CatalogPolicy.requireProductStatus(status);

        Product product = new Product();
        product.setParentProductId(request.parent_product_id());
        product.setCategoryId(request.category_id());
        product.setBrandId(request.brand_id());
        product.setName(trimToNull(request.name()));
        product.setSlug(trimToNull(request.slug()));
        product.setSku(sku);
        product.setDescription(ProductDescriptionHtml.forStorage(request.description()));
        product.setSellingPrice(request.selling_price());
        product.setCostPrice(request.cost_price());
        product.setStatus(status);

        products.save(product);
        flushOrConflict();

        List<Long> requestedValueIds =
                request.attribute_value_ids() == null ? List.of() : request.attribute_value_ids();
        List<ProductAttributeValue> validatedValues =
                attributeValueValidator.validateCompleteSet(
                        product.getProductId(), status, requestedValueIds);

        replaceAttributeValues(product.getProductId(), validatedValues);
        families.validateFamily(
                product.getParentProductId() == null
                        ? product.getProductId()
                        : product.getParentProductId());
        flushOrConflict();

        audit.record(
                AuditWriteEvent.of(
                        AuditAction.PRODUCT_CREATE,
                        AuditEntityType.PRODUCT,
                        product.getProductId().toString()));
        var initialStock = request.initial_stock();
        if (initialStock != null && initialStock.quantity() > 0) {
            if (!"DRAFT".equals(status) && !"ACTIVE".equals(status)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "PRODUCT_INITIAL_STOCK_STATUS_INVALID");
            }
            receipts.receiveInitialStock(
                    actor,
                    product.getProductId(),
                    initialStock.supplier_id(),
                    initialStock.quantity().intValue(),
                    initialStock.unit_cost(),
                    "ACTIVE".equals(status));
        }
        return query.detailInternal(product.getProductId());
    }

    /**
     * actor từ JWT, productId từ URL; các cờ is...Present cho biết trường nào thật sự được gửi khi
     * PATCH.
     * Trường vắng được giữ nguyên; null được gửi rõ ràng xử lý theo hợp đồng từng trường.
     */
    @PreAuthorize(WRITE)
    public AdminProductDetailDto updateProduct(
            Long actor, Long productId, ProductPatchRequest request) {
        families.beginProductWrite();
        Product product =
                families.lockProductForUpdate(
                        productId,
                        request.isParentProductIdPresent() ? request.getParentProductId() : null);
        var before = new java.util.LinkedHashMap<String, Object>();
        before.put("price", product.getSellingPrice());
        before.put("status", product.getStatus());
        before.put("parent_product_id", product.getParentProductId());
        before.put(
                "attribute_value_ids",
                productAttributeValues.findForFamilyValidation(List.of(productId)).stream()
                        .map(ProductAttributeValue::getOptionId)
                        .sorted()
                        .toList());
        Long oldRootId =
                product.getParentProductId() == null ? productId : product.getParentProductId();

        if (request.isParentProductIdPresent()) {
            validateParent(productId, request.getParentProductId());
            product.setParentProductId(request.getParentProductId());
        }
        if (request.isCategoryIdPresent()) {
            if (request.getCategoryId() != null
                    && !Objects.equals(request.getCategoryId(), product.getCategoryId())) {
                references.requireActiveCategory(request.getCategoryId());
            }
            product.setCategoryId(request.getCategoryId());
        }
        if (request.isBrandIdPresent()) {
            if (request.getBrandId() != null
                    && !Objects.equals(request.getBrandId(), product.getBrandId())) {
                references.requireActiveBrand(request.getBrandId());
            }
            product.setBrandId(request.getBrandId());
        }
        if (request.isNamePresent()) product.setName(trimToNull(request.getName()));
        if (request.isSlugPresent()) product.setSlug(trimToNull(request.getSlug()));
        if (request.isSkuPresent()) {
            String sku = request.getSku().trim();
            if (products.existsBySkuAndProductIdNot(sku, productId)) {
                conflict("PRODUCT_SKU_ALREADY_EXISTS");
            }
            product.setSku(sku);
        }
        if (request.isDescriptionPresent()) {
            product.setDescription(ProductDescriptionHtml.forStorage(request.getDescription()));
        }
        if (request.isSellingPricePresent()) product.setSellingPrice(request.getSellingPrice());
        if (request.isCostPricePresent()) product.setCostPrice(request.getCostPrice());
        if (request.isStatusPresent()) {
            CatalogPolicy.requireProductStatus(request.getStatus());
            product.setStatus(request.getStatus());
        }

        List<Long> currentValueIds =
                productAttributeValues.findForFamilyValidation(List.of(productId)).stream()
                        .map(ProductAttributeValue::getOptionId)
                        .toList();
        // Kiểm tra bộ thuộc tính sau PATCH: dùng danh sách mới nếu được gửi, nếu không giữ các
        // Option đang lưu.
        List<Long> resultingValueIds =
                request.isAttributeValueIdsPresent()
                        ? request.getAttributeValueIds()
                        : currentValueIds;

        List<ProductAttributeValue> validatedValues =
                attributeValueValidator.validateCompleteSet(
                        productId, product.getStatus(), resultingValueIds);

        boolean attributesChanged =
                request.isAttributeValueIdsPresent()
                        && !new HashSet<>(currentValueIds).equals(new HashSet<>(resultingValueIds));
        if (attributesChanged) product.touch();
        if (request.isImagesPresent()) gallery.replaceImages(product, request.getImages());
        if (attributesChanged) {
            replaceAttributeValues(productId, validatedValues);
        }

        // Đổi cha có thể làm cả family cũ và mới thiếu/trùng tổ hợp; phải kiểm tra cả hai trước khi
        // commit.
        families.validateFamily(oldRootId);
        Long newRootId =
                product.getParentProductId() == null ? productId : product.getParentProductId();
        if (!oldRootId.equals(newRootId)) families.validateFamily(newRootId);
        flushOrConflict();

        audit.record(
                AuditWriteEvent.withChanges(
                        AuditAction.PRODUCT_UPDATE,
                        AuditEntityType.PRODUCT,
                        productId.toString(),
                        before,
                        java.util.Map.of(
                                "price",
                                product.getSellingPrice(),
                                "status",
                                product.getStatus(),
                                "attribute_value_ids",
                                resultingValueIds.stream().sorted().toList())));
        return query.detailInternal(productId);
    }

    @PreAuthorize(WRITE)
    public void deleteProduct(Long actor, Long productId) {
        families.beginProductWrite();
        Product product = families.lockProductForUpdate(productId, null);
        if (products.findChildrenForValidation(productId).stream()
                .anyMatch(child -> !child.isDeleted())) {
            conflict("PRODUCT_HAS_CHILDREN");
        }
        if (stock.hasStockForRetirement(productId)) conflict("PRODUCT_HAS_STOCK");
        if (orderObligations.hasOpenProductObligations(productId))
            conflict("PRODUCT_HAS_OPEN_ORDERS");
        product.setDeletedAt(LocalDateTime.now(ZoneOffset.UTC));
        products.save(product);
        em.flush();
        audit.record(
                AuditWriteEvent.of(
                        AuditAction.PRODUCT_DELETE, AuditEntityType.PRODUCT, productId.toString()));
    }

    private void replaceAttributeValues(
            Long productId, List<ProductAttributeValue> validatedValues) {
        productAttributeValues.findForFamilyValidation(List.of(productId)).forEach(em::remove);
        em.flush();
        for (ProductAttributeValue value : validatedValues) {
            productAttributeValues.save(value);
        }
    }

    private void validateParent(Long productId, Long parentProductId) {
        if (parentProductId == null) return;
        if (Objects.equals(productId, parentProductId)) {
            conflict("PRODUCT_PARENT_INVALID");
        }
        Product parent;
        try {
            parent = references.productForUpdate(parentProductId);
        } catch (ResponseStatusException failure) {
            if (failure.getStatusCode().value() == 404) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "PRODUCT_PARENT_NOT_FOUND");
            }
            throw failure;
        }
        if (parent.getParentProductId() != null) {
            conflict("PRODUCT_PARENT_INVALID");
        }
        if (productId != null && !products.findChildrenForValidation(productId).isEmpty()) {
            conflict("PRODUCT_PARENT_INVALID");
        }
    }

    private void flushOrConflict() {
        try {
            em.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Sản phẩm vi phạm ràng buộc khóa duy nhất hoặc khóa ngoại",
                    exception);
        }
    }

    private static String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static void conflict(String message) {
        throw new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
