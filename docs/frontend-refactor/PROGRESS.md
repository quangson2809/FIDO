# FIDO — Frontend Refactor Progress

Repository: `quangson2809/FIDO` · Branch duy nhất: `refactor/frontend-architecture`.
Hướng dẫn: [AGENTS](./AGENTS.md), [Context](./FIDO_FE_REFACTOR_CONTEXT.md), [Prompt](./FIDO_FE_REFACTOR_PROMPT.md).

## Checkpoint hiện tại

- Cập nhật: 2026-11-30, Asia/Ho_Chi_Minh.
- Giai đoạn 1–6 DONE. Giai đoạn 7 đã qua toàn bộ gate local và visual. GitHub Actions là gate còn lại khi push.
- Baseline/HEAD trước refactor: `5b3b76fea4eae68d50baf77643cca0576423b7e3`.
- Worktree sạch khi bắt đầu. Thay đổi giới hạn trong frontend và checkpoint.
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
| 7. Final verification/CI | CI PASS #606 | Lint/build/architecture/API/render/selection/reports, 17 nhóm browser, About và hai lượt UI contract PASS. 129 cặp ảnh đã đối chiếu. Xem GitHub Actions cho SHA của commit này |

## Coverage

| Khu vực | Hiện trạng triển khai | Việc còn lại |
|---|---|---|
| Shared/style | Token/cascade và primitive/composite hoàn thành; không còn shared status mapping/auth import | Dọn DaisyUI và module rỗng không có tham chiếu. Tailwind quét source ứng dụng. |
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

## Kiểm chứng final

- `npm ci` OK. Gate lint, build, architecture/boundary, API, render, selection và reports PASS trên Node 24.22.3 và 22.23.5. Build manifest xác nhận trang Admin tải chunk riêng. Artifact `final-static.log`, `final-node22.log` và `production-chunks.json`.
- `npm run test:browser` PASS toàn bộ 17 nhóm, gồm test focus SKU tại điểm từng lỗi ở baseline. `node tests/about-browser-smoke.mjs`, `npm run test:ui` và `npm run test:ui-replacement` PASS. Artifact `final-browser.log`. Các luồng chạy với HTTP fixture.
- Đã xóa dependency DaisyUI vì cây source và CSS không nạp plugin/class của nó. Đã xóa `summaryFields.ts` vì file chỉ có comment và `export {}` cùng kết quả tìm kiếm không có consumer. Tailwind giới hạn quét `src` và `index.html`. CSS entry production 79,08 kB trước gzip.
- Chromium 156.0.8078.79, thời gian cố định và font gốc có SHA256. 34 route × 375/768/1440 px cho 102 cặp ảnh. Tất cả khớp kích thước, hình học và computed style. 95 ảnh khớp pixel. 27 cặp ảnh trạng thái gồm admin login, menu hover/keyboard, giỏ trống, dialog/disabled/focus, validation, xác nhận checkout, loading và lỗi catalog. 26 ảnh khớp pixel, cả 27 bộ đo khớp baseline. Không phát hiện tràn ngang trong 129 lần chụp candidate.
- Đối chiếu trực tiếp với `visual/baseline-stable` và `visual/baseline-states`. Bản trạng thái được chụp trên checkout detached `5b3b76fe` bằng cùng kịch bản. `visual/final-routes/comparison.json`, `pixel-review.png` và `visual/final-states/comparison.json` lưu kết quả và ảnh diff. Lượt xác minh fixture sau dọn code có 15/15 ảnh khớp từng pixel với candidate.

| Ảnh có chênh pixel | Số pixel | Vùng đã xem |
|---|---:|---|
| orders-1-375 | 15 | Mép nút ở header |
| checkout-375 | 21 | Mép vòng tròn bước checkout |
| admin-orders-375, admin-suppliers-375, admin-reports-375 | 15 mỗi ảnh | Mép select điều hướng |
| admin-customers-1-375 | 34 | Mép/lớp mờ sau dialog |
| admin-inventory-1440 | 21 | Mép nút ở header |
| catalog-error-375 | 3 | Mép nút thử lại |

## Lỗi và blocker

