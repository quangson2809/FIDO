# Kiến trúc Frontend FIDO

Storefront và Admin dùng chung nền React, TypeScript, Vite, Tailwind và Axios. App ghép các route, layout và provider. Feature sở hữu màn hình, trạng thái, quy tắc hiển thị và API của mình.

```text
src/
  main.tsx                         StrictMode, BrowserRouter và CSS entry
  app/
    App.tsx
    providers/AppProviders.tsx     AuthSession → Toast → Cart
    routes/
      AppRoutes.tsx                URL, redirect cũ và Suspense
      AdminRoutes.tsx              Tham số, quyền và import lazy theo trang
      RouteGuards.tsx              Guard đăng nhập và quản trị
      RouteFallback.tsx
    layouts/
      storefront/                  StorefrontLayout, StorefrontHeader, StorefrontFooter
      admin/                       AdminLayout, AdminSidebar, adminNavigation
  shared/
    ui/                            Cấp 1, primitive HTML và variant
    components/                    Cấp 2, composition dùng chung
    styles/                        index, theme, base, admin, product-display-responsive
    api/                           apiClient, apiError, storefrontError, types
    forms/                         DirtyFormProvider và dirtyFormContext
    hooks/useRemoteQuery.ts
    navigation/paths.ts
    config/env.ts
    utils/                         cn, URL ảnh, tiền và thời gian Việt Nam
  features/
    <feature>/
      pages/                       Entry point của từng màn hình
      components/                  Cấp 3, UI theo nghiệp vụ
      hooks/                       Điều phối state và mutation khi cần
      model/                       Thuật toán, validation và nhãn nghiệp vụ
      api/                         Endpoint và parse response
      types.ts                     DTO và kiểu dữ liệu feature
```

Chỉ tạo thư mục khi feature có trách nhiệm tương ứng. `auth/session` và `cart/context` giữ provider cùng state dùng chung trong feature. URL nằm tại `shared/navigation/paths.ts` khi nhiều consumer cần cùng đường dẫn.

| Feature | Điểm bắt đầu | Trách nhiệm |
|---|---|---|
| `auth` | `AuthPage.tsx`, `ProfilePage.tsx`, `AccountRecoveryPage.tsx` | Phiên, OTP, hồ sơ và địa chỉ |
| `catalog` | `CatalogPage.tsx`, `ProductDetailPage.tsx`, `AdminProductsPage.tsx`, `AdminProductCreatePage.tsx` | Tìm kiếm, bộ lọc, SKU theo màu/cỡ, tạo/sửa/ảnh, metadata và thuộc tính |
| `cart` | `CartProvider.tsx`, `CartDrawer.tsx` | Đồng bộ giỏ có đăng nhập, hàng đợi mutation, lock và revision |
| `checkout` | `CheckoutPage.tsx`, `OrderSuccessPage.tsx` | Địa chỉ, voucher, báo giá, xác nhận và đặt đơn COD |
| `orders` | `MyOrdersPage.tsx`, `OrderDetailPage.tsx`, `AdminOrdersPage.tsx`, `AdminOrderDetailPage.tsx` | Đơn hàng, hủy, COD, trả hàng, lịch sử và DTO đơn dùng chung |
| `inventory` | `AdminInventoryPage.tsx`, `AdminInwardPage.tsx`, `AdminSuppliersPage.tsx` | Tồn kho, kiểm kê, phiếu nhập, điều chỉnh, nhà cung cấp |
| `adminAccess` | `AdminCustomersPage.tsx`, `AdminStaffPage.tsx`, `AdminRolesPage.tsx`, `AdminAuditPage.tsx` | Khách hàng, nhân viên, vai trò, quyền và audit |
| `promotion` | `AdminVouchersPage.tsx`, `VoucherForm.tsx` | Vòng đời voucher và điều khoản đã phát hành |
| `report` | `AdminReportsPage.tsx`, `ReportTabs.tsx` | Query báo cáo, biểu đồ, drill-down và timezone |
| `dashboard` | `AdminDashboardPage.tsx`, `AdminWorkQueue.tsx` | Tổng quan theo quyền và việc vận hành cần xử lý |
| `content` | `AboutPage.tsx`, `PolicyPage.tsx`, `AdminContentPage.tsx` | Trang công khai và xuất bản nội dung |
| `home` | `HomePage.tsx`, `HomeHero.tsx`, `HomeCategoryShowcase.tsx` | Hero, artwork và rail danh mục |

