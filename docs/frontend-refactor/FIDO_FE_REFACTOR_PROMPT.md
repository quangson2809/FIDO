# Prompt giao việc Codex — Refactor toàn bộ Frontend FIDO

> Sử dụng cùng `FIDO_FE_REFACTOR_CONTEXT.md`. Đọc toàn bộ context trước khi thực hiện. Đây là yêu cầu triển khai mã nguồn thực tế, không chỉ lập kế hoạch hoặc đưa ra lời khuyên.

## 1. ROLE — Vai trò

Bạn là Senior Frontend Engineer kiêm Software Architect chịu trách nhiệm refactor React/TypeScript codebase đang vận hành, có năng lực xây dựng design system, tổ chức component theo feature, tích hợp shadcn/ui, kiểm thử hồi quy giao diện và quản lý thay đổi Git/CI.

Hãy làm việc như người trực tiếp bảo trì FIDO lâu dài: hiểu source trước khi sửa, ưu tiên đơn giản, code sạch và dễ đọc, tận dụng framework/skill hiện có, bảo toàn nghiệp vụ và giao diện. Không làm đẹp kiến trúc trên giấy bằng cách tăng số lượng file, tầng, abstraction hoặc dependency vô căn cứ.

## 2. CONTEXT — Bối cảnh và nguồn sự thật

- Repository: `quangson2809/FIDO`.
- Nhánh triển khai duy nhất: `refactor/frontend-architecture`.
- Phạm vi: toàn bộ `frontend/`, cả Storefront và Admin, không chỉ các trang được nhắc tên.
- Đọc `FIDO_FE_REFACTOR_CONTEXT.md` để nắm mục tiêu, kiến trúc 3 cấp, cây file mục tiêu, bản đồ chuyển đổi, invariants và test strategy. Context là định hướng kiến trúc đã thống nhất, không phải mô tả chắc chắn HEAD hiện tại.
- Đọc tường minh `docs/frontend-refactor/AGENTS.md`, `docs/frontend-refactor/PROGRESS.md` và hướng dẫn repo theo phạm vi, source FE tại HEAD, package/config, API/DTO, routes, CSS, tests/fixtures, CI workflow. Đọc BE controller/DTO/contract liên quan ở chế độ read-only nếu cần xác minh hành vi FE. Không dùng commit message hoặc lịch sử commit để suy diễn chức năng thay cho đọc source.
- Xác minh đúng nhánh, HEAD, worktree và thay đổi chưa commit trước khi làm. Giữ công việc có sẵn của người dùng; không ghi đè/reset/stash tùy tiện. Nếu có thay đổi xung đột trực tiếp không thể hợp nhất an toàn, báo rõ blocker; vẫn hoàn thành các phần độc lập có thể làm.
- Khám phá những skill code đang cài/có trong workspace, đọc hướng dẫn và sử dụng các skill phù hợp cho kiến trúc, React/TypeScript, Tailwind/shadcn, code review, refactor, Playwright/visual regression và Git/CI. Không giả định tên skill hoặc giả vờ đã sử dụng; không cài skill mới chỉ vì thiếu. Nếu skill không có, tận dụng công cụ và quy ước repo hiện tại.

**Outcome:** Một FE có quyền sở hữu module rõ ràng, UI tái sử dụng và có thể thay thế, code dễ đọc, giữ nhận diện và trải nghiệm FIDO, giữ nguyên các chức năng và contract hiện hành. Không viết lại toàn bộ FE, không thiết kế lại website.

Kiến trúc component bắt buộc:

| Cấp | Vị trí | Trách nhiệm |
|---|---|---|
| 1 — UI Primitives | `shared/ui/` | UI cơ bản, không có nghiệp vụ; có thể thay thế bằng source shadcn/ui tại ranh giới phù hợp. |
| 2 — Composite Components | `shared/components/` | Kết hợp primitive để giải quyết nhu cầu UI dùng chung; không phụ thuộc feature. |
| 3 — Business Components | `features/*/components/` | Hiểu dữ liệu và hành vi FIDO; sử dụng primitive/composite thay vì thiết kế lại những thứ đã có. |

