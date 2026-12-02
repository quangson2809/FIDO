package com.fido.modules.product;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

class ProductCoreHttpTests extends CatalogHttpSupport {
    private Long colorAttribute;
    private final java.util.List<Long> colorOptions = new java.util.ArrayList<>();

    @AfterEach
    void cleanColorValues() {
        for (Long id : products)
            db.update("DELETE FROM product_attribute_values WHERE product_id=?", id);
        for (Long id : colorOptions) db.update("DELETE FROM attribute_options WHERE id=?", id);
        if (colorAttribute != null) db.update("DELETE FROM attributes WHERE id=?", colorAttribute);
    }

    private long colorOption(String value) {
        if (colorAttribute == null) {
            db.update(
                    "INSERT INTO attributes(code,name,is_required,sort_order) VALUES ('COLOR','Color',FALSE,0)");
            colorAttribute =
                    db.queryForObject("SELECT id FROM attributes WHERE code='COLOR'", Long.class);
        }
        db.update(
                "INSERT INTO attribute_options(attribute_id,`value`,label,sort_order) VALUES (?,?,?,0)",
                colorAttribute,
                value,
                value);
        long id =
                db.queryForObject(
                        "SELECT id FROM attribute_options WHERE attribute_id=? AND `value`=?",
                        Long.class,
                        colorAttribute,
                        value);
        colorOptions.add(id);
        return id;
    }

    @Test
    void descriptionIsSanitizedOnDirectCreateAndPatchWithoutRewritingUntouchedLegacyText()
            throws Exception {
        Employee writer = catalogWriter();
        String description =
                "<section class='features arbitrary'><h3>Thông tin</h3>"
                        + "<p style='position:fixed' onclick='' data-align='center' data-indent='2'>"
                        + "<strong>Vải</strong><sup>2</sup><sub>1</sub>"
                        + "<span data-color='forest' data-highlight='sage' data-font='serif'>Mềm</span>"
                        + "<span data-font='unlisted'>Nhẹ</span>"
                        + "<a href='/products'>Xem</a><a href='data:text/plain,marker'>Khác</a></p>"
                        + "<iframe title='omitted'></iframe><script>discarded marker</script></section>";
        Result created =
                call(
                        "POST",
                        "/api/v1/admin/products",
                        writer.token(),
                        Map.of(
                                "sku",
                                "RICH-" + UUID.randomUUID(),
                                "status",
                                "DRAFT",
                                "selling_price",
                                100_000,
                                "description",
                                description));
        assertEquals(201, created.status(), created.body());
        var createdData = created.data().get("data");
        long productId = createdData.get("product_id").asLong();
        products.add(productId);
        String stored =
                db.queryForObject(
                        "SELECT description FROM products WHERE id = ?", String.class, productId);
        assertEquals(stored, createdData.get("description").asText());
        var clean = org.jsoup.Jsoup.parseBodyFragment(stored);
        assertEquals("features", clean.selectFirst("section").className());
        assertEquals("2", clean.selectFirst("p").attr("data-indent"));
        assertEquals("Vải", clean.selectFirst("strong").text());
        assertEquals(2, clean.select("sup, sub").size());
        assertEquals(
                1,
                clean.select("[data-color=forest][data-highlight=sage][data-font=serif]").size());
        assertEquals(1, clean.select("a[href=/products]").size());
        assertEquals(
                0,
                clean.select("iframe,script,[style],[onclick],[data-font=unlisted],a[href^=data:]")
                        .size());
        assertTrue(!stored.contains("discarded marker"));

        String legacy = "  Giữ khoảng trắng\nThông số < 2 mm  ";
        db.update("UPDATE products SET description = ? WHERE id = ?", legacy, productId);
        String path = "/api/v1/admin/products/" + productId;
        Result unrelated = call("PATCH", path, writer.token(), Map.of("selling_price", 120_000));
        assertEquals(200, unrelated.status(), unrelated.body());
        assertEquals(legacy, unrelated.data().get("data").get("description").asText());

        Result updated =
                call(
                        "PATCH",
                        path,
                        writer.token(),
                        Map.of(
                                "description",
                                "<p style='display:none'><u>Đã sửa</u><img src='data:text/plain,marker'></p>"));
        assertEquals(200, updated.status(), updated.body());
        assertEquals(
                "<p><u>Đã sửa</u></p>", updated.data().get("data").get("description").asText());
        Result cleared =
                call(
                        "PATCH",
                        path,
                        writer.token(),
                        java.util.Collections.singletonMap("description", null));
        assertEquals(200, cleared.status(), cleared.body());
        assertEquals(
                null,
                db.queryForObject(
                        "SELECT description FROM products WHERE id = ?", String.class, productId));
    }

