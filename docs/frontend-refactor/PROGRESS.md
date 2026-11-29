# FIDO — Frontend Refactor Progress

Repository: `quangson2809/FIDO` · Branch duy nhất: `refactor/frontend-architecture`.
Hướng dẫn: [AGENTS](./AGENTS.md), [Context](./FIDO_FE_REFACTOR_CONTEXT.md), [Prompt](./FIDO_FE_REFACTOR_PROMPT.md).

## Checkpoint hiện tại

- Cập nhật: 2026-11-30, Asia/Ho_Chi_Minh.
- Giai đoạn 1–6 DONE. Giai đoạn 7 kiểm tra toàn bộ FE và chuẩn bị push.
- Baseline/HEAD trước refactor: `5b3b76fea4eae68d50baf77643cca0576423b7e3`.
- Worktree sạch khi bắt đầu; thay đổi hiện tại thuộc nhiệm vụ này. Chưa push refactor.
- Skills đã đọc/áp dụng: frontend-engineering, frontend-react, frontend-ui, cloud-environment-runtime, 11-testing-debugging-and-quality (testing-strategy).
- Source thực tế có OTP và initial stock trong tạo sản phẩm; bảo toàn source này, không hồi sinh nghiệp vụ lịch sử.

## Bảy giai đoạn

| Giai đoạn | Trạng thái | Bằng chứng |
|---|---|---|
| 1. Inventory/baseline | DONE | ARCHITECTURE.md; 168 TS/TSX, 35 screen; baseline test, 102 captures |
| 2. Design system | DONE | shared/styles, semantic alias, TS/Vite @, components.json; build/lint/render + 24 visual |
| 3. Primitives | DONE | Consumer thật admin/storefront; UI contract + actual shadcn Button/NativeSelect replacement PASS; 12 visual |
| 4. Composites | DONE | FormField, QueryFeedback, SearchBar, PageHeader, PaginationControls, ImageWithFallback, DialogPanels, toast; không import feature/app; gate bên dưới |
| 5. Business components | DONE | Tất cả feature đã migrate/review; behavior/API/visual theo các lát cắt bên dưới |
| 6. Page/layout/routing | DONE | AppProviders/layout/guards/sidebar, lazy page riêng và ownership mới. Build/lint/boundary/API/render, admin-ux và storefront-browser PASS. 27/27 ảnh khớp pixel và metric |
| 7. Final verification/CI | IN PROGRESS | Full FE gates + visual + final review/push/CI đúng SHA |

## Coverage

| Khu vực | Hiện trạng triển khai | Việc còn lại |
|---|---|---|
| Shared/style | Token/cascade và primitive/composite hoàn thành; không còn shared status mapping/auth import | Audit consumer toàn bộ, boundary checker, cleanup |
| Auth/Profile/Cart | useAuthForm/useProfile, addressForm model, controls chung; giữ CartProvider/LatestMutationQueue vì đã cohesive | Gate PASS, page về feature |
| Catalog | useAdminProductCreate/useAdminProductDetail/useProductDetail, toàn bộ controls catalog/admin metadata/attributes dùng shared, giữ section form và artwork | Gate PASS, page về feature |
| Checkout/Orders | Checkout feature/API/model/types riêng; useCheckout + RecipientForm/CheckoutSummary; useMyOrders/useOrderDetail/useAdminOrderDetail; UI common | Gate PASS, page về feature |
| Inventory | inventoryApi/goodsReceiptApi/supplierApi, operation DTO về types; useInventory/useGoodsReceipts/useSuppliers; controls dùng shared | Gate PASS; 27 visual + 12 form variant captures |
| AdminAccess | customer/staff/access-control/audit API + parser; useStaff/useRoleManagement/usePermissionManagement; controls chung | Gate PASS cùng Inventory |
| Promotion | useVoucherForm, shared controls/table/dialog, giữ issued-term mutation policy | Gate PASS |
| Reports/Dashboard | Shared controls/table + useOperationalReport; giữ SVG/drilldown/timezone, dùng chung formatter tiền cùng contract | Gate PASS, WorkQueue về dashboard |
| Content/Home | useAdminContent/usePublicContent, controls chung; giữ artwork/hero và query page đơn giản | Gate PASS, page về feature |
| App/layout/routes | AppProviders giữ thứ tự, Storefront/AdminLayout, Sidebar/navigation, guards/fallback. Tách tải page, HTTP/types/utils/navigation về shared | Gate PASS |