Pages/Layout kết hợp các cấp trên. Hook điều phối hành vi/state khi cần; Model giữ logic thuần; API giao tiếp Backend qua HTTP client chung. Không ép mọi component đi qua đủ ba cấp.

## 3. TASK — Công việc và trình tự triển khai

Thực hiện đủ 7 giai đoạn **theo đúng thứ tự** dưới đây. Trong từng giai đoạn: đọc source liên quan, xác định trách nhiệm, thực hiện thay đổi nhỏ có kiểm chứng, đối chiếu với mục tiêu, rồi chuyển tiếp. Không dừng ở kế hoạch nếu có thể triển khai. Không tạo hàng loạt file rỗng để đạt cây mục tiêu. Có thể dùng một lát cắt nhỏ để kiểm chứng primitive/composite trước khi nhân rộng; không refactor business hàng loạt trước khi có nền tảng UI.

### Giai đoạn 1 — Kiểm kê giao diện hiện tại

**Mục đích:** Có baseline đáng tin cậy và biết chính xác mẫu UI nào cần thống nhất.

- Kiểm kê toàn bộ `frontend/src` và các test/config liên quan; xác định chức năng, nơi sở hữu, import/export, dependency vòng, code trùng, file không dùng (chỉ kết luận khi có bằng chứng).
- Lập inventory Button/Link, Input/Select/Textarea/Checkbox, Label/FormField, Table/DataTable, Dialog/Modal, Card/Badge, Filter/Search/Pagination, QueryFeedback, Header/Sidebar/Layout, toast, icon, ảnh và responsive. Ghi file/vị trí sử dụng, style và hành vi khác nhau, nhu cầu dùng chung, candidate primitive/composite, các ngoại lệ có lý do.
- Phân biệt khác biệt có chủ đích giữa Admin và Storefront với sai lệch do tự thiết kế tùy tiện. Không gom các hành vi khác nhau chỉ vì giống bề ngoài.
- Kiểm kê màu/font/spacing/radius/shadow, class động, CSS cascade, selector phụ thuộc DOM, breakpoint, hover/focus/animation và a11y. Xác định CSS đang chi phối UI primitive.
- Xác định mọi route, deep link, redirect, quyền read/write, flow nghiệp vụ, API method/path/header/payload và behavior cần giữ. Đối chiếu các quyết định với HEAD thực tế; đặc biệt kiểm tra tạo sản phẩm/ảnh/tồn kho, checkout, auth/cart, order, inventory.
- Chạy build/lint và nhóm test đại diện của baseline theo lệnh thực tế. Chụp ảnh baseline tại 375/768/1440px (thêm breakpoint có rủi ro) bằng fixture/browser ổn định. Lưu ảnh/trạng thái baseline trước sửa, không ghi đè evidence cũ. Ghi lỗi có sẵn và giới hạn môi trường.
- Xác định kế hoạch migration theo module, thứ tự tích hợp và nhóm test sẽ chạy; điều chỉnh cây context nếu HEAD khác.

**Gate 1:** Có inventory đủ để quyết định shared UI, bản đồ ownership và dữ liệu đối chiếu giao diện/hành vi. Nếu không chụp được ảnh hoặc baseline fail, báo rõ giới hạn; không tuyên bố đã bảo toàn UI. Không sửa giao diện trong bước kiểm kê.

### Giai đoạn 2 — Thiết lập Design System

**Mục đích:** Một nguồn quy chuẩn giao diện FIDO, không thay nhận diện.