    @Test
    void productsOwnTheirSkuAndIntegerVndPriceAndHierarchyStopsAtOneLevel() throws Exception {
        Employee writer = catalogWriter();
        String suffix = UUID.randomUUID().toString().replace("-", "");
        Result parentResponse =
                createProduct(writer, "PARENT-" + suffix, "Parent " + suffix, 125000, null);
        assertEquals(201, parentResponse.status(), parentResponse.body());
        long parentId = parentResponse.data().get("data").get("product_id").asLong();
        products.add(parentId);

        Result childResponse = createProduct(writer, "CHILD-" + suffix, null, 91000, parentId);
        assertEquals(201, childResponse.status(), childResponse.body());
        long childId = childResponse.data().get("data").get("product_id").asLong();
        products.add(childId);

        Result childDetail = call("GET", "/api/v1/admin/products/" + childId, writer.token(), null);
        assertEquals(200, childDetail.status(), childDetail.body());
        var child = childDetail.data().get("data");
        assertEquals(childId, child.get("product_id").asLong());
        assertEquals(parentId, child.get("parent_product_id").asLong());
        assertEquals("CHILD-" + suffix, child.get("sku").asText());
        assertEquals(91000, child.get("selling_price").asLong());
        assertTrue(
                !child.has("name") || child.get("name").isNull(),
                "NULL child fields must not inherit parent values");

        Result parentDetail =
                call("GET", "/api/v1/admin/products/" + parentId, writer.token(), null);
        assertEquals(125000, parentDetail.data().get("data").get("selling_price").asLong());
        assertEquals(
                childId, parentDetail.data().get("data").get("child_product_ids").get(0).asLong());

        String updatedParentSku = "PARENT-UPDATED-" + suffix;
        Result parentUpdate =
                call(
                        "PATCH",
                        "/api/v1/admin/products/" + parentId,
                        writer.token(),
                        Map.of("sku", updatedParentSku, "selling_price", 149000));
        assertEquals(200, parentUpdate.status(), parentUpdate.body());
        assertEquals(updatedParentSku, parentUpdate.data().get("data").get("sku").asText());
        assertEquals(149000, parentUpdate.data().get("data").get("selling_price").asLong());

        Result childAfterParentUpdate =
                call("GET", "/api/v1/admin/products/" + childId, writer.token(), null);
        assertEquals(200, childAfterParentUpdate.status(), childAfterParentUpdate.body());
        assertEquals(
                "CHILD-" + suffix, childAfterParentUpdate.data().get("data").get("sku").asText());
        assertEquals(
                91000, childAfterParentUpdate.data().get("data").get("selling_price").asLong());
        assertEquals(
                parentId,
                childAfterParentUpdate.data().get("data").get("parent_product_id").asLong());

        assertEquals(
                409,
                call(
                                "PATCH",
                                "/api/v1/admin/products/" + parentId,
                                writer.token(),
                                Map.of("parent_product_id", parentId))
                        .status(),
                "Self-parenting must be rejected");
        assertEquals(
                409,
                call(
                                "POST",
                                "/api/v1/admin/products",
                                writer.token(),
                                Map.of(
                                        "parent_product_id",
                                        childId,
                                        "sku",
                                        "GRAND-" + suffix,
                                        "selling_price",
                                        40000,
                                        "status",
                                        "ACTIVE"))
                        .status(),
                "Product nesting beyond one child level must be rejected");
        assertEquals(
                409,
                call(
                                "PATCH",
                                "/api/v1/admin/products/" + parentId,
                                writer.token(),
                                Map.of("parent_product_id", childId))
                        .status(),
                "Re-parenting a root beneath its child must be rejected");
        assertEquals(
                409,
                call("DELETE", "/api/v1/admin/products/" + parentId, writer.token(), null).status(),
                "A Product with child Products must not be deleted");
        assertEquals(
                404,
                call(
                                "POST",
                                "/api/v1/admin/products/" + parentId + "/variants",
                                writer.token(),
                                Map.of("variants", List.of()))
                        .status(),
                "The legacy variant write route must no longer exist");
    }

