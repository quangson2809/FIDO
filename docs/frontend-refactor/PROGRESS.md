# FIDO — Frontend Refactor Progress

**Repository:** `quangson2809/FIDO`  
**Nhánh triển khai:** `refactor/frontend-architecture`  
**Vị trí:** `docs/frontend-refactor/PROGRESS.md`  
**Trạng thái:** NOT STARTED — mẫu checkpoint khởi tạo, chưa triển khai hay chạy test trong phiên bàn giao này.

Tài liệu đi kèm: [Context](./FIDO_FE_REFACTOR_CONTEXT.md) · [Prompt](./FIDO_FE_REFACTOR_PROMPT.md) · [Frontend AGENTS](./AGENTS.md).

## 1. Checkpoint hiện tại

| Thông tin | Giá trị |
|---|---|
| Giai đoạn hiện tại | 1 — Kiểm kê giao diện hiện tại |
| Trạng thái | NOT STARTED |
| Cập nhật gần nhất (ngày/giờ, múi giờ) | Chưa cập nhật bởi Codex |
| Branch thực tế | Chưa xác minh trong môi trường Codex |
| Baseline HEAD SHA | Chưa xác minh |
| HEAD hiện tại | Chưa xác minh |
| Worktree / thay đổi có sẵn | Chưa kiểm tra |
| Remote / push | Chưa thực hiện trong nhiệm vụ này |
| CI cho HEAD hiện tại | Chưa kiểm chứng |
| Skill đã sử dụng | Chưa có |
| Baseline UI / test evidence | Chưa tạo |

**Bàn giao Git:** Nhánh này được tạo từ `demo1` sau fast-forward đến `594a281a8d9471734c5808f3caa599f16998e0d9`. CI Backend và Frontend tại SHA nguồn này đều thành công; đây không phải kết quả kiểm thử refactor. Codex phải xác minh lại HEAD/worktree và thiết lập baseline mới.

**Bước tiếp theo:** đọc hướng dẫn repository, hai tài liệu yêu cầu và source thực tế; kiểm tra nhánh/HEAD/worktree, khám phá skill; kiểm kê UI và thiết lập baseline theo giai đoạn 1 trong PROMPT.

## 2. Quy tắc cập nhật

- `NOT STARTED`: chưa thực hiện; `IN PROGRESS`: đã bắt đầu nhưng chưa đạt gate; `BLOCKED`: bị chặn; `DONE`: đủ bằng chứng và đạt gate.
- Sau mỗi lát cắt có ý nghĩa và trước khi chuyển giai đoạn, cập nhật bảng, log quyết định, kết quả kiểm thử và bước tiếp theo. Khi kết thúc phiên hoặc gặp blocker, lưu checkpoint với trạng thái thật. Giữ lại bằng chứng quan trọng để thread mới đối chiếu.
- Không đánh dấu DONE chỉ vì đã viết code hoặc build thành công. Không đổi tiêu chí nghiệm thu nếu chưa có căn cứ/ủy quyền.
- Chỉ ghi thông tin thực tế, không điền SHA, kết quả test, skill, ảnh, link CI giả định. Không lưu secret, token, dữ liệu cá nhân hay suy luận nội bộ.
- Nếu tài liệu khác với source, ghi nhận sự khác biệt và hướng xử lý. Không tự bổ sung nghiệp vụ. Nếu cần thay đổi kiến trúc mục tiêu, ghi lý do và tác động; nếu ảnh hưởng hành vi/phạm vi, xin quyết định chủ dự án.
- Duy trì file ngắn gọn, cập nhật snapshot hiện tại và giữ log quyết định/bằng chứng có giá trị; không sao chép lại toàn bộ CONTEXT/PROMPT.

## 3. Tiến độ bảy giai đoạn

Gate dưới đây là tóm tắt; dùng tiêu chí đầy đủ trong PROMPT và CONTEXT.

| Giai đoạn | Trạng thái | Gate cần đạt | Bằng chứng / SHA |
|---|---|---|---|
| 1. Kiểm kê giao diện hiện tại | NOT STARTED | Inventory UI, consumer, CSS, route, nghiệp vụ, baseline test/ảnh, lỗi có sẵn | — |
| 2. Thiết lập Design System | NOT STARTED | Token/theme/variant có nguồn từ giao diện FIDO, không đổi thiết kế ngoài phạm vi | — |
| 3. UI Primitives — Cấp 1 | NOT STARTED | Primitive có consumer thật, API tương thích shadcn ở mức phù hợp, không chứa nghiệp vụ, kiểm chứng hành vi | — |
| 4. Composite Components — Cấp 2 | NOT STARTED | Nhu cầu tái sử dụng được xác minh, không import feature, không trùng trách nhiệm | — |
| 5. Business Components — Cấp 3 | NOT STARTED | Tất cả feature được rà soát, sử dụng UI chung, logic đúng trách nhiệm, không tách vô căn cứ | — |
| 6. Page, Layout và Routing | NOT STARTED | Quyền sở hữu feature, URL/redirect/guard/providers/layout hoạt động đúng; kiểm tra dependency | — |
| 7. Rà soát và kiểm chứng | NOT STARTED | Visual/behavior/contract/responsive, code dư thừa, gate local, Git và CI theo phạm vi quyền | — |

## 4. Kiểm kê và phạm vi bao phủ