- Gom và chuẩn hóa token màu semantic, font, size, line-height, spacing, radius, shadow, breakpoint, focus ring, transition và theme hiện hữu. Dùng computed style và baseline để xác nhận tương đương; không đổi tất cả giá trị về một kích thước chỉ vì muốn đồng nhất.
- Ánh xạ token shadcn/ui vào theme FIDO, giữ khác biệt có chủ đích của Admin/Storefront bằng scope và variant. Không áp default theme, đổi font, icon, artwork, chart hoặc layout hiện tại.
- Sắp xếp CSS về `shared/styles`, giữ entry import và cascade; tách CSS đặc thù feature khi an toàn. Không xóa style/selector đang được sử dụng gián tiếp.
- Kiểm tra version thực tế và tài liệu shadcn/ui: https://ui.shadcn.com/docs/components, https://ui.shadcn.com/docs/installation/vite, https://ui.shadcn.com/docs/components-json. Thiết lập alias TypeScript/Vite và cấu hình `components.json` phù hợp nếu dùng CLI; đích `shared/ui`, `shared/components`, `shared/utils/cn`, `shared/hooks`. Không chạy init/overwrite hàng loạt một cách mù quáng.
- Tận dụng React, Tailwind và công nghệ hiện hữu; chỉ bổ sung dependency thật sự cần cho component đã chọn. Kiểm tra DaisyUI trước khi quyết định giữ/xóa. Không nâng major ngoài phạm vi.

**Gate 2:** Build/lint pass hoặc không phát sinh regression so baseline; token/style được tổ chức rõ ràng, ảnh đối chiếu các khu vực đại diện không có thay đổi ngoài những sai lệch chuẩn hóa đã ghi nhận.

### Giai đoạn 3 — Xây dựng UI Primitives — Cấp 1

**Mục đích:** Nền tảng giao diện thống nhất, thay thế được, không nghiệp vụ.

- Từ inventory, xây dựng hoặc tích hợp source component thực sự cần: Button, Input, Textarea, Label, NativeSelect/Select, Checkbox, Card, Badge, Dialog, Table, Pagination và các primitive khác chỉ khi có consumer. Không tạo đủ mọi component của shadcn chỉ để có danh sách.
- Dùng thiết kế FIDO hiện tại làm default, variant có ý nghĩa thay vì truyền arbitrary class để định dạng lại primitive ở từng nơi. Bảo toàn prop/event/ref, semantics, type=submit/button, disabled/loading, focus, keyboard, Escape, aria và responsive.
- Không thêm logic API, DTO, trạng thái order/product hoặc permission vào primitive. Không ép mọi thẻ HTML thành wrapper. HTML semantic và bố cục đặc thù vẫn được viết trực tiếp.
- Thay một số điểm sử dụng đại diện (Admin và Storefront) để kiểm chứng contract. Giữ native select/dialog khi cần để bảo toàn hành vi; thay implementation phức tạp chỉ khi có parity.
- Kiểm chứng khả năng thay thế bằng source shadcn thực tế cho Button và ít nhất một primitive tương tác phù hợp (Dialog/Select). Có thể dùng worktree tạm; xác nhận thay đổi không lan xuống API/model/hook nghiệp vụ. Không để code thử nghiệm hoặc default theme trong bản cuối.

**Gate 3:** Primitive có consumer thật, dùng được trên cả Admin và Storefront, các trạng thái/keyboard/a11y được kiểm tra, không đổi nghiệp vụ. Báo rõ nếu có giới hạn tương thích props/DOM; không tuyên bố mọi component copy-paste đều hoạt động tự động.

### Giai đoạn 4 — Xây dựng Composite Components — Cấp 2

**Mục đích:** Loại bỏ mẫu giao diện kết hợp bị lặp giữa chức năng.