    @Test
    void skuUniquenessAndStatusAndIntegerPriceAreValidated() throws Exception {
        Employee writer = catalogWriter();
        String sku = "UNIQUE-" + UUID.randomUUID().toString().replace("-", "");
        Result first = createProduct(writer, sku, "First", 100000, null);
        assertEquals(201, first.status(), first.body());
        products.add(first.data().get("data").get("product_id").asLong());

        Result duplicate = createProduct(writer, sku, "Duplicate", 110000, null);
        assertEquals(409, duplicate.status(), duplicate.body());

        Result invalidStatus =
                call(
                        "POST",
                        "/api/v1/admin/products",
                        writer.token(),
                        Map.of(
                                "sku",
                                "BAD-STATUS-" + UUID.randomUUID(),
                                "selling_price",
                                10000,
                                "status",
                                "ON_SALE"));
        assertEquals(400, invalidStatus.status(), invalidStatus.body());

        Result negativePrice =
                call(
                        "POST",
                        "/api/v1/admin/products",
                        writer.token(),
                        Map.of(
                                "sku",
                                "NEGATIVE-" + UUID.randomUUID(),
                                "selling_price",
                                -1,
                                "status",
                                "ACTIVE"));
        assertEquals(400, negativePrice.status(), negativePrice.body());

        Result decimalPrice =
                call(
                        "POST",
                        "/api/v1/admin/products",
                        writer.token(),
                        Map.of(
                                "sku",
                                "DECIMAL-" + UUID.randomUUID(),
                                "selling_price",
                                10000.50,
                                "status",
                                "ACTIVE"));
        assertEquals(400, decimalPrice.status(), decimalPrice.body());

        Result second = createProduct(writer, "OTHER-" + UUID.randomUUID(), "Second", 120000, null);
        assertEquals(201, second.status(), second.body());
        long secondId = second.data().get("data").get("product_id").asLong();
        products.add(secondId);
        Result duplicatePatch =
                call(
                        "PATCH",
                        "/api/v1/admin/products/" + secondId,
                        writer.token(),
                        Map.of("sku", sku));
        assertEquals(409, duplicatePatch.status(), duplicatePatch.body());
    }

    @Test
    void productIdQueriesAndCategoryBrandSlugsUseCanonicalRows() throws Exception {
        Employee writer = catalogWriter();
        CatalogFixture fixture = createCatalog(writer);
        createOperationalWarehouse();
        var adminDetail =
                call("GET", "/api/v1/admin/products/" + fixture.productId(), writer.token(), null);
        var publicDetail =
                call("GET", "/api/v1/catalog/products/" + fixture.productId(), null, null);

        assertEquals(200, adminDetail.status(), adminDetail.body());
        assertEquals(200, publicDetail.status(), publicDetail.body());
        assertEquals(
                fixture.productId(), adminDetail.data().get("data").get("product_id").asLong());
        assertEquals(
                fixture.productId(), publicDetail.data().get("data").get("product_id").asLong());

        String rootToken = root();
        var category =
                call(
                        "POST",
                        "/api/v1/admin/categories",
                        rootToken,
                        Map.of("name", "Category " + UUID.randomUUID()));
        assertEquals(201, category.status(), category.body());
        long categoryId = category.data().get("data").get("category_id").asLong();
        categories.add(categoryId);
        assertTrue(category.data().get("data").get("slug").asText().length() > 0);

        var childCategory =
                call(
                        "POST",
                        "/api/v1/admin/categories",
                        rootToken,
                        Map.of(
                                "parent_category_id",
                                categoryId,
                                "name",
                                "Child " + UUID.randomUUID()));
        assertEquals(201, childCategory.status(), childCategory.body());
        long childCategoryId = childCategory.data().get("data").get("category_id").asLong();
        categories.add(childCategoryId);
        var grandchildCategory =
                call(
                        "POST",
                        "/api/v1/admin/categories",
                        rootToken,
                        Map.of(
                                "parent_category_id",
                                childCategoryId,
                                "name",
                                "Grandchild " + UUID.randomUUID()));
        assertEquals(201, grandchildCategory.status(), grandchildCategory.body());
        long grandchildCategoryId =
                grandchildCategory.data().get("data").get("category_id").asLong();
        categories.add(grandchildCategoryId);

        var categoryCycle =
                call(
                        "PATCH",
                        "/api/v1/admin/categories/" + categoryId,
                        rootToken,
                        Map.of("parent_category_id", childCategoryId));
        assertEquals(409, categoryCycle.status(), categoryCycle.body());

        var duplicateCategory =
                call(
                        "POST",
                        "/api/v1/admin/categories",
                        rootToken,
                        Map.of("name", category.data().get("data").get("name").asText()));
        assertEquals(409, duplicateCategory.status(), duplicateCategory.body());

        String brandName = "Brand " + UUID.randomUUID();
        var brand = call("POST", "/api/v1/admin/brands", rootToken, Map.of("name", brandName));
        assertEquals(201, brand.status(), brand.body());
        long brandId = brand.data().get("data").get("brand_id").asLong();
        brands.add(brandId);
        var duplicateBrand =
                call("POST", "/api/v1/admin/brands", rootToken, Map.of("name", brandName));
        assertEquals(409, duplicateBrand.status(), duplicateBrand.body());
    }