## Quyết định và giới hạn

- Giữ CSS cascade và token secondary nâu FIDO, thêm semantic alias không ghi đè. Không áp theme mặc định shadcn.
- Dialog native dùng chung lifecycle; Modal và StorefrontDialog giữ khác biệt scroll/backdrop/focus thực tế. Không thay window.confirm.
- Không tạo DataTable/form engine, FilterBar/ConfirmDialog không có nhu cầu mới; bảng dùng primitive trực tiếp. PageHeader chỉ phục vụ mẫu eyebrow/title/description thật sự lặp.
- Nhãn/tone product/inventory/order/account về feature; Badge chỉ nhận presentation. LogoutButton về auth. Không giữ re-export cây cũ.
- Source shadcn thật cùng SHA256/license trong tests/fixtures/shadcn; thử nghiệm sinh dưới .browser-evidence và chỉ đổi boundary UI (variant/cn/Slot), giữ nguyên business. NativeSelect shadcn có wrapper/icon khác DOM: chứng minh contract, không tuyên bố copy-paste mọi component tương thích.
- Field compact chỉ sở hữu border/padding/type; width là layout của consumer. Giữ nguyên computed style; cả bộ form compact 12 captures exact.
- Bảng/chart/artwork, OTP, Stocktake/Correction/OrderOperations panel và các query page ngắn giữ cohesion; không ép hook/wrapper chỉ để chia LOC. Primitive plain dành cho search/gallery/file control và report CSS có thiết kế riêng; action thường dùng variant, action link dùng Button asChild.
- JSX có text node cần bảo toàn (status content và mô tả kỳ report) dùng chuỗi rõ ràng để giữ cả subpixel text shaping sau format.
- AppRoutes giữ khai báo URL tập trung; AdminRoutes chỉ làm route adapter và dynamic import từng feature page. Không tạo thêm route factory/wrapper trống. Category/brand dùng chung AdminCatalogMetadataPage với activeTab, giữ cả hai URL và key/tab remount.
- Không backend/schema/API/business changes. Baseline worktree detached cùng SHA chỉ dùng kiểm thử, không nhánh triển khai thứ hai.

## Test và visual đã chạy

Mọi browser gate dùng HTTP fixture; không phải chứng nhận backend live. Artefact ngoài Git tại `/workspace/.fido-cloud/frontend-refactor/`.

| Lát cắt | Lệnh/phạm vi | Kết quả |
|---|---|---|
| Baseline | npm run lint, build, test:api, test:architecture, test:render, test:selection, test:reports | PASS |
| Baseline | npm run test:browser | FAIL tại BASE-01 sau admin-ux PASS |
| Baseline độc lập | checkout-flow, operational-completion-browser, about-browser-smoke | PASS |
| Baseline visual | 34 routes × 375/768/1440; cố định clock/browser/font Google thật | 102 captures, visual/baseline/manifest.json |
| Giai đoạn 2 | build/lint/render; visual 24 captures | Geometry/style bằng baseline; 23 exact, checkout375 khác 21 pixel mép vòng tròn đã xem crop |
| Giai đoạn 3 | lint/build; test:ui, test:ui-replacement; operational --password-only | PASS |
| Giai đoạn 3 visual | 12 captures | Geometry/style bằng baseline; 11 exact, inventory1440 khác 21 pixel mép nút đã xem crop |
| Giai đoạn 4 | build/lint/render/architecture; admin-ux, checkout-flow, audit-followup-browser, operational-completion-browser | PASS |
| Giai đoạn 5 Promotion/Content/Home/Report/Dashboard | build/lint/reports/render/architecture/API; report-browser, homepage-artwork, about-browser, operational | PASS; visual 21 geometry/style bằng baseline-stable, 20 exact, reports375 khác 15 pixel mép nút đã xem crop |
| Giai đoạn 5 Inventory/AdminAccess | build/lint/API, operational-completion-browser, audit-followup-browser; UI production/replacement | PASS; 27 visual geometry/style bằng baseline, 24 exact; 15/34/21 pixel mép nút/lớp mờ đã xem crop; compact fields 12/12 exact |
| Giai đoạn 5 Checkout/Orders | build/lint/architecture/API/render; checkout-flow, customer-order-cancel-browser, operational-completion-browser | PASS; checkout chạy lại sau tách RecipientForm/Summary PASS; visual 18 geometry/style bằng baseline, 15 exact, 3 ảnh 15/15/36 pixel mép nút/vòng tròn đã xem crop |
| Giai đoạn 5 Catalog | build/lint/test:selection; admin-product-management-browser, admin-attributes-browser, product-detail-cart-contract | PASS; 24/24 visual exact; BASE-01 đã sửa và assertion focus SKU qua |
| Giai đoạn 5 Auth/Profile/Cart | build/lint, storefront-recovery, operational --password-only | PASS; visual 9/9 exact, geometry/style bằng baseline |
| Giai đoạn 4 visual | 24 captures, compare-visual.mjs | Geometry/style bằng baseline; 22 exact; roles375 15 pixel + inventory1440 21 pixel mép nút, crop đã xem; không đổi chữ/bố cục |