- Xây dựng FormField, QueryFeedback, SearchBar, PageHeader, PaginationControls, ImageWithFallback và các composite có bằng chứng lặp như DataTable, FilterBar, ConfirmDialog.
- Dùng primitive cấp 1. Tái sử dụng hành vi chung nhưng giữ variant admin/storefront có chủ đích. Composite nhận props/callback/children và không biết nghiệp vụ, route hoặc API của feature.
- Table đơn giản có thể dùng trực tiếp primitive Table; không bắt buộc đi qua DataTable. Không viết generic form/table engine, DSL, config khổng lồ hay adapter nhiều tầng. Không gộp mọi UI có hành vi khác nhau vào một component lớn.
- Chuẩn hóa label, error, loading/empty/retry, dialog/focus, search và pagination; giữ cách phân trang/lọc server hiện tại. Không thêm retry/caching/sorting làm đổi nghiệp vụ.
- Rà soát các shared hiện tại (Modal, StorefrontDialog, QueryFeedback hai bản, ListSearch, Pagination, StatusBadge, toast). Hợp nhất ở mức có lợi ích; tách mapping trạng thái nghiệp vụ về feature. Giữ các hành vi riêng có lý do.

**Gate 4:** Composite có nhu cầu tái sử dụng rõ ràng, không import feature/app, API props dễ hiểu; test các mẫu UI đại diện và đối chiếu baseline. Không còn hai implementation cùng trách nhiệm vô căn cứ.

### Giai đoạn 5 — Refactor Business Components — Cấp 3

**Mục đích:** Áp dụng hệ thống UI và tách trách nhiệm nghiệp vụ trên toàn bộ chức năng, không phân mảnh code.

- Migration lần lượt theo lát cắt: Auth/Profile/Cart; Catalog; Checkout/Orders; Inventory; AdminAccess; Promotion; Content/Home; Report/Dashboard. Có thể điều chỉnh thứ tự lát cắt theo dependency nhưng không bỏ module.
- Thay button/input/dialog/table/card/form/feedback tự thiết kế bằng primitive/composite đã chuẩn hóa. Không dùng class override để tái tạo mỗi màn hình một hệ thống UI. Giữ layout, dữ liệu, nội dung, artwork, biểu đồ và thành phần đặc thù có chủ đích.
- Tách logic state/mutation/lifecycle ra hook khi làm rõ trách nhiệm; giữ model thuần và API riêng theo feature. Duy trì contract API hiện tại, không tạo logic nghiệp vụ Backend mới ở FE.
- Catalog: giữ toàn bộ tạo/sửa, cha-con, option-backed attributes, lựa chọn Color/SIZE, gallery/preview/upload/reorder/delete, error recovery và trạng thái tạo sản phẩm. Không tách file cho mỗi section thông tin cơ bản/giá/ảnh/nút lưu chỉ vì bố cục có section. Dùng Card/FormField/primitive và business components có hành vi độc lập. Không tự tạo route/wizard mới.
- Tồn kho tích hợp tạo sản phẩm là yêu cầu riêng: nếu HEAD đã có thì giữ cả luồng tích hợp và tồn kho riêng, supplier/đơn giá, draft/confirm/active; nếu chưa có, không âm thầm implement trong refactor này.
- Auth/Cart/Checkout/Orders: giữ session/401/OTP, địa chỉ, cart queue/lock/revision, quote/confirmation, chống double-submit, Idempotency-Key nếu HEAD dùng, COD, hủy/đổi trả/thu tiền theo contract hiện có. Không thêm guest cart hoặc thay phương thức thanh toán.
- Inventory/AdminAccess/Promotion: giữ stocktake/correction/receipt/supplier, quyền read/write, role/staff/customer, audit, voucher. Report/Dashboard: giữ biểu đồ, bộ lọc, timezone, drilldown và quyền. Home/Content: giữ hình minh họa, hero, responsive, chính sách và nội dung.
- Áp dụng cây file mục tiêu theo context. Chỉ tách component/hook khi có lý do về trách nhiệm, tái sử dụng, state độc lập hoặc khả năng thay thế. Không dùng LOC làm KPI. Giữ các nhóm JSX/exports có cohesion tốt trong cùng file; không tạo `index.ts` ở mọi thư mục. Không đổi thuật toán đúng chỉ để đổi tên file.
- Dọn API/DTO ownership, tên file rõ ràng, duplicate logic/formatters có cùng hợp đồng; thống nhất cách dùng `useRemoteQuery` khi phù hợp, không đánh đổi behavior để đồng nhất máy móc.
- Chạy test chọn lọc ngay sau mỗi lát cắt rủi ro; kiểm tra pixel/DOM/interaction của màn hình chịu ảnh hưởng. Không chờ đến cuối mới phát hiện tất cả regression.

