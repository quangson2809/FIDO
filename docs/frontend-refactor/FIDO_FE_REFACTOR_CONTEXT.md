# FIDO — Context và thiết kế kiến trúc Frontend mục tiêu

**Repository:** `quangson2809/FIDO`  
**Nhánh triển khai:** `refactor/frontend-architecture`  
**Phạm vi:** `frontend/` (Storefront + Admin).  
**Loại công việc:** Refactor kiến trúc, chuẩn hóa component và tổ chức mã nguồn; không thiết kế lại website, không bổ sung nghiệp vụ.  
**Tài liệu thực thi đi kèm:** `FIDO_FE_REFACTOR_PROMPT.md`.

## 1. Bối cảnh và mục tiêu đã thống nhất

FIDO là hệ thống thương mại điện tử. Frontend sử dụng React, TypeScript, Vite, React Router, Axios, Tailwind CSS, React Context và Playwright. Tại lần kiểm kê trước, `frontend/src` có 170 file, 9 feature hiện hữu và 37 file trong `screens`. Cấu trúc đã có dấu hiệu feature-based nhưng chưa thực sự bảo đảm quyền sở hữu chức năng, ranh giới phụ thuộc hoặc tính nhất quán của hệ thống UI.

Mục tiêu của chủ dự án:

1. Tổ chức lại toàn bộ FE, không chỉ một vài trang quản trị.
2. Code sạch, dễ đọc, dễ tìm, dễ sửa và dễ mở rộng; tận dụng khả năng sẵn có của framework, không tự tạo cơ chế dư thừa.
3. UI có khả năng thay thế: khi không thích Button, Input, Dialog, Sidebar hoặc Table, có thể lấy mã nguồn tương ứng từ [shadcn/ui](https://ui.shadcn.com/docs/components), tích hợp tại ranh giới component phù hợp mà không phải viết lại nghiệp vụ.
4. Giữ nhận diện, bố cục, trải nghiệm, nội dung và chức năng của FIDO hiện tại; không áp theme mặc định của shadcn lên website.
5. Đồng nhất component trên toàn hệ thống. Không bảo tồn từng cách viết JSX/CSS sai, cũng không tách component vô tội vạ với lý do giữ nguyên giao diện.
6. Không sửa BE, schema, API contract hoặc quy tắc nghiệp vụ trong đợt refactor thuần FE này.
7. Commit và kiểm thử có chiến lược; rà soát toàn dự án sau triển khai, CI xanh trước bàn giao. Không tạo commit vụn, không phá lịch sử hoặc ghi đè công việc người khác.

**Điểm cần phân biệt:** giữ nguyên giao diện không đồng nghĩa với giữ nguyên mọi class, DOM hoặc mã CSS. Các khác biệt trình bày có chủ đích giữa Admin và Storefront phải được bảo toàn bằng theme/variant. Những sai lệch do thiếu chuẩn (ví dụ nút cùng vai trò lại có kiểu dáng ngẫu nhiên) phải được nhận diện và chuẩn hóa có căn cứ. Không dùng lý do chuẩn hóa để thiết kế lại layout hoặc làm mất thành phần. Mọi sai lệch nhìn thấy so với baseline phải được ghi nhận và giải thích; thay đổi lớn về thiết kế ngoài phạm vi cần quyết định riêng của chủ dự án.

## 2. Hiện trạng đã có bằng chứng từ mã nguồn

Nguồn: [cây FE trên nhánh mục tiêu](https://github.com/quangson2809/FIDO/tree/refactor/frontend-architecture/frontend). Các số liệu dưới đây là snapshot của lần review ngày 29/11/2026, không phải cam kết rằng HEAD vẫn giống hệt. Codex phải đọc lại source tại HEAD thực tế, không dùng commit message để suy diễn chức năng, không đổi sang nhánh khác để lấy baseline.

| Khu vực | Bằng chứng | Vấn đề / định hướng |
|---|---|---|
| Cây thư mục | `app/routes`, `routes`, `screens`, `components`, `features`, `services`, `shared`, `types` | Trách nhiệm chồng chéo; màn hình nằm ngoài module sở hữu. |
| Checkout | `screens/CheckoutScreen.tsx` (772 dòng) | Giao diện, địa chỉ, quote, voucher, submit, lỗi, cart lock cùng một nơi. Tách điều phối khỏi render, giữ quy trình. |
| Tạo sản phẩm | `features/catalog/components/AdminProductCreateForm.tsx` (626 dòng) | Form, validation, create, upload, khôi phục lỗi cùng file; tách hành vi, tận dụng primitive/composite. Không chia mỗi section thành file. |
| Chi tiết sản phẩm admin | `screens/admin/AdminProductDetailView.tsx` (550 dòng) | Metadata, form, sửa, ảnh, xóa, quan hệ và UI cùng nơi. |
| Thuộc tính | `screens/admin/AdminAttributesView.tsx` (561 dòng) | Nhiều JSX trường nhập và mutation lặp. |
| Hồ sơ | `screens/ProfileScreen.tsx` (491 dòng) | Hồ sơ, địa chỉ, bảo mật và UI. |
| Các trang admin khác | `AdminStaffView`, `AdminCatalogMetaView`, `AdminInventoryView`, `AdminInwardView`, `AdminOrderDetailView`, `AdminProductsView` | Nhiều mẫu form/list/filter/feedback, query và mutation cần đồng nhất. |
| CSS | `src/index.css` (1.107 dòng), `shared/admin/admin.css` (331 dòng), `product-display-responsive.css`, `screens/about.css` | Có token nhưng vẫn hard-code màu, selector global ghi đè UI; phải giữ cascade và responsive khi di chuyển. |
| Action | `action-primary`, `action-secondary`, `action-danger` trong `index.css`; nhiều nút lại tự viết Tailwind class | Có nền tảng style chung nhưng chưa có hợp đồng component thống nhất. |
| Query | `shared/hooks/useRemoteQuery.ts` | Có loading/error/reload và tránh publish dữ liệu cũ; một số screen tự triển khai tương tự. Không tự bổ sung cache/retry làm đổi hành vi. |
| Routing | `app/routes/AppRoutes.tsx`, `AdminRouteElements.tsx` | Nhiều `lazy()` cùng import một module chứa static import toàn bộ admin; cần tách lazy boundary thật sự. |
| Shared | `shared/admin/statusLabels.ts` import types của orders; `shared/ui/storefront/LogoutButton.tsx` import auth | Shared phụ thuộc ngược feature. Chuyển logic nghiệp vụ về nơi sở hữu. |
| Dashboard | `features/adminAccess/components/AdminWorkQueue.tsx` gọi orders và inventory | Đưa về dashboard. |
| Inventory | `VariantPicker.tsx` export `ProductPicker`; `operationsService.ts` có DTO và API | Đặt tên đúng trách nhiệm; gom DTO đúng chỗ. |
| Nội dung | `AdminSettingsView.tsx` quản lý content | Đổi tên theo chức năng, giữ route/redirect cũ. |
| Code dư thừa | `features/catalog/api/summaryFields.ts` chỉ có comment và `export {}` | Ứng viên xóa sau khi xác minh không có tham chiếu hoặc side effect. |
| Test | Playwright scripts, render/API/architecture smoke, test lựa chọn biến thể và báo cáo | Giữ assertion, fixture và bằng chứng. Cần baseline mới và kiểm soát dependency. |

### 2.1. Những thành phần đáng giữ

- Axios `apiClient`, `apiError`, token lifecycle, xử lý 401 và hợp đồng DTO.
- `useRemoteQuery`, `productFamilySelection`, `productAttributeForm`, `productCreateForm`, `productImageOrder`, `catalogQuery`, `categoryTree`.
- `LatestMutationQueue`, Cart Provider, Auth Session Provider, `adminAccessPolicy`, `DirtyFormProvider`, toast.
- Design tokens hiện tại, minh họa trang chủ/giới thiệu, icon, biểu đồ SVG, các hiệu ứng và quy tắc responsive.
- Các kiểm thử đã có, đặc biệt các test bảo vệ lỗi mạng, request bị lặp, ảnh tải lỗi, variant selection và quyền truy cập.

Không viết lại các thuật toán hoặc cơ chế đang đúng chỉ để đổi tên file. Tách nhỏ khi làm rõ trách nhiệm, không lấy LOC làm KPI.

## 3. Kiến trúc mục tiêu

Feature-based Architecture + Separation of Concerns + Component Composition + Replaceable UI. Không bê Clean Architecture nhiều tầng của BE sang FE. Không thêm repository/use-case/adapter/interface/implementation hoặc global store vì hình thức.

```mermaid
flowchart TD
    A[App: routing / layouts / providers] --> P[Feature pages]
    P --> B[Level 3: business components]
    P --> H[Feature hooks / state]
    B --> C[Level 2: shared composites]
    B --> U[Level 1: UI primitives]
    C --> U
    U --> D[Design tokens and styles]
    B --> H
    H --> M[Feature model: pure logic]
    H --> F[Feature API]
    F --> I[Shared HTTP infrastructure]
    I --> BE[Backend contract unchanged]
```

Sơ đồ thể hiện hướng sử dụng chính, không bắt buộc một component đi qua cả ba cấp.

### 3.1. Ba cấp component — quy tắc bắt buộc

| Cấp | Vị trí | Trách nhiệm | Không được làm |
|---|---|---|---|
| 1 — UI Primitives | `shared/ui/` | Button, Input, Select, Dialog, Table, Card, Badge...; ngữ nghĩa HTML, accessibility, variant, style và tương tác UI cơ bản | Biết DTO, route nghiệp vụ, quyền, API, toast nghiệp vụ hoặc logic sản phẩm/đơn hàng. |
| 2 — Composite Components | `shared/components/` | Kết hợp primitive để giải quyết mẫu UI dùng chung như FormField, DataTable, FilterBar, QueryFeedback, ConfirmDialog | Import feature hoặc nhúng cột/trạng thái/luật riêng của nghiệp vụ; tự gọi API nghiệp vụ. |
| 3 — Business Components | `features/*/components/` | Hiểu dữ liệu và ngữ cảnh FIDO: ProductForm, ProductTable, CartDrawer, GoodsReceiptForm, RoleManagementPanel | Tự xây dựng lại primitive/composite đã có; chứa Axios trực tiếp; lặp logic dùng chung; làm component khổng lồ. |

Page và Layout không phải cấp component thứ tư. Page kết hợp các business component/hook và shared UI; Layout sở hữu vỏ giao diện và navigation. Business component được dùng primitive trực tiếp khi không có nhu cầu composite.

**Ví dụ:** `ProductTable` và `CustomerTable` chỉ sở hữu cột, dữ liệu, callback và quyền thao tác của mình; cùng dùng `DataTable` nếu chúng thực sự có hành vi bảng chung, hoặc dùng trực tiếp `Table` nếu bảng đơn giản. Không xây dựng DataTable với hàng chục props hoặc generic DSL chỉ để bao phủ mọi bảng.

### 3.2. Quyết định khi tách file/component

Tách khi có ít nhất một lý do có thể giải thích: trách nhiệm độc lập có ý nghĩa; tái sử dụng thực tế; tương tác/state phức tạp độc lập; cần kiểm thử hoặc thay thế độc lập. Không cần tách một nhóm input, header, footer form, nhóm JSX ngắn hoặc một helper nhỏ chỉ để giảm LOC. Có thể khai báo helper/component nội bộ trong cùng file nếu dễ đọc hơn và tránh remount/state reset (không định nghĩa component bên trong render khi có identity/state cần ổn định).

Không tạo wrapper `AdminButton`/`StorefrontButton` nếu chỉ khác theme/variant. Không tạo component cho mọi thẻ HTML. HTML semantic, layout `div/section`, nội dung và artwork được phép viết trực tiếp. Không cấm Tailwind tại feature: dùng cho bố cục và trình bày đặc thù; không dùng để tái định nghĩa lại visual contract của primitive/composite đã có.

Tách hook khi có điều phối state/lifecycle/mutation có ý nghĩa; không tạo hook bọc một `useState`. Logic thuần nằm trong model khi cần, helper nhỏ đặt gần nơi dùng. Không bắt buộc module nào cũng có `api`, `hooks`, `model` hoặc `types` nếu không có nội dung thực tế.

### 3.3. Ranh giới phụ thuộc

- `app` → feature/shared; `features` → shared; `shared` không import feature hoặc app.
- Feature A chỉ dùng interface công khai cần thiết của feature B. Không deep-import nội bộ của feature khác một cách tùy tiện; có thể dùng named export trực tiếp từ file được xác định là public, không bắt buộc barrel `index.ts` cho tất cả.
- `shared/ui` chỉ phụ thuộc primitive khác, helper UI và thư viện cần thiết. Không phụ thuộc composite. Composite có thể phụ thuộc primitive, helper và component kết hợp khác không tạo vòng.
- Model thuần không import React/UI, HTTP hoặc router. API không import page/component/hook. Hook có thể dùng API/model, nhưng tránh kéo UI render vào hook.
- Quyền và luật nghiệp vụ thực thi ở Backend; FE permission guard là UX, không thay thế authorization.
- Tránh cycle, nhất là auth ↔ cart, catalog ↔ inventory và checkout ↔ orders. Checkout có thể dùng cart/auth/orders types; orders không phụ thuộc ngược checkout. Catalog/inventory không được tạo quan hệ import vòng.
- `shared/api/apiClient.ts` giữ transport/token/error; `shared/navigation/paths.ts` chứa đường dẫn thuần để feature không import app.

## 4. Cây thư mục mục tiêu đến cấp file

Đây là **cây mục tiêu ưu tiên gọn**, thay thế danh sách tách file quá chi tiết đã đề xuất ở lần review trước. Bao gồm tất cả module và chức năng hiện có. Tên file mới là thiết kế đích, không phải bằng chứng rằng file đã tồn tại. Cây chỉ là phương án tổ chức; không được tạo file rỗng, file re-export vô nghĩa, component/hook không có consumer. Nếu HEAD có thay đổi, cập nhật bản đồ di chuyển theo source mới và ghi rõ lý do. File ghi `(*)` là ứng viên chỉ tạo khi audit chứng minh nhu cầu; có thể giữ logic trong file sở hữu nếu không đủ căn cứ. Các quyết định khác biệt với cây này phải được ghi lại trong tài liệu bàn giao, không nhất thiết xin phép cho điều chỉnh cục bộ không đổi kiến trúc/nghiệp vụ.

### 4.1. Root, app và shared

```text
frontend/
├── .dockerignore
├── .env.example
├── CONTRACT_ALIGNMENT.md
├── ARCHITECTURE.md                     # Quy chuẩn cuối + quyết định/đối chiếu refactor
├── components.json                    # Cấu hình shadcn nếu tích hợp CLI
├── Dockerfile.dev
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vercel.json
├── vite.config.ts
├── public/
│   └── images/about/
│       ├── details.svg
│       ├── palette.svg
│       └── wardrobe.svg
├── src/
│   ├── main.tsx
│   ├── vite-env.d.ts
│   ├── app/
│   │   ├── App.tsx
│   │   ├── providers/
│   │   │   └── AppProviders.tsx
│   │   ├── routes/
│   │   │   ├── AppRoutes.tsx
│   │   │   ├── StorefrontRoutes.tsx
│   │   │   ├── AdminRoutes.tsx
│   │   │   ├── RouteGuards.tsx         # RequireAuthenticated, RequireAdmin
│   │   │   └── RouteFallback.tsx
│   │   └── layouts/
│   │       ├── storefront/
│   │       │   ├── StorefrontLayout.tsx
│   │       │   ├── StorefrontHeader.tsx
│   │       │   └── StorefrontFooter.tsx
│   │       └── admin/
│   │           ├── AdminLayout.tsx
│   │           ├── AdminSidebar.tsx
│   │           └── adminNavigation.ts
│   ├── shared/
│   │   ├── ui/                        # CẤP 1
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── label.tsx
│   │   │   ├── native-select.tsx       # Giữ native semantics trước
│   │   │   ├── checkbox.tsx
│   │   │   ├── radio-group.tsx          # (*) nếu cần
│   │   │   ├── card.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── alert-dialog.tsx         # (*) nếu cần
│   │   │   ├── table.tsx
│   │   │   ├── pagination.tsx
│   │   │   ├── tabs.tsx                 # (*) nếu có hành vi UI chung
│   │   │   └── sidebar.tsx              # (*) nếu cần primitive độc lập
│   │   ├── components/                 # CẤP 2
│   │   │   ├── FormField.tsx
│   │   │   ├── DataTable.tsx            # (*) không ép mọi bảng dùng
│   │   │   ├── PageHeader.tsx
│   │   │   ├── FilterBar.tsx            # (*) khi lặp cấu trúc
│   │   │   ├── SearchBar.tsx            # kế thừa ListSearch
│   │   │   ├── ConfirmDialog.tsx        # (*) không đổi cơ chế xác nhận tùy tiện
│   │   │   ├── QueryFeedback.tsx        # giữ variant admin/storefront
│   │   │   ├── PaginationControls.tsx
│   │   │   ├── ImageWithFallback.tsx
│   │   │   ├── AdminIcon.tsx            # giữ hình icon hiện có
│   │   │   ├── StorefrontIcon.tsx
│   │   │   └── toast/
│   │   │       ├── ToastProvider.tsx
│   │   │       ├── ToastViewport.tsx
│   │   │       ├── toastContext.ts
│   │   │       └── useToast.ts
│   │   ├── api/
│   │   │   ├── apiClient.ts
│   │   │   ├── apiError.ts
│   │   │   ├── storefrontError.ts
│   │   │   └── types.ts
│   │   ├── config/
│   │   │   └── env.ts
│   │   ├── forms/
│   │   │   ├── DirtyFormProvider.tsx
│   │   │   └── dirtyFormContext.ts
│   │   ├── hooks/
│   │   │   └── useRemoteQuery.ts
│   │   ├── navigation/
│   │   │   └── paths.ts
│   │   ├── utils/
│   │   │   ├── cn.ts
│   │   │   ├── formatCurrency.ts        # khi có formatter trùng hợp đồng
│   │   │   ├── formatVietnamDateTime.ts
│   │   │   ├── vietnamCalendar.ts
│   │   │   └── imageUrl.ts
│   │   └── styles/
│   │       ├── index.css                # entry CSS và thứ tự import
│   │       ├── theme.css
│   │       ├── base.css
│   │       ├── admin.css
│   │       ├── storefront.css
│   │       └── product-display-responsive.css
│   └── features/                       # Các module ở mục 4.2–4.13
└── tests/                              # Mục 4.14
```

`AdminLoginLayout` đơn giản có thể nằm trong AdminRoutes thay vì tạo file riêng. Giữ native `<dialog>` nếu cần cho parity; `shared/ui/dialog.tsx` có thể export các thành phần/variant tương ứng. Chỉ dùng `AdminDialog`/`StorefrontDialog` composite riêng nếu audit chứng minh khác hành vi thực sự, không chỉ khác CSS. Không tự động thêm toàn bộ thư viện shadcn vào package. UI icon hiện có không bị đổi bộ icon chỉ vì thư viện mới.

### 4.2. Auth — phiên đăng nhập, hồ sơ, địa chỉ, OTP

```text
features/auth/
├── api/
│   ├── authApi.ts
│   ├── profileApi.ts
│   ├── securityApi.ts
│   └── runtimeContract.ts
├── pages/
│   ├── AuthPage.tsx
│   ├── AccountRecoveryPage.tsx
│   └── ProfilePage.tsx
├── components/
│   ├── AuthForm.tsx                    # login/register cùng UI nếu phù hợp
│   ├── ProfileForm.tsx
│   ├── AddressManager.tsx              # list/edit/add/delete, không tách vụn
│   ├── LogoutButton.tsx
│   ├── AccountSecurityPanel.tsx
│   └── PasswordOtpForm.tsx
├── hooks/
│   ├── useAuthForm.ts
│   ├── useProfile.ts
│   ├── useAddresses.ts                 # (*) nếu điều phối địa chỉ đủ độc lập
│   └── usePasswordOtp.ts
├── session/
│   ├── AuthSessionProvider.tsx
│   ├── sessionContext.ts
│   └── useAuthSession.ts
├── model/
│   ├── sessionAccess.ts
│   └── adminAccessPolicy.ts
└── types.ts
```

Giữ auth và profile chung module để không chia thêm ranh giới cho hợp đồng `/me`. `runtimeContract` tiếp tục parse dữ liệu account/address/role/permission; công khai các parser cần cho adminAccess, không duplicate parser.

### 4.3. Catalog — sản phẩm, phân loại, thuộc tính

```text
features/catalog/
├── api/
│   ├── catalogApi.ts
│   ├── adminProductApi.ts
│   └── adminCatalogMetaApi.ts
├── pages/
│   ├── CatalogPage.tsx
│   ├── CategoryProductsPage.tsx
│   ├── ProductDetailPage.tsx
│   ├── AdminProductsPage.tsx
│   ├── AdminProductDetailPage.tsx
│   ├── AdminCategoriesPage.tsx
│   ├── AdminBrandsPage.tsx
│   └── AdminAttributesPage.tsx
├── components/
│   ├── storefront/
│   │   ├── CatalogBrowse.tsx
│   │   ├── CatalogBrowseSections.tsx    # giữ các export FilterPanel/ProductGrid cùng file
│   │   ├── ProductSummaryCard.tsx
│   │   ├── ProductDetailSections.tsx    # gallery/specs/purchase/recommendations
│   │   ├── ProductFamilySelector.tsx
│   │   ├── ProductLongDescription.tsx
│   │   ├── CategoryNavigation.tsx
│   │   ├── CategoryMegaMenu.tsx
│   │   ├── CategoryLinks.tsx
│   │   └── HeaderSearch.tsx
│   └── admin/
│       ├── AdminProductCreateForm.tsx   # toàn bộ section bố cục đơn giản nằm đây
│       ├── AdminProductTable.tsx
│       ├── AdminProductFilters.tsx      # (*) nếu form filter độc lập
│       ├── AdminProductDetailSections.tsx
│       ├── AdminProductRelationsSection.tsx
│       ├── ProductParentPicker.tsx
│       ├── ProductAttributeFields.tsx
│       ├── ProductGalleryEditor.tsx    # (*) nếu create/edit dùng chung hành vi gallery
│       ├── ImageFilePreview.tsx         # giữ preview/revoke URL; có thể gộp nếu cần
│       ├── CatalogMetadataPanel.tsx    # dùng chung category/brand; không tạo mỗi ô một file
│       └── AttributeManagementPanel.tsx # form/list/option cùng trách nhiệm
├── hooks/
│   ├── useCatalogBrowse.ts
│   ├── useCatalogCategories.ts
│   ├── useCatalogMetadata.ts
│   ├── useProductDetail.ts
│   ├── useProductParentPicker.ts       # (*) nếu truy vấn phức tạp cần tách
│   ├── useAdminProducts.ts
│   ├── useAdminProductDetail.ts
│   ├── useAdminProductCreate.ts
│   ├── useProductGallery.ts            # (*) nếu tách hành vi ảnh thực sự cần thiết
│   ├── useAdminCatalogMetadata.ts
│   └── useAdminAttributes.ts
├── model/
│   ├── catalogQuery.ts
│   ├── categoryTree.ts
│   ├── productAttributeForm.ts
│   ├── productCreateForm.ts
│   ├── productFamilySelection.ts
│   ├── productImageOrder.ts
│   ├── productSummary.ts
│   ├── productStatus.ts                # nhãn/tone nghiệp vụ nếu dùng nhiều nơi
│   └── purchaseAvailability.ts
└── types.ts
```

Không tạo `BasicInformationSection`, `ProductPricingSection`, `ProductCreateActions` riêng chỉ vì là các vùng form. Dùng `Card`, `FormField`, `Input`, `Button` và các component nghiệp vụ thực sự độc lập. Không chuyển form tạo sản phẩm thành route/wizard mới. Giữ `ProductDetailSections` và `CatalogBrowseSections` nếu nhiều export trong cùng file vẫn có cohesion tốt; tách khi có căn cứ.

### 4.4. Cart

```text
features/cart/
├── api/
│   └── cartApi.ts
├── components/
│   ├── CartDrawer.tsx
│   └── CartItem.tsx                    # (*) nếu hàng sản phẩm đủ độc lập
├── context/
│   ├── CartProvider.tsx
│   └── cartContext.ts
├── hooks/
│   ├── useCart.ts
│   └── useCartSynchronization.ts       # (*) nếu giúp Provider rõ trách nhiệm hơn
├── model/
│   └── LatestMutationQueue.ts
└── types.ts
```

Không tách empty state/summary thành file nếu chỉ là JSX ngắn. Không thay cart queue và lock bằng state management mới.

### 4.5. Checkout

```text
features/checkout/
├── api/
│   └── checkoutApi.ts
├── pages/
│   ├── CheckoutPage.tsx
│   └── OrderSuccessPage.tsx
├── components/
│   ├── RecipientForm.tsx               # bao gồm selector địa chỉ nếu phù hợp
│   ├── CheckoutSummary.tsx             # hàng hóa/tổng tiền/voucher theo layout hiện tại
│   └── CheckoutConfirmationDialog.tsx
├── hooks/
│   ├── useCheckout.ts
│   └── useCheckoutQuote.ts              # (*) khi quote lifecycle đủ độc lập
├── model/
│   ├── checkoutQuoteKey.ts
│   ├── recipientValidation.ts
│   └── sameCheckoutQuote.ts
└── types.ts
```

Tách Checkout khỏi Orders theo workflow; shared types như `OrderStatus`, `PaymentPublicDto`, `RecipientDto` do orders sở hữu, checkout import public type; không duplicate hoặc tạo shared domain DTO. OrderSuccess dùng order API hiện tại khi cần. Không tự bỏ `Idempotency-Key`/confirmation token nếu HEAD vẫn dùng.

### 4.6. Orders

```text
features/orders/
├── api/
│   ├── orderApi.ts
│   └── adminOrderApi.ts
├── pages/
│   ├── MyOrdersPage.tsx
│   ├── OrderDetailPage.tsx
│   ├── AdminOrdersPage.tsx
│   └── AdminOrderDetailPage.tsx
├── components/
│   ├── customer/
│   │   ├── CustomerOrderCard.tsx
│   │   └── CancelOrderDialog.tsx
│   ├── admin/
│   │   ├── AdminOrderTable.tsx
│   │   ├── AdminOrderActions.tsx
│   │   └── OrderOperationsPanel.tsx
│   └── OrderProgress.tsx
├── hooks/
│   ├── useMyOrders.ts
│   ├── useOrderDetail.ts
│   ├── useAdminOrders.ts
│   ├── useAdminOrderDetail.ts
│   └── useOrderOperations.ts
├── model/
│   └── orderLabels.ts                   # giữ nhãn customer/admin khác nhau nếu có chủ đích
└── types.ts
```

Giữ JSX summary/payment/items trong component/page sở hữu nếu đủ đơn giản; chỉ tách thêm khi có reuse/hành vi độc lập. Không ép bảng đơn hàng admin và card đơn hàng khách thành một UI nghiệp vụ.

### 4.7. Inventory — tồn kho, kiểm kê, phiếu nhập, nhà cung cấp

```text
features/inventory/
├── api/
│   ├── inventoryApi.ts
│   ├── goodsReceiptApi.ts
│   ├── supplierApi.ts
│   └── inventoryOperationsApi.ts
├── pages/
│   ├── AdminInventoryPage.tsx
│   ├── AdminInwardPage.tsx
│   └── AdminSuppliersPage.tsx
├── components/
│   ├── InventoryTable.tsx
│   ├── InventoryTransactionTable.tsx
│   ├── InventoryAdjustmentForm.tsx
│   ├── StocktakePanel.tsx
│   ├── GoodsReceiptTable.tsx
│   ├── GoodsReceiptForm.tsx            # items/actions có thể cùng file
│   ├── ReceiptCorrectionPanel.tsx
│   ├── ProductPicker.tsx               # đổi tên từ VariantPicker, giữ ReceiptProductLabel nếu dùng
│   ├── SupplierTable.tsx
│   └── SupplierForm.tsx
├── hooks/
│   ├── useInventory.ts                 # inventory/history/adjustment nếu cùng lifecycle
│   ├── useStocktake.ts
│   ├── useGoodsReceipts.ts
│   ├── useReceiptCorrection.ts
│   └── useSuppliers.ts
├── model/
│   ├── inventoryLabels.ts
│   └── goodsReceiptForm.ts              # (*) khi có validation/chuyển đổi thuần
└── types.ts                            # bao gồm Stocktake/ReceiptCorrection DTO hiện có
```

### 4.8. AdminAccess — khách hàng, nhân viên, RBAC, audit

```text
features/adminAccess/
├── api/
│   ├── customerAdminApi.ts
│   ├── staffAdminApi.ts
│   ├── accessControlApi.ts
│   └── auditApi.ts
├── pages/
│   ├── AdminCustomersPage.tsx
│   ├── AdminCustomerDetailPage.tsx
│   ├── AdminStaffPage.tsx
│   ├── AdminRolesPage.tsx
│   └── AdminAuditPage.tsx
├── components/
│   ├── CustomerTable.tsx
│   ├── CustomerStatusDialog.tsx
│   ├── StaffTable.tsx
│   ├── StaffForm.tsx
│   ├── RoleManagementPanel.tsx
│   ├── PermissionManagementPanel.tsx
│   ├── AccessChangePreview.tsx
│   └── AuditTable.tsx                   # (*) nếu giúp page tập trung đúng trách nhiệm
├── hooks/
│   ├── useCustomers.ts
│   ├── useCustomerDetail.ts
│   ├── useStaff.ts
│   ├── useAccessControl.ts
│   └── useAuditLogs.ts
├── model/
│   └── accountLabels.ts                 # nhãn trạng thái tài khoản nếu cần chia sẻ
└── types.ts
```

Không tạo thêm RoleForm/PermissionForm nếu panel hiện có đã là đơn vị nghiệp vụ tốt. Tách mutation/hook độc lập chỉ khi thực sự cần. `AdminWorkQueue` chuyển sang dashboard.

### 4.9. Promotion

```text
features/promotion/
├── api/
│   └── voucherApi.ts
├── pages/
│   └── AdminVouchersPage.tsx
├── components/
│   ├── VoucherTable.tsx
│   └── VoucherForm.tsx
├── hooks/
│   ├── useVouchers.ts
│   └── useVoucherForm.ts
├── model/
│   └── voucherFormModel.ts
└── types.ts
```

### 4.10. Report

```text
features/report/
├── api/
│   ├── reportApi.ts
│   └── parseReport.ts
├── pages/
│   └── AdminReportsPage.tsx
├── components/
│   ├── ReportFilters.tsx
│   ├── ReportTabs.tsx                   # gồm DashboardAnalytics nếu export phù hợp
│   ├── ReportSections.tsx               # các nhóm KPI/sales/orders/products/feedback
│   ├── OperationalReportPanel.tsx
│   └── charts/
│       ├── RevenueAreaChart.tsx
│       ├── OrdersTrendChart.tsx
│       └── OrderStatusDonut.tsx
├── hooks/
│   ├── useReportQuery.ts
│   └── useOperationalReport.ts
├── model/
│   ├── reportFilters.ts
│   └── formatReportMoney.ts             # giữ nếu khác hợp đồng formatter chung
├── styles/
│   └── report.css                      # (*) nếu tách được an toàn từ CSS global
└── types.ts
```

Giữ biểu đồ SVG, drill-down, bộ lọc thời gian, timezone Việt Nam và cách hiển thị số liệu. Không dùng shadcn Chart để thay biểu đồ chỉ vì có sẵn.

### 4.11. Dashboard

```text
features/dashboard/
├── pages/
│   └── AdminDashboardPage.tsx
└── components/
    └── AdminWorkQueue.tsx
```

Quick links có thể nằm trong page. Chỉ tách `hooks/useAdminWorkQueue.ts` nếu logic query đủ độc lập; tận dụng public API/component của orders, inventory, report, không duplicate DTO/API.

### 4.12. Content

```text
features/content/
├── api/
│   └── contentApi.ts
├── pages/
│   ├── AboutPage.tsx
│   ├── PolicyPage.tsx
│   └── AdminContentPage.tsx
├── components/
│   └── ContentPageForm.tsx
├── hooks/
│   ├── usePublicContent.ts
│   └── useAdminContent.ts
├── model/
│   └── supportContact.ts
├── styles/
│   └── about.css
└── types.ts
```

### 4.13. Home

```text
features/home/
├── pages/
│   └── HomePage.tsx
├── components/
│   ├── HomeHero.tsx
│   ├── HomeCardIllustrations.tsx
│   └── HomeCategoryShowcase.tsx         # gồm HomeProductsFallback nếu phù hợp
├── hooks/
│   └── useHomeCatalog.ts                # (*) tái sử dụng catalog hooks nếu đủ
└── model/
    └── categoryArtwork.ts
```

Không chia file cho từng khối lợi ích, từng artwork hay từng section tĩnh nếu không có lợi ích. Giữ hình minh họa, hero và rail responsive.

### 4.14. Tests và bằng chứng

Giữ cấu trúc test hiện hữu ở giai đoạn đầu; chỉ cập nhật import và fixture khi di chuyển source hoặc có lý do kỹ thuật rõ ràng. Không sửa assertion để che regression. Cây dưới đây liệt kê các file kiểm thử/ảnh đã kiểm kê; bổ sung baseline mới theo quy ước repo, không ghi đè ảnh evidence lịch sử.

```text
tests/
├── helpers/
│   └── storefrontFixture.mjs
├── about-browser-smoke.mjs
├── admin-attributes-browser.mjs
├── admin-product-management-browser.mjs
├── admin-ux.md
├── admin-ux.mjs
├── api-integration-smoke.ts
├── architecture-smoke.ts
├── audit-followup-browser.mjs
├── catalog-browser.mjs
├── checkout-flow.mjs
├── customer-order-cancel-browser.mjs
├── header-mega-menu-browser.mjs
├── homepage-artwork-browser.mjs
├── operational-completion-browser.mjs
├── product-detail-cart-contract.mjs
├── product-family-selection.ts
├── product-summary-browser.mjs
├── render-smoke.tsx
├── report-browser-smoke.mjs
├── report-calculation-smoke.ts
├── shopping-discovery-browser.mjs
├── shopping-journey-browser.mjs
├── storefront-browser.mjs
├── storefront-recovery.mjs
├── storefront-ui-ux.md
├── dependency-boundaries.mjs           # (*) nếu ESLint hiện có chưa đủ
├── visual-regression.mjs               # hoặc bổ sung vào harness Playwright hiện có
└── evidence/storefront/
    ├── README.md
    ├── after-cart-375.png
    ├── after-catalog-1440.png
    ├── after-catalog-375.png
    ├── after-checkout-1440.png
    ├── after-checkout-375.png
    ├── after-confirmation-375.png
    ├── after-filters-375.png
    ├── after-home-1440.png
    ├── after-order-375.png
    ├── after-orders-375.png
    ├── after-product-1440.png
    ├── after-product-375.png
    ├── before-catalog-375.png
    ├── before-checkout-375.png
    ├── before-orders-375.png
    ├── before-product-375.png
    ├── review-after-expired-confirmation-375.png
    ├── review-after-home-partial-375.png
    ├── review-before-expired-confirmation-375.png
    └── review-before-home-partial-375.png
```

Baseline/candidate/diff mới là artifact kiểm thử, chỉ lưu vào repo khi hữu ích theo quy ước và không làm phình lịch sử bằng ảnh hàng loạt.

## 5. Bản đồ chuyển đổi nguồn cũ → đích

Bảng này cùng cây trên dùng để đối chiếu coverage; không được bỏ chức năng chỉ vì file cũ không xuất hiện nguyên tên. Với các file `screens/admin/*`, tên đích `*Page` thay hậu tố `*View`; logic routing/props được hấp thụ vào page tương ứng. Các trường hợp đặc biệt được chỉ rõ dưới đây.

| Nguồn cũ (tương đối từ `src/`) | Đích / disposition |
|---|---|
| `App.tsx`, `main.tsx` | `app/App.tsx`, `app/providers/AppProviders.tsx`, `main.tsx`; giữ thứ tự provider, StrictMode và router. |
| `app/routes/AppRoutes.tsx` | Tách layout, guards, fallback và route nhóm; giữ URL, redirect, lazy và Suspense behavior. |
| `app/routes/AdminRouteElements.tsx` | Đưa route param, permission, điều hướng và dependency vào đúng page/route nhóm. Xóa aggregator static import khi không còn dùng. |
| `routes/paths.ts` | `shared/navigation/paths.ts`. |
| `components/Header.tsx`, `Footer.tsx` | `app/layouts/storefront/StorefrontHeader.tsx`, `StorefrontFooter.tsx`. |
| `components/StorefrontIcon.tsx` | `shared/components/StorefrontIcon.tsx`. |
| `constants/app.ts` | `shared/config/env.ts`; giữ real/mock behavior đang được order API dùng. |
| `screens/AdminScreen.tsx` | `app/layouts/admin/AdminLayout.tsx`, sidebar/nav config. |
| `screens/AuthScreen.tsx`, `AccountRecoveryScreen.tsx`, `ProfileScreen.tsx` | Auth pages và các form/hook sở hữu. |
| `screens/CatalogScreen.tsx`, `CategoryProductsScreen.tsx`, `ProductDetailScreen.tsx` | Catalog pages và business components/hooks. |
| `screens/admin/AdminProductsView.tsx`, `AdminProductDetailView.tsx`, `AdminCatalogMetaView.tsx`, `AdminAttributesView.tsx` | Catalog admin pages; CatalogMetadataPanel dùng chung category/brand. |
| `screens/CartDrawer.tsx` | `features/cart/components/CartDrawer.tsx`. |
| `screens/CheckoutScreen.tsx`, `OrderSuccessScreen.tsx` | Checkout pages. |
| `features/orders/api/checkoutService.ts`, `CheckoutConfirmationDialog`, `checkoutQuoteKey`, `recipientValidation`, `sameCheckoutQuote`, checkout DTOs | Chuyển về checkout API/components/model/types. |
| `screens/MyOrdersScreen.tsx`, `OrderDetailScreen.tsx`, `AdminOrdersView.tsx`, `AdminOrderDetailView.tsx` (2 file admin dưới `screens/admin`) | Orders pages. |
| `screens/admin/AdminInventoryView.tsx`, `AdminInwardView.tsx`, `AdminSuppliersView.tsx` | Inventory pages. |
| `features/inventory/api/adminService.ts` | Chia theo inventory/goods receipt/supplier API; giữ toàn bộ endpoint/export cần dùng. |
| `features/inventory/api/operationsService.ts` | `inventoryOperationsApi.ts`, DTO chuyển vào inventory types. |
| `features/inventory/components/VariantPicker.tsx` | `ProductPicker.tsx`. |
| `screens/admin/AdminCustomersView.tsx`, `AdminStaffView.tsx`, `AdminRolesView.tsx`, `AdminAuditView.tsx` | AdminAccess pages; giữ cả customer detail route. |
| `features/adminAccess/api/service.ts` | customer/staff/access-control/audit API. |
| `features/adminAccess/components/AdminWorkQueue.tsx` | Dashboard component. |
| `screens/admin/AdminDashboardView.tsx` | Dashboard page. |
| `screens/admin/AdminVouchersView.tsx` | Promotion page. |
| `screens/admin/AdminReportsView.tsx` | Report page. |
| `screens/admin/AdminSettingsView.tsx`, `screens/AboutScreen.tsx`, `PolicyScreen.tsx`, `about.css` | Content pages và CSS riêng. |
| `screens/HomeScreen.tsx`, `screens/home/*` | Home page/components/model. |
| `features/*/api/service.ts`, auth `profileService/securityService`, catalog `adminService/adminCatalogMetaService`, orders `adminService` | API tên rõ trách nhiệm như cây đích; giữ export ổn định hoặc cập nhật toàn bộ consumer/test. |
| `features/*/types/index.ts`, `types.ts` | `types.ts` tương ứng; checkout DTO tách hợp lý. |
| Các model/hook/component feature khác | Giữ hoặc di chuyển đúng thư mục theo cây đích, không xóa vì LOC; đối chiếu từng export. |
| `services/http/*`, `types/api.ts` | `shared/api/*`, `types.ts`. |
| `services/media/imageUrl.ts`, `shared/time/*` | `shared/utils/*`. |
| `shared/admin/AdminIcon.tsx`, `ListSearch.tsx`, `Pagination.tsx`, `QueryFeedback.tsx` | Shared components; Pagination primitive + controls nếu có lợi ích. |
| `shared/admin/Modal.tsx`, `shared/ui/storefront/StorefrontDialog.tsx` | Dialog primitive và composition/variant thích hợp; bảo toàn hành vi riêng. |
| `shared/admin/StatusBadge.tsx`, `statusLabels.ts` | Badge primitive nhận label/tone; nhãn và mapping tone do feature sở hữu. Không đưa order/customer status vào shared. |
| `shared/admin/DirtyFormProvider.tsx`, `dirtyFormContext.ts` | `shared/forms/*`. |
| `shared/ui/storefront/LogoutButton.tsx` | Auth business component. |
| `shared/ui/storefront/StorefrontImage.tsx` | `ImageWithFallback.tsx`, giữ fallback/loading. |
| `shared/ui/storefront/QueryFeedback.tsx` | Shared QueryFeedback với variant phù hợp. |
| `shared/ui/toast/*` | `shared/components/toast/*`. |
| `index.css`, `shared/admin/admin.css`, `product-display-responsive.css` | Styles chung; tách report/about style khi an toàn, giữ CSS load/cascade. |
| `features/catalog/api/summaryFields.ts` | Chỉ xóa nếu xác minh không còn import/side effect. |

## 6. Design System và shadcn/ui

### 6.1. Quy chuẩn trình bày

Giữ token hiện có: forest darkest `#071a12`, forest deep `#0b2419`, forest mid `#123a29`, forest light `#1b5038`, accent yellow `#e8c75b`, ivory `#fffdf5`, cream `#faf4df`, muted grey `#687069`, error `#ba1a1a`; font tiêu đề Playfair Display, nội dung Plus Jakarta Sans. Đây là mẫu từ theme đã đọc, không phải danh sách token đầy đủ. Audit tất cả màu, kích thước, spacing, radius, shadow, breakpoint, icon và transition trước khi gom.

- Ánh xạ semantic token shadcn (`background`, `foreground`, `primary`, `secondary`, `muted`, `border`, `ring`, `destructive`, radius...) vào theme FIDO. Giữ khác biệt có chủ đích bằng scope/variant, không tạo hàng loạt component Admin/Storefront khác nhau.
- Button phân vai rõ ràng: primary, secondary, destructive/danger, outline/ghost/link/icon nếu có sử dụng thực tế; size, focus, hover, disabled, loading, `type`, `ref` và hành vi submit ổn định. Không biến nút thật thành text trông như không tương tác.
- FormField thống nhất label, required, error, `id`/`htmlFor`, `aria-invalid`, `aria-describedby`; validation nghiệp vụ vẫn ở feature.
- Dialog/AlertDialog giữ native semantics hoặc cơ chế tương đương: focus trap, restore focus, Escape, overlay, scroll lock, busy và accessible name. Không thay `window.confirm`/native select chỉ để đẹp nếu chưa chứng minh parity.
- Table/filters/pagination giữ dữ liệu, cột, trạng thái, responsive, semantics và cách phân trang máy chủ. Không tự thêm sorting/filter client làm sai tổng số kết quả.
- Giữ Tailwind utility cho bố cục đặc thù, không hard-code lại màu/kiểu của primitive ở mỗi call site; chỉ chuyển token khi tương đương computed style hoặc có lý do chuẩn hóa được ghi nhận.
- Không xóa CSS dựa vào grep đơn giản: class động, pseudo selector, `data-*`, aria, media query và test selector có thể phụ thuộc CSS/DOM. Giữ thứ tự CSS khi di chuyển; loại selector ghi đè rộng sau khi thay thế có kiểm chứng.

### 6.2. Tương thích shadcn/ui

Tài liệu: [components](https://ui.shadcn.com/docs/components), [Vite](https://ui.shadcn.com/docs/installation/vite), [components.json](https://ui.shadcn.com/docs/components-json). Kiểm tra tài liệu/phiên bản thực tế khi triển khai, không hard-code dependency version dựa trên kế hoạch.

- Cấu hình alias `@/` nhất quán TypeScript/Vite, dùng `components.json` nếu dùng CLI. Đích: `aliases.ui = @/shared/ui`, `aliases.components = @/shared/components`, `aliases.utils = @/shared/utils/cn`, `aliases.hooks = @/shared/hooks`, và các alias bắt buộc khác theo schema hiện hành. Trỏ CSS entry về `shared/styles/index.css`.
- Chọn phương án tích hợp phù hợp React/TS/Tailwind đang cài, ưu tiên source component và dependency thật sự cần; không cài cả bộ. Kiểm tra `daisyui` có được dùng không trước khi bỏ. Không nâng phiên bản công nghệ ngoài phạm vi.
- Không chạy lệnh CLI ghi đè toàn bộ theme/component hoặc thêm registry không rõ nguồn. Đọc diff trước khi chấp nhận thay đổi.
- Giữ API/props của primitive ổn định hoặc dùng thích nghi mỏng ngay tại ranh giới UI. Không thêm nhiều tầng adapter vì hình thức. Component được thay bằng source shadcn không có nghĩa là mọi bản copy sẽ tương thích tuyệt đối; Table/DataTable, Dialog, Select và Sidebar có API/DOM khác nhau cần kiểm tra.
- **Nghiệm thu khả năng thay thế:** kiểm chứng ít nhất Button bằng source shadcn thực tế (có thể trên worktree thử nghiệm) và một component có tương tác phức tạp phù hợp như Dialog hoặc Select. Chứng minh không phải sửa API/model/hook nghiệp vụ; nếu props cần thích nghi, giới hạn thay đổi ở lớp UI và consumer UI liên quan. Không để code thử nghiệm hoặc theme mặc định sót trong bản bàn giao.

## 7. Ranh giới nghiệp vụ phải bảo toàn

Nguồn thực thi là source và contract của HEAD hiện tại, không phải tài liệu lịch sử. `CONTRACT_ALIGNMENT.md` có quy tắc presentation preservation hữu ích nhưng có mô tả legacy; không dùng nó để hồi sinh field/route cũ.

| Nhóm | Invariant cần bảo toàn |
|---|---|
| Storefront | Home, hero/artwork, header/footer, category mega menu, search, filters, pagination, product cards, preview, gallery, related products, About/Policy. |
| Catalog | Parent là sản phẩm có thể bán nếu hợp lệ; chọn theo Color và thuộc tính tiền tố SIZE đúng quy tắc hiện có, chỉ tổ hợp được xác nhận mới mua được, không chọn SKU trực tiếp ở UI khách. Giữ route/product ID và gallery khi đổi member. |
| Admin catalog | Tạo/sửa/xóa theo khả năng hiện có, quan hệ cha con, metadata, option-backed attributes, ảnh preview/upload/reorder/delete, navigation, dirty form và lỗi phục hồi. |
| Tạo sản phẩm | Snapshot trước cho thấy tạo metadata rồi upload ảnh riêng; nếu tạo thành công nhưng upload thất bại phải giữ ID và khả năng tiếp tục, tránh gửi create lặp. Đọc HEAD để giữ mọi chức năng mới đã có. |
| Auth | Phiên đăng nhập, bearer token, 401, register/login/logout, OTP, đổi/reset mật khẩu, profile, địa chỉ, redirect và quyền admin. Không log secret/OTP/token. |
| Cart | Chỉ giỏ hàng đã xác thực theo contract hiện hành, đồng bộ, queue, lock, revision, recovery và reset sau đặt hàng; không thêm guest-cart. |
| Checkout | Địa chỉ, voucher, quote server-authoritative, confirmation token nếu có, stale quote, request key/idempotency nếu HEAD có, chống double submit, COD và điều hướng kết quả. Không tính giá/voucher/tồn kho thay BE. |
| Orders | List/detail, trạng thái, allowed actions, hủy đơn của khách, xác nhận/chuẩn bị/giao/giao thất bại, thu COD, trả hàng, hoàn tiền và lịch sử theo contract hiện có. |
| Inventory | Tồn kho, transaction/history, điều chỉnh, phiếu nhập nháp/xác nhận/hủy, kiểm kê, correction và supplier; không tự thay đổi số tồn. |
| AdminAccess | Customer/staff, vai trò, quyền, audit, quyền read/write, session guard, dirty form. Không tạo capability mới. |
| Promotion/Report | Voucher lifecycle, report filters/range/timezone, biểu đồ, KPI, drilldown, quyền truy cập; số liệu đến từ backend. |
| Content | Bản nháp/xuất bản/gỡ/lưu trữ, trang chính sách, liên hệ và trang giới thiệu hiện có. |
| Cross-cutting | API path, method, payload, header, query, DTO/state literals, token behavior, accessibility, route URL/redirect, lỗi tiếng Việt, loading/empty/error và retry. |

**Điểm ngoài phạm vi cần lưu ý:** Yêu cầu tích hợp tồn kho trong form tạo sản phẩm đã được thảo luận riêng. Lần đọc source trước chưa xác nhận luồng này được triển khai. Không tự bổ sung, hoàn thiện hoặc xóa nó trong refactor kiến trúc. Nếu HEAD đã có thì bảo toàn cả form tích hợp và tồn kho riêng, nhà cung cấp/đơn giá nhập, lưu nháp/duyệt và tạo kích hoạt theo hành vi thật. Tương tự, không tự bỏ Idempotency-Key vì một quyết định lịch sử nếu contract hiện tại vẫn sử dụng.

## 8. Trình tự triển khai và chiến lược kiểm chứng

Thực hiện theo 7 giai đoạn trong prompt đi kèm, không đảo thành tách hàng loạt business component trước khi có hệ thống primitive/composite. Có thể triển khai một lát cắt thử nghiệm để kiểm chứng primitive/composite trước khi nhân rộng. Mỗi giai đoạn phải có gate, không tạo placeholder hoặc migration bỏ dở.

### Baseline bắt buộc

Trước khi sửa: đọc source, config, `docs/frontend-refactor/AGENTS.md` (đọc tường minh) và repo instructions, CI workflow, scripts, test fixtures; xác định trạng thái nhánh/worktree. Build/lint baseline và chạy nhóm test đại diện. Ghi nhận lỗi sẵn có. Chụp ảnh baseline cùng browser, viewport, dữ liệu, font, thời gian/các yếu tố động được kiểm soát. Không dùng ảnh evidence cũ thay cho baseline HEAD.

Kiểm tra mobile 375px, tablet 768px, desktop 1440px (bổ sung breakpoint 320/1024 nếu layout yêu cầu). Bao phủ storefront và admin, các trạng thái hover/focus/disabled/loading/error/empty/dialog/menu/form. Dùng pixel diff + xem ảnh + DOM/computed style/geometry + hành vi. Không dùng một ngưỡng phần trăm pixel duy nhất để miễn trừ sai lệch có ý nghĩa. Không che vùng thay đổi thật bằng mask. Chỉ mask yếu tố động không liên quan, ghi lý do. Nếu không có môi trường browser/fixture thì không tuyên bố UI parity đạt.

### Test theo phạm vi ảnh hưởng

Tên script dưới đây đã được quan sát trong `package.json` snapshot; xác minh lại ở HEAD và dùng lệnh thực tế. Với `npm run test:browser` đang nối nhiều script, ưu tiên chạy từng file Playwright bị ảnh hưởng ở các giai đoạn; cuối cùng chạy gate CI yêu cầu và toàn bộ nhóm FE thực sự chịu ảnh hưởng bởi shared UI/routing. Không chạy toàn bộ BE không liên quan chỉ vì đổi FE.

| Vùng thay đổi | Test ưu tiên |
|---|---|
| UI/CSS/layout | Build, lint, render smoke, admin-ux, storefront-browser, visual regression, responsive. |
| Auth/profile | API/render smoke, storefront-recovery, operational-completion, permission/access tests. |
| Catalog | test:selection, admin-product-management-browser, admin-attributes-browser, catalog-browser, product-summary-browser, header-mega-menu-browser, product-detail-cart-contract, homepage-artwork-browser. |
| Cart/Checkout | checkout-flow, product-detail-cart-contract, shopping-journey-browser, storefront-recovery, API smoke; request/race/duplicate scenarios. |
| Orders | customer-order-cancel-browser, admin-ux, operational-completion, checkout-flow. |
| Inventory/Access/Promotion | admin-ux, admin attributes/product tests nếu có giao cắt, operational-completion, audit-followup-browser, API smoke. |
| Report/Dashboard | test:reports, report-browser-smoke, render smoke, permission/drilldown. |
| Home/Content | about-browser-smoke, homepage-artwork-browser, shopping-discovery-browser, storefront-browser. |
| Cuối cùng | `npm run build`, `npm run lint`, `npm run test:architecture`, `npm run test:api`, `npm run test:render`, test selection/reports, browser suite chịu ảnh hưởng, visual parity và CI gate theo workflow. |

Không coi test chỉ kiểm tra mock là bằng chứng đã kết nối BE thật. Ghi rõ fixture/mock hay live environment. Không tự sửa BE để cho FE test pass. Nếu baseline lỗi, phân biệt lỗi đã có với regression mới, không âm thầm bỏ assertion.

### Tiêu chí hoàn thành

- Toàn bộ chức năng hiện có được đối chiếu, không bị mất; URL/contract/request/permission/state được bảo toàn.
- Hệ thống UI 3 cấp được áp dụng thật trên cả hai khu vực. Không còn tự thiết kế primitive đã chuẩn hóa hoặc clone cùng composite theo feature vô căn cứ.
- Shared không import feature/app; không cycle, không file/tầng dư thừa đã xác minh; tên và nơi sở hữu rõ ràng.
- Giao diện được kiểm chứng so với baseline; thay đổi có chủ đích được giải thích, không đổi nhận diện hoặc layout ngoài phạm vi.
- Kiểm chứng thay thế component bằng shadcn và báo cáo giới hạn tương thích.
- Các test/CI gate đạt hoặc blocker được báo cáo trung thực; không claim pass khi chưa chạy.

## 9. Git, skills và chất lượng code

- Chỉ triển khai trên `refactor/frontend-architecture`. Kiểm tra worktree sạch/dirty và thay đổi người khác; không reset/stash/overwrite ngoài ý muốn; không force push/rebase lịch sử đã chia sẻ. Không tạo nhánh triển khai mới nếu chưa được yêu cầu; worktree tạm chỉ để baseline/thử nghiệm nếu an toàn.
- Ưu tiên commit theo mốc có ý nghĩa và buildable, không theo từng file/component. Đề xuất nhóm: (1) nền tảng design system + primitive/composite đã có consumer; (2) migration các feature, có thể tách thành vài commit theo lát cắt rủi ro nếu cần; (3) app/layout/routing + cleanup/architecture/visual gates. Có thể gộp/tách hợp lý, không ép đúng số commit; commit message phản ánh thay đổi, không chứa test chưa chạy. Không push commit dở.
- Chạy kiểm tra tương đương CI local trước push. CI GitHub Actions cho commit mới chỉ chạy khi có ref/workflow phù hợp trên remote; không nói remote CI xanh trước khi commit được gửi nếu không có cơ chế đó. Chỉ push theo quyền và phạm vi được giao; khi push, kiểm tra run của đúng SHA và báo cáo trạng thái. Không sửa CI để bỏ gate.
- Tận dụng skills Code/Codex đang được cài hoặc repo cung cấp: tìm skill phù hợp với code review, kiến trúc, React/Tailwind/shadcn, refactor, Playwright/visual regression, CI/Git. Đọc hướng dẫn skill trước khi áp dụng, không bịa tên skill, không cài skill/dịch vụ mới hoặc đổi môi trường chỉ vì thiếu skill. Ưu tiên built-in tool và repo convention.
- Code TypeScript strict, props/type rõ ràng, tên có ý nghĩa, hàm ngắn theo trách nhiệm, format/indent đồng nhất. Không dùng `any`, `@ts-ignore`, eslint-disable hoặc workaround để che lỗi nếu không có lý do được chứng minh. Không tạo comment thừa; comment cần thiết ngắn gọn, ưu tiên tiếng Việt theo quy ước dự án. Giữ thông báo người dùng bằng tiếng Việt, không để lỗi kỹ thuật hoặc SQL lộ ra ngoài.
- Không tự đổi framework, nâng major, thêm Redux/Zustand/TanStack Query/React Hook Form hoặc thư viện chart mới trong đợt này. Chỉ đề xuất nếu có căn cứ và cần quyết định riêng.

## 10. Tình trạng và giới hạn tài liệu

Tài liệu này tổng hợp các quyết định và bằng chứng từ review source trước đó. Chưa sửa source, chưa build/test/CI hoặc xác nhận pixel parity trong quá trình viết tài liệu. Cây file là mục tiêu đã được tinh giản theo yêu cầu chống phân mảnh; file/hook mới chỉ được tạo khi chứng minh nhu cầu. Kiến trúc 3 cấp, quyền sở hữu feature, giữ giao diện/nghiệp vụ, thứ tự 7 giai đoạn và chiến lược test/commit là ràng buộc; số file, tên cục bộ và lựa chọn implementation cụ thể là quyết định linh hoạt có kiểm chứng.