Harness chờ h1 thật trước chụp (tránh Suspense/loading); các capture baseline cần sửa điều kiện chờ được chạy trên detached baseline source, không dùng source candidate. Baseline không được thay bằng ảnh candidate. Đã phát hiện metric dashboard768 lấy trước khi report render xong dù PNG đã đúng. Baseline dashboard được chạy lại bằng source gốc detached và readiness mới; cả 3 PNG bằng pixel với bản cũ. `visual/baseline/` giữ nguyên; `baseline-verified/` lưu 3 lần kiểm chứng; `baseline-stable/` chứa 102 captures với metric dashboard được kiểm chứng. Harness nay chờ status loading biến mất, report heading và assert metric trước/sau screenshot bằng nhau. Không dùng candidate sửa baseline. Font manifest SHA256 giúp tái lập; VISUAL_FONTS có thể dùng cache. Script compare xuất diff và metrics, không tự duyệt pixel khác bằng ngưỡng phần trăm.

## Lỗi và blocker

| ID | Hiện tượng/bằng chứng | Xử lý |
|---|---|---|
| BASE-01 | Baseline admin-product-management-browser.mjs:609: focus SKU sau lỗi trùng SKU timeout; setActiveSection và focus cùng rAF trước React commit | ĐÃ SỬA: useLayoutEffect focus sau commit section/errors, giữ assertion; product management PASS |
| ENV-01 | gh API Actions bị Forbidden, không xem được API từ môi trường; GitHub web công khai truy cập được | Tiếp tục toàn bộ local work; sau push kiểm tra run/SHA bằng kênh khả dụng; chưa tuyên bố CI xanh |

## Git/CI và bước tiếp theo

Commit nền tảng `5d915e64` nhóm stages 2–4 cùng consumer/test có gate; chưa push. Auth/cart `239f19a7` có gate độc lập. Catalog `74f422c1` có gate độc lập. Checkout/Orders `a6d1c31e` đã commit sau gate. Inventory/Access `66487e26` có gate độc lập. Promotion/content/report `1f23449d` đã commit sau gate. Stage 6 build chia AdminRoutes từ ~245 kB còn 8,83 kB; page chunks 4,31–26,29 kB (chưa gzip). Final CI chưa chạy cho refactor.

1. Rà soát consumer, lockfile, CSS và bundle production. Chạy toàn bộ gate local tương đương CI.
2. Chụp 102 ảnh cuối và các trạng thái tương tác so với source baseline. Ghi kết quả, sai lệch và quyết định thay component vào ARCHITECTURE.md.
3. Commit kiểm chứng cuối, push đúng nhánh và xác minh CI theo SHA.

Khi tiếp tục: đọc đầy đủ bốn tài liệu, đối chiếu Git/source/evidence, không chạy lại baseline đã có hoặc bỏ qua thay đổi chưa commit. Giữ mọi invariants trong Context.