    @Test
    void productPatchUpdatesCategoryBrandPriceStatusAndDeleteUsesProductId() throws Exception {
        Employee writer = catalogWriter();
        CatalogFixture fixture = createCatalog(writer);

        var categoryResponse =
                call(
                        "POST",
                        "/api/v1/admin/categories",
                        writer.token(),
                        Map.of("name", "Updated category " + UUID.randomUUID()));
        assertEquals(201, categoryResponse.status(), categoryResponse.body());
        long newCategoryId = categoryResponse.data().get("data").get("category_id").asLong();
        categories.add(newCategoryId);

        var brandResponse =
                call(
                        "POST",
                        "/api/v1/admin/brands",
                        writer.token(),
                        Map.of("name", "Updated brand " + UUID.randomUUID()));
        assertEquals(201, brandResponse.status(), brandResponse.body());
        long newBrandId = brandResponse.data().get("data").get("brand_id").asLong();
        brands.add(newBrandId);

        String updatedSku = "UPDATED-" + UUID.randomUUID().toString().replace("-", "");
        var updated =
                call(
                        "PATCH",
                        "/api/v1/admin/products/" + fixture.productId(),
                        writer.token(),
                        Map.of(
                                "category_id",
                                newCategoryId,
                                "brand_id",
                                newBrandId,
                                "sku",
                                updatedSku,
                                "selling_price",
                                0,
                                "status",
                                "INACTIVE"));
        assertEquals(200, updated.status(), updated.body());
        var data = updated.data().get("data");
        assertEquals(fixture.productId(), data.get("product_id").asLong());
        assertEquals(newCategoryId, data.get("category_id").asLong());
        assertEquals(newBrandId, data.get("brand_id").asLong());
        assertEquals(updatedSku, data.get("sku").asText());
        assertEquals(0, data.get("selling_price").asLong());
        assertEquals("INACTIVE", data.get("status").asText());

        var invalidStatus =
                call(
                        "PATCH",
                        "/api/v1/admin/products/" + fixture.productId(),
                        writer.token(),
                        Map.of("status", "ON_SALE"));
        assertEquals(400, invalidStatus.status(), invalidStatus.body());

        var decimalPrice =
                call(
                        "PATCH",
                        "/api/v1/admin/products/" + fixture.productId(),
                        writer.token(),
                        Map.of("selling_price", 999.50));
        assertEquals(400, decimalPrice.status(), decimalPrice.body());

        var deleted =
                call(
                        "DELETE",
                        "/api/v1/admin/products/" + fixture.productId(),
                        writer.token(),
                        null);
        assertEquals(204, deleted.status(), deleted.body());
        assertEquals(
                404,
                call("GET", "/api/v1/admin/products/" + fixture.productId(), writer.token(), null)
                        .status());
        assertEquals(
                404,
                call("GET", "/api/v1/catalog/products/" + fixture.productId(), null, null)
                        .status());
    }