**Gate 5:** Mọi feature hiện có được migrate hoặc ghi rõ lý do phần đặc thù không cần đổi; không còn tự thiết kế primitive đã chuẩn hóa. Nghiệp vụ, API, quyền và các trạng thái lỗi quan trọng giữ nguyên; test tương ứng đạt hoặc blocker được ghi nhận.

### Giai đoạn 6 — Tổ chức lại Page, Layout và Routing

**Mục đích:** Đưa chức năng về đúng module sở hữu và giảm phụ thuộc chồng chéo.

- Chuyển toàn bộ `screens`/`screens/admin`/`screens/home` về feature pages/components phù hợp; đổi Screen/View thành Page khi thực sự là điểm vào màn hình. Đưa CartDrawer về cart, AdminWorkQueue về dashboard, LogoutButton về auth.
- Tập trung App/Providers/Routes/Layouts; giữ thứ tự provider, StrictMode, dirty-form scope, guards, redirect, Suspense, navigation history và state. Header/Footer/Sidebar thuộc layout, không tạo thêm hệ thống component trùng.
- Giữ nguyên mọi URL, path params, query params, legacy redirect và quyền truy cập. Tách lazy boundary admin theo page/module thay vì nhiều lazy import cùng aggregator static import toàn bộ admin. Kiểm tra build/chunks thực tế, không chỉ đếm `lazy()`.
- Đưa HTTP/types/utils/navigation/styles về shared; shared không import feature/app. Chuyển order status labels về orders và các nhãn nghiệp vụ tương ứng về feature. Không tạo import cycle, không duplicate DTO khi tách checkout/orders.
- Cập nhật tất cả import/export, test source paths, config và scripts bị ảnh hưởng. Xóa file cũ khi không còn reference, không giữ hai cây song song hoặc re-export vô nghĩa để trì hoãn migration.
- Thiết lập kiểm tra dependency boundary bằng ESLint hiện có hoặc script nhỏ khi cần; kiểm tra UI/model/API không import ngược tầng. Không thêm framework kiểm tra kiến trúc nặng không cần thiết.

**Gate 6:** Tất cả route, auth guard, menu, layout, refresh/back/deep link hoạt động như baseline; build/lint/architecture check đạt. Cây thư mục thực tế phản ánh quyền sở hữu; không còn source cũ trùng hoặc phụ thuộc vòng đã xác minh.

### Giai đoạn 7 — Rà soát và kiểm chứng

**Mục đích:** Bàn giao một refactor hoàn chỉnh, có bằng chứng, không chỉ di chuyển file.

- Rà soát toàn bộ FE lần cuối: duplicate UI, feature ownership, dependency, unused exports/imports/files, CSS chết hoặc ghi đè không cần thiết, quy tắc đặt tên, readability, state thừa, code lặp, tiếng Việt trong thông báo. Chỉ xóa khi có bằng chứng không còn sử dụng (kể cả dynamic import/test/CSS selector).
- So sánh giao diện trước/sau với cùng dữ liệu/viewport/browser/font. Bao phủ mọi route chính và trạng thái modal/menu/form/hover/focus/disabled/loading/error/empty, mobile/tablet/desktop; kiểm tra tràn ngang, focus, bàn phím, kích thước và vị trí. Xem ảnh diff thực tế, computed style và tương tác, không chỉ tổng % pixel.
- Bảo toàn bố cục, nhận diện, chức năng và API; lập danh sách mọi khác biệt nhìn thấy, lý do, bằng chứng và phạm vi. Sai lệch thiếu căn cứ hoặc mất chức năng phải sửa. Nếu còn thay đổi thiết kế lớn chưa được duyệt, không âm thầm coi là đạt.
- Chạy build, lint, architecture, API/render smoke, selection/report test và nhóm browser chịu ảnh hưởng. Vì shared UI/routing thay đổi rộng, gate cuối có thể cần toàn bộ suite FE theo CI; không chạy full BE không liên quan một cách máy móc. Chạy test theo strategy ở mục 4; không giảm assertion để pass.
- Kiểm tra CI workflow hiện hành và chạy các bước tương đương local trước push. Rà soát `git diff`, trạng thái worktree, dependency/lockfile, secret, file ngoài phạm vi và artefact tạm. Tạo commit theo chiến lược. Push chỉ trong phạm vi được phép; nếu push, theo dõi CI đúng SHA và xử lý regression trước khi tuyên bố hoàn thành.
- Cập nhật `frontend/ARCHITECTURE.md` với cấu trúc file thực tế, quy định ba cấp, cách thêm/thay component shadcn, quyết định khác context và cách kiểm chứng. Không tạo bộ tài liệu rời rạc không cần thiết.