| ID | Hiện tượng/bằng chứng | Xử lý |
|---|---|---|
| BASE-01 | Baseline admin-product-management-browser.mjs:609: focus SKU sau lỗi trùng SKU timeout; setActiveSection và focus cùng rAF trước React commit | ĐÃ SỬA: useLayoutEffect focus sau commit section/errors, giữ assertion; product management PASS |
| ENV-01 | API Actions trả 403 từ proxy môi trường | Trang Actions công khai truy cập được và hiển thị SHA của từng run |

## Git và CI

| Commit | Phạm vi |
|---|---|
| `5d915e64` | Design system, primitives và composites |
| `239f19a7` | Auth, hồ sơ và cart |
| `74f422c1` | Catalog, tạo sản phẩm và focus SKU |
| `a6d1c31e` | Checkout và orders |
| `66487e26` | Inventory và admin access |
| `1f23449d` | Promotion, content, home và report |
| `bc1535bc` | Ownership, app shell, route và boundary check |
| Commit kiểm chứng cuối | Dọn code/dependency, xác minh visual và tài liệu |

CI chạy workflow Frontend verification trên push nhánh này. Kết quả và SHA thực tế ở [GitHub Actions](https://github.com/quangson2809/FIDO/actions?query=branch%3Arefactor%2Ffrontend-architecture). Bản ghi này được commit sau gate local, trước khi workflow nhận SHA từ push.

## Hoàn thiện sau review

Baseline của đợt này là `12ac518e`. [Frontend verification #606](https://github.com/quangson2809/FIDO/actions/runs/46289604200) đã thành công tại SHA đó. Bước report calculation bị bỏ qua theo điều kiện của workflow cũ. Bằng chứng visual của đợt trước nằm tại `/workspace/.fido-cloud/frontend-refactor/visual/`.

- Kiểm chứng visual — Bộ chụp và bộ so sánh dùng chung danh sách route, kịch bản và viewport. Lượt chụp xóa manifest cũ trước khi bắt đầu. Lượt so sánh từ chối thiếu, trùng, sai route/viewport, tràn ngang và dữ liệu ảnh không hợp lệ. Lệnh `node --test tests/compare-visual.test.mjs` PASS 12 ca. Chế độ subset yêu cầu chọn route rõ ràng.
- CI — Workflow cấu hình chạy report calculation, UI contract, replacement và chụp/đối chiếu baseline cố định. Kết quả CI của đợt này sẽ được ghi sau push. Bước tiếp theo là chuyển selector CSS, kiểm chứng replacement trên route thật và tổ chức lại Catalog.
- CSS và primitive — Chuyển shadow/hover của nút và link nền xanh sang class rõ nghĩa, chuyển cỡ chữ và màu chữ storefront về utility tường minh. Variant `filled` mô tả kiểu hiển thị, `outline` và `fieldVariants` tiếp tục dùng được. Giữ khác biệt của nhãn trang đăng nhập admin. Build/typecheck xác nhận mọi consumer Button đã chuyển variant. So sánh đủ ảnh đang chạy trên bản sao nguồn cố định.
- Replacement — PASS hai luồng trên route thật ở 375/768/1440 px với cùng source consumer. Dấu hiệu DOM của Button và NativeSelect upstream được assert trực tiếp. Test so sánh vùng control và payload, thao tác bằng bàn phím và giữ phản hồi HTTP để kiểm trạng thái disabled. Bằng chứng tại `frontend/.browser-evidence/ui-replacement/route-contracts.json`. Bản thử dùng `display: contents` cho wrapper select và giữ mũi tên native của FIDO.
- Catalog — Categories, Brands và Attributes dùng chung `useAdminCatalogMeta` cho tải, lỗi và khóa mutation. Request đọc bị hủy khi đổi trang hoặc có yêu cầu mới. Hai bảng metadata dùng chung nhóm thao tác. Bản nháp tạo/đổi tên/sửa thuộc tính khớp với vòng đời của thao tác. Hai form tạo dùng `Card asChild`. Browser PASS quyền đọc, hủy xác nhận xóa, giữ bản nháp khi rename báo lỗi, retry, đổi route và thứ tự thuộc tính vượt giới hạn số nguyên an toàn. Bộ vận hành PASS đổi trạng thái danh mục/thương hiệu.
- Rà thêm — Nhóm sáu trường nhận hàng thành một `RecipientDraft` vì chúng cùng được thay khi chọn địa chỉ đã lưu. Các bước báo giá, khóa giỏ và đặt hàng tiếp tục do `useCheckout` điều phối. Giữ riêng các luồng tải metadata, chỉnh sản phẩm và upload ảnh. Giữ các mẫu tiêu đề có thanh hành động và bảng nghiệp vụ theo đặc thù của trang.
- Visual — Lượt đầu phát hiện Tailwind Merge bỏ class chữ nhỏ khi Button nhận thêm utility màu chữ. Đã đổi tên class theo ngữ nghĩa để tránh trùng với nhóm `text-*`. Lượt chụp lại đến từ bản sao nguồn cuối cùng. Đã ghim cả bốn font theo commit upstream, xác nhận hash thực tế, kiểm tra 13 ca comparator.

- Kiểm chứng `1d29503a` — Node 22 PASS lint/build, UI contract, replacement, 13 ca comparator, toàn bộ browser suite và About smoke. Lượt visual local từ cây Git tách biệt đạt 129/129 bộ đo và kích thước, 122 cặp trùng pixel. Test hover nút giỏ giữ nguyên style. [CI #607](https://github.com/quangson2809/FIDO/actions/runs/46351002215) PASS UI contract/replacement và report calculation, FAIL ở bước chụp baseline. Trang công khai chỉ hiện bước lỗi.
- Ổn định harness — Một lượt local song song từng ghi nhận layout đổi trong lúc chụp. CI dùng production build tĩnh để loại dev server và HMR khỏi đường chụp. Chụp lại tối đa ba lần khi bộ đo trước/sau ảnh khác nhau, vẫn báo lỗi nếu không ổn định. Thông báo lỗi CI ghi rõ phase, route/viewport và số ảnh đã hoàn tất. Bộ route con Orders và Admin Reports chạy trên cả baseline và candidate, khớp toàn bộ bộ đo ở ba viewport.
- Parity production — Giá trị màu viền trường đăng nhập ở opacity 20% chênh phần thập phân OKLab khi thay literal bằng token. PNG khi đó vẫn trùng từng pixel. Giữ literal đặt tại `fieldVariants` cho trường hợp này để bảo toàn cả giá trị CSS tính toán. Lượt kiểm tra lại `/login` khớp từng pixel và bộ đo ở 3 viewport.

### Kết quả kiểm chứng production

- Node 22 và Chromium 156.0.8078.79. Baseline `12ac518e`, candidate `08d6ec88`. Đủ 102 cặp ảnh route và 27 cặp ảnh trạng thái tại 375, 768 và 1440 px. Cả 129 cặp khớp kích thước và bộ đo hình học/style, không ghi nhận tràn ngang. Có 125 cặp khớp từng pixel.
- Sai khác đã xem trên ảnh gốc và diff gồm mép nút Orders ở 375 px (4 pixel), mép select điều hướng Admin Categories và Inventory History ở 375 px (15 pixel mỗi ảnh), lớp mờ sau dialog Admin Customer ở 375 px (34 pixel). Lượt kiểm thử hover riêng xác nhận nút giỏ hàng giữ nền, bóng, transform và filter.
- Bằng chứng local nằm dưới `/workspace/.fido-cloud/frontend-followup/`. Xem `corrected-preview-routes/comparison.json`, `corrected-preview-states/comparison.json`, `preview-diff-review.png`, `ui-node22-final.log` và `browser-full.log`.
- Phạm vi còn lại gồm các selector gallery và một số quy tắc nền/trắng dùng chuỗi class trong `base.css` và `product-display-responsive.css`. Các selector này nằm ngoài nhóm đã di chuyển và tiếp tục cần kiểm tra khi sửa các consumer tương ứng. CI lưu pixel diff để duyệt. Giao tiếp API trong các luồng kiểm thử dùng HTTP fixture.

### CI và bàn giao đợt bổ sung

- [Frontend verification #609](https://github.com/quangson2809/FIDO/actions/runs/46352187479) **PASS** trên SHA `08d6ec881397ce83d46d85038e12835f0668bc4d`. Cả ba job thành công. Workflow chạy lint, typecheck, build, API/architecture/render/selection, report calculation, browser regression, UI contract, replacement và đối chiếu đủ 129 cặp ảnh production.
- [Artifact UI và visual](https://github.com/quangson2809/FIDO/actions/runs/46352187479/artifacts/15347127034) chứa các ảnh, manifest, diff, kết quả so sánh và `route-contracts.json`. Chênh lệch pixel được ghi kèm kết quả để duyệt. Kiểm tra CI đã xác nhận phạm vi, kích thước và bộ đo hình học/style.
- Commit ghi nhận kết quả này chỉ cập nhật `PROGRESS.md`. Nội dung Frontend và workflow đã được xác minh ở SHA trên.

### Ảnh hero và danh mục trang chủ

- Dùng ImageGen, `frontend-engineering`, `frontend-react`, `frontend-ui` và `designer-critique-composition` cho bộ ảnh người mẫu theo tông xanh rừng, ô liu và kem. Ba ảnh hero có hai kích cỡ WebP. Bốn ảnh riêng phục vụ Áo, Quần, Giày dép và Phụ kiện. Các danh mục khác dùng ảnh phối đồ theo nhóm hoặc ảnh bộ sưu tập chung.
- `HomeHero` giữ điều khiển carousel. `HomeCategoryShowcase` dùng `resolveCategoryBanner` để chọn ảnh dựa trên tên danh mục và giữ luồng tải sản phẩm. `ImageWithFallback` nhận thêm thông số ảnh responsive qua props tùy chọn.
- PASS lint các file TypeScript đã sửa, typecheck frontend và Playwright trang chủ. Playwright kiểm tra tải ảnh WebP, autoplay, tạm dừng, reduced motion, link danh mục và bố cục ở 390, 768 và 1280 px. Ảnh kiểm chứng ở `frontend/.browser-evidence/homepage-banners-*.png`. Phạm vi browser chỉ gồm trang chủ và các link danh mục được bài test mở.


### Trình soạn thảo mô tả sản phẩm

- Tiptap nằm trong composite `RichTextEditor`, dùng chung hợp đồng chuỗi HTML cho tạo và sửa sản phẩm. DOMPurify dùng ở editor/renderer, Jsoup dùng ở service backend. Cập nhật các trường khác không ghi lại mô tả cũ. Cột TEXT và API giữ hợp đồng hiện tại.
- Bộ Backend MySQL theo `[product-create-focus]`, kiểm tra Java format, lint, build, architecture/render/API smoke, admin UX, checkout/vận hành và browser storefront đã qua local. Bài thay editor thật bằng textarea giả lập xác nhận cùng form tạo và sửa gửi/đọc chuỗi HTML.
- Tiptap không nằm trong closure tải tĩnh của storefront hay trang chi tiết quản trị. Entry tăng 65 B, chi tiết storefront tăng khoảng 12,4 KB gzip, editor sau khi tải trang chi tiết admin khoảng 129,3 KB gzip. Bằng chứng gồm manifest và `bundle-comparison.json` ở `/workspace/.fido-cloud/rich-text/`.
- Bỏ form sửa trùng trong phần đọc chi tiết sản phẩm. Luồng sửa dùng form đang được mount tại `AdminProductDetailPage`. Nội dung đọc dùng renderer chung.
- Visual production tại 375, 768 và 1440 px cho ba route tạo, đọc admin và đọc storefront. Sáu cặp ở hai trang đọc trùng pixel. Ba cặp form tạo thay đổi theo chiều cao và vùng điều khiển của editor. Cả chín capture giữ chiều rộng viewport. Ảnh và kết quả nằm tại `editor-baseline/`, `editor-candidate/` và `visual-comparison.log`. Bài browser có ảnh editor đã định dạng và kiểm tra trên mobile.
- Mốc visual `fb10dfdc` ghi nhận vùng editor mới đã xem trên ba viewport và bộ ảnh trang chủ được duyệt ở đợt trước. Workflow vẫn đối chiếu đủ route, state và viewport. CI backend chạy trên nhánh này để thực thi kiểm thử POST/PATCH thật qua MySQL.
- Ca rà soát HTML cũ cho thấy Tiptap thêm đoạn rỗng sau một `section` ở cuối tài liệu. Đã tắt `TrailingNode`. Bài browser lưu giá sau khi sửa rồi undo mô tả chứa ảnh và chú thích. PATCH bỏ qua trường mô tả và dữ liệu gốc giữ nguyên. Form tạo khớp từng pixel với mốc editor ở cả ba viewport sau bản sửa. Xem `undo-regression.log`, `legacy-editor.log` và `after-undo-fix/comparison.json` trong thư mục bằng chứng.
- Bài kiểm tra toolbar bổ sung xác nhận trạng thái nút, đánh dấu và bỏ định dạng, kiểu đoạn, hai loại danh sách, trích dẫn, mã, bốn kiểu căn lề, thụt lề, màu chữ, nền và phông. Xem `editor-toolbar.log`. Bài thay editor kiểm tra dấu hiệu DOM của implementation thay thế trên cả hai form và xác nhận payload HTML đi qua ranh giới component.

#### Thời gian tải đo trên trình duyệt

Chromium 156 ở viewport 390 px, cache lạnh, mạng mô phỏng 1,6 Mbit/s và độ trễ 60 ms. Build production `d4e34733` và `d60ec9e7` dùng cùng fixture HTTP, chạy luân phiên bảy lượt mỗi route và mỗi bản. Số liệu là trung vị. Mốc sẵn sàng nhập được ghi khi trường xuất hiện trong DOM. Đây là phép đo local với fixture, thời gian thực tế phụ thuộc thiết bị, mạng và dữ liệu.

| Mốc | Trước | Sau |
|---|---:|---:|
| Trang chi tiết storefront hiện mô tả | 1.460 ms | 1.453 ms |
| Trang chi tiết quản trị hiện tiêu đề | 1.538 ms | 1.646 ms |
| Từ bấm Chỉnh sửa đến khi trường mô tả hiện | 7 ms | 811 ms |
| Từ mở trang tạo đến khi trường mô tả hiện | 1.506 ms | 2.392 ms |

Trong cả bảy lượt, storefront và chế độ đọc chi tiết quản trị chỉ tải các chunk cần cho phần đọc. Chunk editor tải khi mở form tạo hoặc bấm Chỉnh sửa. Xem `load-performance.json` để kiểm tra từng lượt, khoảng dao động và số byte tải thực tế.

#### CI và phạm vi kiểm chứng

- [Frontend verification #612](https://github.com/quangson2809/FIDO/actions/runs/46394363509) **PASS** trên `d60ec9e75adc75fa72873b04969347ef1d9a18b3`. Ba job thành công, gồm lint/typecheck/build, smoke tests, Playwright theo `[product-create-focus]`, UI contract/replacement, ca lỗi của bộ so sánh và đối chiếu đủ 129 cặp visual production.
- [Backend verification #1004](https://github.com/quangson2809/FIDO/actions/runs/46394363572) **PASS** trên cùng SHA. Job Backend MySQL chạy nhóm test kiến trúc, tạo sản phẩm, tồn đầu kỳ và HTTP POST/PATCH mô tả. Job `backend-runtime` có điều kiện dành cho nhánh khác và được GitHub đánh dấu bỏ qua.
- [Ảnh kiểm thử browser](https://github.com/quangson2809/FIDO/actions/runs/46394363509/artifacts/15364689272) gồm `admin-rich-text-editor.png`. [Artifact UI và visual](https://github.com/quangson2809/FIDO/actions/runs/46394363509/artifacts/15365609537) gồm ảnh, manifest và báo cáo so sánh cho route/state. `ci-verification.json` lưu lần xác nhận SHA và trạng thái từ GitHub.
- Phạm vi dữ liệu cũ được kiểm chứng bằng fixture văn bản thuần, HTML lồng nhau và HTML chứa ảnh/chú thích. Renderer HTML chạy trong trình duyệt của SPA. Kiểm thử render Node xác nhận văn bản thuần và khung nội dung HTML. Commit ghi nhận kết quả này chỉ thay đổi `PROGRESS.md`, với source và workflow cùng nội dung tại SHA đã qua CI.
