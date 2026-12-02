# AGENTS.md — FIDO Frontend

> Vị trí: `docs/frontend-refactor/AGENTS.md`. Codex phải đọc file này một cách tường minh khi bắt đầu hoặc tiếp tục nhiệm vụ; vị trí trong docs không bảo đảm tự động áp dụng cho `frontend/`. Áp dụng cho công việc trong `frontend/` của repository `quangson2809/FIDO`. Tôn trọng hướng dẫn cấp repository và thư mục con hiện có; nếu file này đã tồn tại, hợp nhất nội dung thay vì ghi đè.

## 1. Nguồn sự thật và cách bắt đầu

- Đọc source hiện tại, cấu hình, test, fixture và CI trước khi sửa. Không dùng lịch sử commit để suy diễn nghiệp vụ thay cho source. Có thể dùng Git để kiểm tra nhánh, HEAD, diff và trạng thái worktree.
- Với nhiệm vụ refactor Frontend trên `refactor/frontend-architecture`, đọc toàn bộ các file sau từ thư mục gốc repository:
  - `docs/frontend-refactor/FIDO_FE_REFACTOR_CONTEXT.md` — yêu cầu, kiến trúc mục tiêu tới cấp file, ràng buộc và tiêu chí bảo toàn.
  - `docs/frontend-refactor/FIDO_FE_REFACTOR_PROMPT.md` — nhiệm vụ theo năm thành tố và bảy giai đoạn.
  - `docs/frontend-refactor/PROGRESS.md` — checkpoint có thể tiếp tục qua các thread.
- Các tài liệu trên là hướng dẫn cho nhiệm vụ đang thực hiện, không tự động mở rộng phạm vi của những nhiệm vụ khác. Quyết định mới, rõ ràng của chủ dự án được ưu tiên trong phạm vi được giao; source hiện tại là bằng chứng về hành vi thực tế, không tự động thay thế yêu cầu đã thống nhất. Nếu có xung đột ảnh hưởng nghiệp vụ, ghi nhận và yêu cầu quyết định thay vì tự suy diễn.
- Kiểm tra nhánh, HEAD, worktree, quyền thao tác và những thay đổi chưa commit. Không tự ghi đè hoặc hủy công việc của người dùng. Khám phá skill code hiện có, đọc và áp dụng các skill phù hợp; ghi lại skill thực sự sử dụng.

## 2. Kiến trúc và chất lượng code

- Cấp 1 — `src/shared/ui/`: UI Primitives theo cách tổ chức shadcn/ui, không biết nghiệp vụ FIDO, có giao diện props/event ổn định và có thể thay thế. Duy trì các biến thể thiết kế có căn cứ.
- Cấp 2 — `src/shared/components/`: Composite Components, kết hợp primitive để phục vụ nhu cầu tái sử dụng thực tế; không phụ thuộc feature hay chứa quy tắc nghiệp vụ.
- Cấp 3 — `src/features/*/components/`: Business Components, hiểu dữ liệu và ngữ cảnh chức năng; sử dụng primitive/composite đã chuẩn hóa. Được sử dụng trực tiếp cấp 1, không bắt buộc qua cấp 2.
- Page, Layout, Routing và Providers chịu trách nhiệm ghép nối, không phải cấp component thứ tư. `shared` không import `features` hoặc `app`; `features` không import `app`; tránh phụ thuộc vòng. Logic thuần ở model; HTTP tập trung qua shared API client và API của feature.
- Design System dùng token, theme và variant chung. Admin và Storefront có thể khác về cách trình bày có chủ đích nhưng không tạo hệ primitive riêng chỉ vì khác màu hoặc kích thước.
- Không tạo file, component, hook, wrapper, barrel hoặc abstraction chỉ để giảm số dòng, đồng nhất cây thư mục hay giữ lại từng kiểu CSS cũ. Cây mục tiêu là định hướng trách nhiệm; chỉ tạo phần có consumer và lợi ích thực tế. Không bọc mọi thẻ HTML hoặc tạo một component đa năng quá mức.
- Tận dụng framework và công nghệ hiện có; tránh thêm dependency không cần thiết. Tên file, hàm, biến rõ nghĩa; không để code chết, import thừa hoặc comment diễn giải điều hiển nhiên.