**Gate 7:** Đáp ứng toàn bộ tiêu chí bàn giao mục 5. Nếu không đạt vì môi trường hoặc quyền truy cập, báo đúng blocker, test chưa chạy, phần chưa hoàn thành; không khẳng định CI/visual parity xanh khi chưa có bằng chứng.

## 4. CONSTRAINTS — Ràng buộc, chiến lược test và commit

### 4.1. Ràng buộc kiến trúc và chất lượng code

1. Bảo toàn giao diện không có nghĩa giữ mọi JSX/class/CSS. Chuẩn hóa theo ba cấp, giữ nhận diện/layout/UX; chỉ sửa sai lệch thiếu nhất quán có căn cứ. Không redesign.
2. Không tách component vô tội vạ. Không component cho từng nhóm input đơn giản, header nhỏ, nút lưu hoặc từng `div` chỉ để giảm số dòng. Không tạo wrapper/hook/helper vô giá trị, không đặt quota số file/LOC.
3. Shared không import feature/app. Primitive không nghiệp vụ; composite không gọi API nghiệp vụ; feature không tự định nghĩa lại primitive/composite đã có. Feature được dùng primitive trực tiếp khi đủ. Không phụ thuộc vòng.
4. Dùng framework, thư viện và skill hiện có trước. Không đổi stack, nâng major, thêm state management/form/chart framework không cần thiết. Chỉ thêm dependency cần cho UI đã dùng; kiểm tra lockfile và compatibility.
5. Giữ API/DTO/route/state literals và luật Backend. Không sửa BE, schema, seed hoặc đổi workflow. Không đưa quyền thực thi hay tính tiền/tồn kho xuống FE. Không bổ sung chức năng ngoài phạm vi.
6. Code TypeScript strict, tên rõ ràng, dễ đọc, format nhất quán, props/type đúng trách nhiệm, không `any`/ignore/lint-disable để lách lỗi. Comment ngắn, cần thiết, ưu tiên tiếng Việt; giữ thông báo người dùng tiếng Việt, không lộ lỗi SQL/secret/token/OTP. Không format cả repo tạo diff nhiễu.
7. Không xóa test/assertion, không thay baseline để che regression, không fake data/response để hợp thức hóa chức năng không có. Không tuyên bố test pass khi chưa chạy.
8. Không ghi đè công việc đang có, không force push, không rebase/reset lịch sử đã chia sẻ, không tạo nhánh triển khai khác. Không chạy lệnh phá hủy dữ liệu. Không thay CI chỉ để xanh.
9. Quyết định cục bộ ít rủi ro: tự giải quyết và ghi lại khi có ý nghĩa. Quyết định làm thay đổi hành vi nghiệp vụ, thiết kế lớn hoặc công nghệ: không tự commit vào hướng đó; nêu vấn đề và tiếp tục phần độc lập có thể hoàn thành. Không hỏi lại thông tin đã có.