    @Test
    void inactiveReferencesMayBeRetainedButNeverNewlyAssigned() throws Exception {
        Employee writer = catalogWriter();
        CatalogFixture fixture = createCatalog(writer);
        long id = fixture.productId();
        db.update("UPDATE categories SET status = 'INACTIVE' WHERE id = ?", fixture.categoryId());
        db.update("UPDATE brands SET status = 'INACTIVE' WHERE id = ?", fixture.brandId());
        assertEquals(
                200,
                call(
                                "PATCH",
                                "/api/v1/admin/products/" + id,
                                writer.token(),
                                Map.of("selling_price", 99000))
                        .status());
        assertEquals(
                200,
                call(
                                "PATCH",
                                "/api/v1/admin/products/" + id,
                                writer.token(),
                                Map.of(
                                        "category_id",
                                        fixture.categoryId(),
                                        "brand_id",
                                        fixture.brandId(),
                                        "selling_price",
                                        98000))
                        .status());
        for (var ref :
                Map.of("category_id", fixture.categoryId(), "brand_id", fixture.brandId())
                        .entrySet()) {
            var body = new HashMap<String, Object>();
            body.put("sku", "INACTIVE-" + UUID.randomUUID());
            body.put("selling_price", 10000);
            body.put(ref.getKey(), ref.getValue());
            assertEquals(
                    409, call("POST", "/api/v1/admin/products", writer.token(), body).status());
        }
        var cleared = new HashMap<String, Object>();
        cleared.put("category_id", null);
        cleared.put("brand_id", null);
        assertEquals(
                200,
                call("PATCH", "/api/v1/admin/products/" + id, writer.token(), cleared).status());
        for (var ref :
                Map.of("category_id", fixture.categoryId(), "brand_id", fixture.brandId())
                        .entrySet()) {
            assertEquals(
                    409,
                    call(
                                    "PATCH",
                                    "/api/v1/admin/products/" + id,
                                    writer.token(),
                                    Map.of(ref.getKey(), ref.getValue()))
                            .status());
        }
        db.update("UPDATE categories SET status = 'ACTIVE' WHERE id = ?", fixture.categoryId());
        db.update("UPDATE brands SET status = 'ACTIVE' WHERE id = ?", fixture.brandId());
        assertEquals(
                200,
                call(
                                "PATCH",
                                "/api/v1/admin/products/" + id,
                                writer.token(),
                                Map.of(
                                        "category_id",
                                        fixture.categoryId(),
                                        "brand_id",
                                        fixture.brandId()))
                        .status());
    }

    @Test
    void deletedChildrenAllowParentDeletionButStillPreventHistoricalReparenting() throws Exception {
        Employee writer = catalogWriter();
        long parent = createCatalog(writer).productId();
        long other = createCatalog(writer).productId();
        Result childResponse =
                createProduct(writer, "CHILD-" + UUID.randomUUID(), "Child", 10000, parent);
        assertEquals(201, childResponse.status(), childResponse.body());
        long child = childResponse.data().get("data").get("product_id").asLong();
        products.add(child);
        assertEquals(
                409,
                call("DELETE", "/api/v1/admin/products/" + parent, writer.token(), null).status());
        assertEquals(
                204,
                call("DELETE", "/api/v1/admin/products/" + child, writer.token(), null).status());
        assertEquals(
                409,
                call(
                                "PATCH",
                                "/api/v1/admin/products/" + parent,
                                writer.token(),
                                Map.of("parent_product_id", other))
                        .status());
        assertEquals(
                204,
                call("DELETE", "/api/v1/admin/products/" + parent, writer.token(), null).status());
        assertEquals(
                parent,
                db.queryForObject(
                        "SELECT parent_product_id FROM products WHERE id = ?", Long.class, child));
    }

    private Employee catalogWriter() throws Exception {
        long roleId = customRole(ensurePermission("CATALOG_WRITE"));
        long readPermissionId = ensurePermission("CATALOG_READ");
        db.update(
                "INSERT INTO role_permissions(role_id,permission_id) VALUES (?,?)",
                roleId,
                readPermissionId);
        return employee(roleId);
    }

    private Result createProduct(
            Employee writer, String sku, String name, long price, Long parentId) throws Exception {
        Map<String, Object> body = new HashMap<>();
        body.put("sku", sku);
        body.put("selling_price", price);
        body.put("status", "ACTIVE");
        if (name != null) body.put("name", name);
        if (parentId != null) {
            body.put("parent_product_id", parentId);
            long parentColor = colorOption("PARENT-" + parentId);
            db.update(
                    "INSERT INTO product_attribute_values(product_id,attribute_id,option_id) VALUES (?,?,?)",
                    parentId,
                    colorAttribute,
                    parentColor);
            body.put("attribute_value_ids", List.of(colorOption("CHILD-" + sku)));
        }
        return call("POST", "/api/v1/admin/products", writer.token(), body);
    }
}