Cập nhật theo từng module. `Đã review` không đồng nghĩa với `đã refactor`; nếu giữ nguyên file/module, ghi lý do và bằng chứng.

| Khu vực | Review | Migration / giữ nguyên | Kiểm chứng | Ghi chú |
|---|---|---|---|---|
| Shared UI, CSS, API, utilities | — | — | — | |
| App, Layout, Routes, Providers | — | — | — | |
| Auth / Profile / OTP | — | — | — | |
| Catalog / Product / Metadata / Attributes | — | — | — | |
| Cart | — | — | — | |
| Checkout | — | — | — | |
| Orders (customer/admin) | — | — | — | |
| Inventory / Receipts / Suppliers | — | — | — | |
| Admin access / Customers / Staff / Roles / Audit | — | — | — | |
| Promotion / Vouchers | — | — | — | |
| Report / Dashboard | — | — | — | |
| Content / About / Policy | — | — | — | |
| Home / Storefront navigation | — | — | — | |

## 5. Quyết định kiến trúc và sai lệch

Các nguyên tắc đã thống nhất nằm trong CONTEXT; bảng này chỉ ghi quyết định phát sinh khi triển khai, gồm lý do không tạo hoặc gộp file so với cây mục tiêu, dependency mới/xóa và sai lệch UI có chủ đích.

| ID / ngày | Giai đoạn | Quyết định / vấn đề | Căn cứ từ source hoặc yêu cầu | Tác động / cần phê duyệt | Trạng thái |
|---|---|---|---|---|---|
| — | — | Chưa có quyết định triển khai | — | — | — |

## 6. Bằng chứng giao diện và kiểm thử

### Baseline và visual regression

Ghi môi trường, browser/version, viewport, fixture/dữ liệu, font và cách kiểm soát nội dung động. Dùng cùng điều kiện trước/sau; không dùng ảnh cũ thay cho baseline HEAD. Link phải trỏ tới artefact thực tế có thể truy cập.

| Màn hình / trạng thái | Viewport | Baseline | Sau refactor | Sai lệch / lý do | Kết quả |
|---|---|---|---|---|---|
| — | — | — | — | — | NOT RUN |

### Test và gate

| Ngày / HEAD | Lệnh thực tế | Phạm vi / lý do chọn | Kết quả (PASS/FAIL/NOT RUN/BLOCKED) | Bằng chứng / lỗi |
|---|---|---|---|---|
| — | — | Baseline và test triển khai chưa chạy | NOT RUN | — |

### Lỗi đã tồn tại trước refactor

| ID | Hiện tượng | Cách tái hiện / bằng chứng baseline | Phạm vi ảnh hưởng | Hướng xử lý |
|---|---|---|---|---|
| — | Chưa kiểm kê | — | — | — |

## 7. Git và CI

Commit theo mốc có ý nghĩa, không theo từng file. Không commit thay đổi dở chỉ để lưu tiến độ; checkpoint local cần được giữ hoặc bàn giao an toàn nếu đổi môi trường. Chỉ push khi được phép; local pass không đồng nghĩa remote CI pass.

| SHA | Commit message | Phạm vi / lý do nhóm | Gate local | Push / remote | CI run / SHA / kết quả |
|---|---|---|---|---|---|
| — | Chưa có commit của nhiệm vụ | — | NOT RUN | Chưa push | Chưa kiểm chứng |

## 8. Blocker và việc còn mở

| ID | Mức độ / giai đoạn | Vấn đề | Đã thử / bằng chứng | Cần ai quyết định hoặc bước xử lý | Trạng thái |
|---|---|---|---|---|---|
| — | — | Chưa có blocker được xác minh | — | — | — |

## 9. Handoff — cập nhật trước khi dừng hoặc chuyển thread

- **Việc cuối cùng đã hoàn thành:** chưa bắt đầu triển khai.
- **File/thay đổi chưa commit cần bảo toàn:** chưa kiểm tra worktree.
- **Bằng chứng đã kiểm chứng:** chưa có kết quả thực thi.
- **Việc cần chạy lại:** xác minh baseline và các gate theo PROMPT.
- **Việc tiếp theo cụ thể:** giai đoạn 1, kiểm kê source/UI và thiết lập baseline.
- **Điều kiện để chuyển giai đoạn:** đạt gate giai đoạn 1; ghi bằng chứng thực tế tại đây.

### Lệnh giao việc khi tiếp tục ở thread mới (copy vào Codex)

> Tiếp tục nhiệm vụ refactor Frontend FIDO trên nhánh `refactor/frontend-architecture`. Đọc hướng dẫn AGENTS.md theo phạm vi và đầy đủ bốn file trong `docs/frontend-refactor/` (bao gồm `AGENTS.md`). Đối chiếu PROGRESS.md với branch, HEAD, diff, source và bằng chứng kiểm thử thực tế; bảo toàn thay đổi đang có. Tiếp tục từ giai đoạn chưa đạt gate, không lặp lại phần đã kiểm chứng, không tự thay đổi phạm vi/kiến trúc đã thống nhất. Dùng skill phù hợp đang có, cập nhật PROGRESS sau mỗi lát cắt và trước khi chuyển giai đoạn. Thực hiện đến hết bảy giai đoạn hoặc blocker thực sự; báo cáo trung thực về test, visual regression, Git và CI.