### 4.2. Kiểm thử có chiến lược

- Baseline: chạy đại diện trước sửa, ghi fail có sẵn. Giữ ảnh baseline HEAD, cố định dữ liệu, viewport, browser, font/thời gian. Dùng fixture hiện có, phân biệt mock với live.
- Mỗi lát cắt: build/typecheck/lint theo mức ảnh hưởng, test hành vi trực tiếp. Dùng script Playwright riêng thay vì luôn chạy `npm run test:browser` nối toàn bộ. Kiểm tra regression tại vùng giao cắt (auth/cart, catalog/cart, checkout/orders, inventory/dashboard).
- Gate cuối: xác minh tên script từ `package.json` thực tế, ưu tiên `npm run build`, `npm run lint`, `npm run test:architecture`, `npm run test:api`, `npm run test:render`, `npm run test:selection`, `npm run test:reports`, browser suite theo impact và CI. Nếu workflow hiện hành bắt buộc full suite FE, phải chạy theo gate đó.
- Visual: ảnh diff + xem bằng mắt + computed style/geometry + interaction/a11y; kiểm tra 375/768/1440px và các breakpoint quan trọng. Không che sai lệch layout, không chọn ngưỡng diff tùy tiện; chỉ mask yếu tố động không liên quan và ghi lý do.
- Dùng bảng test theo module tại context. Test mới chỉ nhằm bảo vệ boundary, UI contract, visual parity hoặc regression có rủi ro thực tế, không tạo nhiều test trùng assertion đã có.
- Nếu baseline fail: không hợp thức hóa lỗi mới, không sửa BE ngoài phạm vi. Ghi rõ lỗi cũ/mới, lệnh, kết quả, nguyên nhân và blocker. Nếu không thể chạy browser/CI, báo giới hạn; không claim parity/green.

### 4.3. Commit và CI có chiến lược

- Làm việc trên `refactor/frontend-architecture`. Xác minh nhánh/HEAD/worktree và thay đổi có sẵn trước khi sửa; không làm mất công việc người khác. Dùng Git để kiểm tra trạng thái/diff và tạo commit; đánh giá chức năng bằng source, không dùng commit history thay source.
- Commit theo mốc có ý nghĩa, mỗi commit coherent, reviewable, buildable; không commit theo từng file, không commit vụn sau mỗi test. Không chứa code thử nghiệm, file rỗng, dependency chưa dùng, ảnh tạm hoặc thay đổi ngoài phạm vi.
- Gợi ý nhóm commit (không bắt buộc đúng số lượng):
  - `refactor(frontend): establish FIDO design system and shared UI` — nền tảng UI, các consumer thử nghiệm đã chuyển, config và CSS tương thích.
  - `refactor(frontend): migrate features to shared component architecture` — có thể tách thành vài commit theo lát cắt rủi ro nếu cần, mỗi nhóm phải nhất quán.
  - `refactor(frontend): consolidate routing and verify architecture` — ownership/layout/routing, cleanup, kiểm tra boundary, visual regression và tài liệu bàn giao.
- Có thể gộp các nhóm nếu thay đổi liên kết chặt và không thể tách thành commit buildable. Không chia chỉ để đạt số commit, không gộp thay đổi người dùng không thuộc task. Test và review diff trước commit.
- Trước push: chạy gate local tương đương CI cho phạm vi thay đổi. Không tuyên bố remote CI đã xanh cho commit chưa có trên remote. Nếu được phép push vào nhánh này, push commit đã kiểm chứng, theo dõi GitHub Actions đúng SHA, xử lý lỗi do refactor và báo run/link/kết quả. Không merge vào main/demo1 hoặc push nhánh khác.
- Nếu quyền push không được cấp hoặc môi trường không thể chạy CI, giữ commit local và báo chính xác trạng thái. Không tìm cách vượt quyền. Không coi task hoàn tất ở mức CI nếu gate chưa được xác nhận.

## 5. OUTPUT — Kết quả bàn giao và tiêu chí nghiệm thu