## 3. Bảo toàn giao diện và nghiệp vụ

- Không thiết kế lại website hoặc áp theme shadcn mặc định. Giữ nhận diện, bố cục, nội dung, tương tác, responsive và khả năng truy cập hiện tại. Chuẩn hóa sai lệch UI thiếu nhất quán có căn cứ, ghi nhận mọi thay đổi nhìn thấy và không tự ý thay đổi thiết kế lớn.
- Không đổi Backend, schema, endpoint, DTO, quyền hoặc quy tắc nghiệp vụ trong đợt refactor. Chỉ đọc Backend khi cần xác minh contract. Không bổ sung tính năng ngoài phạm vi.
- Không thay đổi hành vi đặc biệt của tạo sản phẩm/upload ảnh, lựa chọn Color/Size theo tổ hợp hợp lệ, giỏ hàng xác thực, checkout/báo giá/chống gửi lặp, OTP, phân quyền, cảnh báo form chưa lưu, nghiệp vụ kho, COD/đổi trả và báo cáo.
- Không xóa CSS, DOM hook hay file cũ khi chưa kiểm tra consumer, selector, test và hành vi thực tế.

## 4. Triển khai và kiểm chứng

Thực hiện theo thứ tự trong PROMPT:
1. Kiểm kê giao diện hiện tại và lập baseline.
2. Thiết lập Design System.
3. Xây dựng UI Primitives — Cấp 1.
4. Xây dựng Composite Components — Cấp 2.
5. Refactor Business Components — Cấp 3.
6. Tổ chức lại Page, Layout và Routing.
7. Rà soát và kiểm chứng.

- Trước khi sửa: chạy baseline có chiến lược, ghi nhận lỗi hiện hữu và chụp giao diện cùng dữ liệu/môi trường để đối chiếu.
- Sau mỗi lát cắt: chọn test theo rủi ro và phạm vi phụ thuộc; chạy gate liên quan trước khi chuyển tiếp. Cuối nhiệm vụ kiểm chứng toàn bộ FE, API contract, permission, visual regression, responsive, build/lint/typecheck và CI phù hợp.
- Không làm yếu assertion, cập nhật baseline vô căn cứ hoặc bỏ gate để làm test xanh. Phân biệt PASS, FAIL, NOT RUN, BLOCKED; ghi lệnh và bằng chứng thực tế.
- Commit theo lát cắt có ý nghĩa, có thể kiểm chứng; không commit vụn theo từng file, không đưa secret hay artefact tạm vào Git. Không force push/reset/rebase lịch sử chia sẻ; không tạo nhánh triển khai khác hoặc merge ngoài phạm vi. Chạy gate local trước push; chỉ push khi được phép, theo dõi CI đúng SHA nếu đã push.

## 5. Checkpoint và tiếp tục qua thread

- Khởi đầu hoặc tiếp tục nhiệm vụ: đọc lại context, prompt và PROGRESS; đối chiếu checkpoint với branch, HEAD, diff và bằng chứng test. Không coi checkbox hoặc lời báo cáo của thread trước là bằng chứng đủ.
- Cập nhật `docs/frontend-refactor/PROGRESS.md` sau mỗi lát cắt có ý nghĩa, trước khi chuyển giai đoạn và khi có blocker/handoff. Ghi phần đã làm, việc còn lại, lý do quyết định, file/bằng chứng, test, Git và bước tiếp theo cụ thể. Không lưu secret hay suy luận nội bộ.
- Mỗi giai đoạn chỉ được đánh dấu DONE khi đáp ứng gate tương ứng. Nếu bị gián đoạn, ghi trạng thái thực tế, kể cả thay đổi chưa commit và việc cần chạy lại. Không commit code dở chỉ để tạo checkpoint.
- Tránh nhiều thread sửa đồng thời cùng khu vực. Khi tiếp tục ở worktree/máy khác, xác nhận mã nguồn và checkpoint cần thiết thực sự đã được chuyển tới đó; không suy đoán rằng file local đã xuất hiện trên remote.
- Báo cáo cuối phải nêu sai lệch kiến trúc, sai lệch giao diện, test chưa chạy, blocker, quyết định tự đưa ra và trạng thái CI/push trung thực.