`AdminCatalogMetadataPage` phục vụ hai URL danh mục và thương hiệu thông qua tab của route. Hook `useAdminCatalogMeta` phục vụ danh mục, thương hiệu và thuộc tính. Hook quản lý tải, lỗi và khóa ghi, còn mỗi trang sở hữu bản nháp và thao tác của mình. Customer detail dùng chung trang danh sách vì hiển thị bằng modal trên danh sách. Form tạo sản phẩm giữ các vùng thông tin liên quan cùng file. Hook `useAdminProductCreate` giữ vòng đời tạo, nhập tồn đầu kỳ và thử tải ảnh lại. Bảng, chart SVG, artwork, OTP và panel kho/đổi trả giữ phần render đặc thù bên cạnh logic có cùng trách nhiệm.

## Ba cấp UI

| Cấp | Thành phần | Cách dùng |
|---|---|---|
| 1 | Button, Input, Textarea, Label, NativeSelect, Checkbox, Card, Badge, Dialog, Table parts, Pagination | Props/ref theo phần tử native, variant hành động/trường nhập, `Button asChild` khi hành động là link |
| 2 | FormField, QueryFeedback, SearchBar, PageHeader, PaginationControls, ImageWithFallback, DialogPanels, toast | Truyền label, dữ liệu hiển thị và callback từ consumer |
| 3 | AdminProductCreateForm, RecipientForm, CheckoutSummary, OrderOperationsPanel, StocktakePanel, RoleManagementPanel, VoucherForm và các component theo feature | Hiểu quyền, DTO và trạng thái tương ứng. Dùng trực tiếp primitive cho control đặc thù |

`FormField` dùng ID ổn định cho label, control và lỗi. `Dialog` quản lý modal native. `DialogPanels` giữ hai cách trình bày Admin và Storefront, gồm các tùy chọn khóa cuộn, focus và backdrop. Nhãn trạng thái thuộc model của từng feature. Bảng dùng Table trực tiếp để feature sở hữu cột, quyền thao tác và phân trang server.

`shared/styles/index.css` nạp Tailwind, token FIDO, style nền và responsive sản phẩm. Tailwind quét `src` và `index.html`. CSS Admin và About được tải theo layout/page. Dùng token trong `theme.css`, variant trong `controlVariants.ts` và utility tại consumer cho bố cục. Kiểu `compact` dùng chung border, padding và chữ. Consumer quyết định chiều rộng. Button giữ các variant chuẩn gồm `outline`. Kiểu `filled` sở hữu nền, chữ và hiệu ứng nâng nút. `small-text` và `muted-on-dark` biểu thị trực tiếp kiểu chữ storefront.

### Thay primitive bằng source shadcn/ui

1. Đọc primitive và các consumer trước khi chọn source. `components.json` đặt alias UI, composition, hook và `cn` theo cây hiện tại.
2. Làm bản thay thử tại ranh giới `shared/ui`. Ghép token/variant FIDO vào source, kiểm tra props, ref, slot và semantic DOM. Với form và dialog, thử submit, disabled, Tab, Escape và restore focus.
3. Chạy `npm run test:ui` và các luồng dùng component. So sánh cả Admin lẫn Storefront ở viewport phù hợp.

`npm run test:ui-replacement` chạy UI contract và so sánh hai luồng thật tại `/admin/catalog/categories` và `/checkout` ở 375, 768 và 1440 px. Test giữ hash, URL và giấy phép upstream trong `tests/fixtures/shadcn/`. Vite chỉ thay module primitive và assert dấu hiệu DOM của cả hai implementation upstream. Bản thử ghép variant, `cn` và Radix Slot ở lớp UI. Wrapper select giữ trong DOM với `display: contents`, giữ mũi tên native và prop `size` dạng số. Test so sánh bố cục control, bàn phím, trạng thái disabled và payload với production bằng cùng mã consumer. CI lưu kết quả trong `ui-replacement/route-contracts.json`.

### Mô tả sản phẩm có định dạng