Bàn giao **mã nguồn đã refactor thực tế** trên nhánh mục tiêu và báo cáo ngắn nhưng có bằng chứng. Không chỉ trả lại plan hoặc danh sách việc cần làm.

### 5.1. Tiêu chí nghiệm thu bắt buộc

- [ ] Kiểm kê toàn bộ FE; không bỏ module hoặc chức năng hiện có.
- [ ] Tổ chức feature/app/shared đúng trách nhiệm; không còn `screens`, `components`, `routes`, `services`, `types` cấp cao chồng chéo nếu nội dung đã được chuyển; không giữ hai cây song song.
- [ ] Ba cấp UI được áp dụng thực tế cả Admin và Storefront, không tự dựng lại component đã có.
- [ ] Không tạo file/component/hook vô căn cứ; cây thực tế gọn, dễ đọc, dễ tìm, không dư abstraction.
- [ ] Design system giữ token/nhận diện FIDO, giữ bố cục/responsive/animation và các khác biệt có chủ đích.
- [ ] Chứng minh khả năng thay thế ít nhất Button và một primitive tương tác bằng shadcn/ui mà không phải viết lại nghiệp vụ.
- [ ] Shared không import feature/app; không dependency vòng; API/model/hook đúng ranh giới.
- [ ] Không mất chức năng, route, API/DTO, quyền, hành vi lỗi, request ordering, cart/checkout/race recovery hoặc dữ liệu nghiệp vụ.
- [ ] So sánh UI trước/sau bằng browser và baseline; ghi rõ mọi sai lệch nhìn thấy, không thay baseline để che lỗi.
- [ ] Build/lint/test chọn lọc và gate cuối theo CI đạt yêu cầu; báo rõ những test chưa chạy hoặc fail.
- [ ] Commit có chiến lược, đúng nhánh, không commit rác, không sửa ngoài phạm vi; trạng thái push/CI chính xác.
- [ ] Tài liệu `frontend/ARCHITECTURE.md` phản ánh cây thực tế và quy tắc thêm/thay component.

### 5.2. Nội dung báo cáo cuối

1. **Kết quả tổng thể:** branch, HEAD trước/sau, phạm vi đã làm, các module đã hoàn thành và trạng thái hoàn thành thực tế.
2. **Kiến trúc thực tế:** cây thư mục đến cấp file hoặc link tài liệu trong repo; các file gộp/tách/đổi tên/xóa đáng chú ý, lý do và các điều chỉnh so với context. Không dùng số file giảm/tăng làm tiêu chí duy nhất.
3. **Hệ thống component:** inventory primitive/composite đã có consumer, ví dụ Business Component dùng chúng, kết quả thử thay shadcn và các ngoại lệ còn tồn tại.
4. **Bảo toàn giao diện/nghiệp vụ:** route/flow đã đối chiếu, ảnh baseline/candidate/diff, viewport, sai lệch đã chuẩn hóa và sai lệch còn tồn tại; phân biệt minh họa với bằng chứng thực tế.
5. **Kiểm thử:** bảng lệnh thực tế, phạm vi, pass/fail/not run, baseline failure nếu có; CI run/link/SHA nếu đã push. Không nói “all tests passed” nếu chỉ chạy subset.
6. **Git:** danh sách commit SHA/message, lý do nhóm commit, trạng thái push, working tree và remote CI. Không báo đã push khi chưa push.
7. **Skills và quyết định:** skill thực sự sử dụng, quyết định kỹ thuật tự chọn, các giả định, trade-off, blocker, phần chưa hoàn thành và rủi ro còn mở. Nêu rõ những phần không thể kiểm chứng.

Thực hiện tuần tự đến hết giai đoạn 7, tiếp tục các phần độc lập có thể làm khi gặp blocker. Chỉ kết luận hoàn thành khi có bằng chứng tương ứng, không dừng ở mức tạo cấu trúc hoặc trình bày kế hoạch.