`RichTextEditor` là composite cấp 2. Form cấp 3 truyền `label`, chuỗi `value`, `onChange` và `disabled`. Form tải editor khi tạo sản phẩm hoặc vào chế độ chỉnh sửa. `RichTextContent` dùng chung cho storefront và phần xem lại ở admin.

Chọn Tiptap 3.35.1 để dùng các node, mark, selection và history của ProseMirror với Button, Input và NativeSelect hiện có. Quill 2 có `getSemanticHTML` và dùng Delta trong editor. Lexical có editor state dạng JSON và các plugin React. Cả hai đều khả thi, nhưng Tiptap cho phép khai báo cách đọc/ghi HTML ngay ở các extension cần thiết cho mô tả cũ. [Tiptap](https://tiptap.dev/docs/editor/extensions/overview) · [Quill](https://quilljs.com/docs/delta) · [Lexical](https://lexical.dev/docs/concepts/editor-state)

Frontend dùng DOMPurify khi mở nội dung HTML, xử lý clipboard và hiển thị. Backend dùng Jsoup để làm sạch mô tả được gửi qua POST hoặc PATCH trước khi ghi. Cùng danh sách thẻ định dạng, link HTTPS hoặc đường dẫn nội bộ và các giá trị `data-*` hữu hạn cho căn lề, thụt lề, màu, nền và phông chữ. Kiểu hiển thị nằm trong CSS của FIDO. Giữ các nhóm lớp và ảnh hợp lệ đã được dùng ở nội dung cũ. Chuỗi văn bản thuần giữ xuống dòng. Mở editor rồi lưu thay đổi ở trường khác sẽ giữ nguyên mô tả trong cơ sở dữ liệu. Bản ghi HTML được hiển thị trong trình duyệt của SPA. Lượt render Node dùng trong smoke test hiển thị nội dung văn bản thuần và phần khung của mô tả HTML.

Đo JavaScript gzip bằng manifest Vite trước và sau sửa. Entry chung tăng 65 B. Trang chi tiết storefront tăng khoảng 12,4 KB sau khi thêm sanitizer. Mở editor sau khi tải trang chi tiết admin cần khoảng 129,3 KB gzip. Form tạo tải thêm khoảng 142,2 KB gzip khi mở editor vì chưa tải sanitizer cùng trang. Chunk Tiptap nằm ngoài closure tải tĩnh của storefront và trang chi tiết admin. Số đo mô tả dung lượng, chưa bao gồm thời gian mạng và thực thi.

## Phụ thuộc và tải trang

`app` ghép feature và shared. Feature gọi API qua module API của mình và dùng chung HTTP client. Model chỉ xử lý dữ liệu thuần. Danh sách file công khai được duy trì trong `tests/dependency-boundaries.mjs` cho những điểm nối hiện có, như checkout lấy giỏ/địa chỉ, catalog chọn nhà cung cấp và dashboard đọc báo cáo/đơn/kho. Gate kiểm tra import tĩnh, dynamic, type, alias và chu trình.

Admin giữ thứ tự provider, guard và vùng bảo vệ form đang sửa. Route adapter tải từng trang bằng dynamic import. Manifest Vite có 18 dynamic import của admin. Với cùng môi trường build, closure JavaScript của `/admin/products` từ 193,8 xuống 155,7 kB gzip, còn entry chung từ 134,1 lên 144,7 kB gzip. Adapter admin từ 244,5 xuống 8,8 kB trước gzip. Kiểm tra closure đã xác nhận trang danh sách sản phẩm tải riêng khỏi Staff, Vouchers, Orders và Reports.

## Kiểm chứng

Chạy từ `frontend/` với Node 22 trở lên và Chromium của Playwright.

```sh
npm ci
npx playwright install chromium
npm run lint
npm run build
npm run test:architecture
npm run test:api
npm run test:render
npm run test:selection
npm run test:reports
npm run test:browser
node tests/about-browser-smoke.mjs
npm run test:ui
npm run test:ui-replacement
```

Visual mặc định chụp 34 route tại 375, 768 và 1440 px. Dùng `npm run test:visual -- --states` cho chín trạng thái tương tác. Harness dùng HTTP fixture, thời gian cố định và font ghim theo commit upstream và SHA256. Có thể cấu hình `CHROMIUM_EXECUTABLE_PATH` và `VISUAL_FONTS` để dùng browser hoặc font cache có sẵn.

CI chụp lại baseline `fb10dfdc` và candidate trên cùng runner bằng cùng harness. Harness phục vụ production build tĩnh và xác nhận bộ đo trước và sau mỗi lần chụp trùng nhau. Để chạy local, đặt `VISUAL_APP_ROOT` tới thư mục frontend của checkout baseline đã cài dependency, bỏ biến này khi chụp candidate và đặt `VISUAL_PHASE` khác nhau. `VISUAL_EVIDENCE` chọn thư mục kết quả. Các lệnh so sánh chạy từ `frontend/`.

```sh
node --test tests/compare-visual.test.mjs
node tests/compare-visual.mjs BASELINE_ROUTES CANDIDATE_ROUTES
node tests/compare-visual.mjs BASELINE_STATES CANDIDATE_STATES --states
```

Chế độ mặc định yêu cầu đủ toàn bộ phạm vi của suite. Để kiểm tra tập con, đặt `VISUAL_ROUTES='["/checkout"]'` khi chụp và truyền `--routes /checkout` khi so sánh. Mỗi route đã chọn phải có đủ ba viewport. CI chặn ảnh thiếu, trùng, hỏng, sai viewport, tràn ngang và khác bộ đo hình học/style. CI lưu ảnh, manifest, diff và `comparison.json` trong artifact `frontend-ui-and-visual-evidence` để xem sai khác pixel. Có thể thêm `--exact` khi cần chặn mọi sai khác pixel. Kiểm thử API và UI trong workflow dùng HTTP fixture.

Lỗi có sẵn khi focus SKU trùng đã được sửa bằng cách focus sau khi React mở phần chứa trường lỗi. Product-management regression kiểm tra assertion ban đầu. Bằng chứng theo từng giai đoạn, sai lệch và tình trạng CI nằm trong [PROGRESS.md](../docs/frontend-refactor/PROGRESS.md).

## Inventory tại baseline


Baseline `5b3b76fe` has 168 TypeScript/TSX files, including 35 screen files.

| UI contract | Current consumers / presentation | Migration decision |
|---|---|---|
| Actions | 250 button elements; action-primary/secondary/danger dominate admin and also appear storefront; gallery/menu/quantity controls have deliberate individual geometry | One Button primitive, semantic action variants; keep custom icon/gallery layout where required. Preserve native default submit semantics and ref. |
| Fields | 104 input, 30 select, 12 textarea; field-input and repeated admin border/padding classes | Typed native primitives, shared field variants; preserve checkbox/file/number and native select semantics. |
| Labels/errors | 106 labels; product-create IDs/descriptions; address forms and recipient validation | FormField where repeated accessibility linkage is useful; do not force a wrapper around complex labels. |
| Dialogs | Modal uses native dialog with labelled heading, busy/Escape and restore focus; StorefrontDialog additionally locks scrolling, traps focus and handles backdrop | One native Dialog primitive with explicit behavior props; composites retain distinct admin/storefront presentation, not duplicated lifecycle code. |
| Feedback | Admin ApiClientError/string and loading/error/empty/forbidden; storefront string loading/error | One QueryFeedback composite with explicit variant and preserved text/DOM branches. |
| Tables | 17 native tables; server filtering/paging, distinct business columns and permissions | Table primitive parts without a generic column/config engine. Keep business columns in owner. |
| Pagination/search | Shared admin Pagination/ListSearch; catalog uses URL-driven filtering and has separate layout | Shared controls preserve server pagination and accessible labels; do not unify different filtering workflows. |
| Badge/status | Shared StatusBadge/statusLabels contains order/payment + inventory/master labels | Badge accepts presentation only; move domain label/tone mapping to features. |
| Images/icons | StorefrontImage has keyed failed-source recovery; SVG icons and artwork; Material Symbols font | Keep exact drawing/fallback/loading; move generic rendering to shared components. No icon library replacement. |
| Layout | Header/Footer root components, AdminScreen shell/nav, AppRoutes embedded guards/layout, admin static route aggregator | Feature pages and dedicated app layouts/providers/guards; real page lazy boundaries, unchanged URLs and provider order. |
| CSS | index.css theme/base/components/unlayered visual effects; admin.css loaded with admin shell; product-responsive.css after index; about.css lazy | Preserve this cascade, tokens, geometry, hover/focus, media rules and motion while moving styles. |
