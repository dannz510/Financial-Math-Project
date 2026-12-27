# Nhật ký phát triển

## 2026-12-27 — Hoàn thiện trải nghiệm học tập và chuẩn hóa tài liệu

- **Múi giờ:** Asia/Ho_Chi_Minh (UTC+07:00).
- **Phiên làm việc:** `71bd1603-f190-423a-8325-bf887eca2e53`.
- **Nhánh:** `main`.
- **Commit nền lúc bắt đầu ghi nhận:** `d848a25` (`BIG UPDATE`, 23:36 +07).
- **Phạm vi:** các commit và thay đổi đã có trong repo ngày 27-12, cộng với việc sắp xếp tài nguyên/tài liệu đang thực hiện trong phiên này. Không ghi nhận thông tin trong `.env` hay giá trị cấu hình Firebase.

### Kết quả đạt được

- Hoàn thiện nền tảng học Toán Tài chính với lộ trình Bài 5–7, 9 công cụ tính toán, phòng thí nghiệm, luyện tập và sổ quỹ lớp.
- Phát triển Cashflow Citadel: cảnh 3D, mô hình CAT-330, các trạm/kịch bản, điều khiển FPV và phản hồi âm thanh.
- Bổ sung lời đọc MP3 cho hoạt ảnh lạm phát, xuất tài liệu học tập PDF trực tiếp từ ứng dụng và cập nhật trải nghiệm hiển thị.
- Thêm Winter 3D dùng Three.js và GLB; loại bỏ lớp chat/băng hồ không còn phù hợp; chế độ chỉ tải cảnh khi được bật và không chặn tương tác.
- Viết lại README sản phẩm và thay ảnh concept bằng ảnh chụp giao diện thật.
- Chuẩn hóa tài nguyên: mô hình tham khảo và tài liệu lớp được đưa khỏi root; MP3 chuyển vào `public/audio/narration/` và đường dẫn runtime được cập nhật.
- Tích hợp `@vercel/analytics` React component tại entry point; cần bật Analytics trên project Vercel sau khi triển khai.
- Tạo bộ tài liệu riêng cho tiến độ, roadmap, cấu trúc và kiến trúc hệ thống.
- Sửa popup hoàn thành chuyên đề tự bật khi tải trang: chỉ hiện sau thao tác hoàn thành bài cuối.

### Kiểm tra web, đăng nhập và lưu trữ

- [x] Trang chủ và 5 mục chính (Lộ trình, Thí nghiệm, Game 3D, Quỹ 12A1, Luyện tập) render được; sau tải lại sạch không có lỗi JavaScript trên console.
- [x] Chế độ khách hiển thị dữ liệu quỹ mẫu: thu `12.500.000 ₫`, chi `3.550.000 ₫`, số dư `8.950.000 ₫`.
- [x] Smoke test công thức: lãi kép `112.715.978 ₫`, khoản vay mẫu `9.995.231 ₫`.
- [x] Firebase client config có đủ trường bắt buộc và Firebase Auth khởi tạo trong trình duyệt; trạng thái hiện tại chưa đăng nhập.
- [ ] Chưa chạy popup Google OAuth thật; cần người dùng thực hiện đăng nhập để kiểm tra provider, quyền Sheets và token.
- [x] `/api/db/bootstrap` trả `401` khi không gửi token; đây là hành vi đúng của route được bảo vệ.
- [x] API AI trả `400` với body sai định dạng; không gọi Gemini trong kiểm tra này.
- [x] Regression popup: đủ 3 bài đã lưu thì tải lại không mở popup; hoàn thành Bài 7 từ trạng thái 2/3 thì popup mở; dữ liệu trình duyệt được khôi phục sau test.
- [ ] Không thể xác nhận PostgreSQL: môi trường hiện thiếu `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`; không có truy vấn/ghi dữ liệu nào được gửi tới DB.

### Vấn đề cần xử lý

- Đăng nhập hiện vẫn hiện thông báo “đã bật đồng bộ Cloud SQL & Sheets” dù bootstrap có thể lỗi hoặc access token Sheets không có; cần tách trạng thái đăng nhập khỏi trạng thái đồng bộ.
- Một số thao tác cloud có thể âm thầm giữ/fallback dữ liệu local khi server lỗi; cần thông báo rõ và quy định cách reconcile để tránh người dùng nghĩ dữ liệu đã đồng bộ.
- Game phát cảnh báo không nghiêm trọng `THREE.Clock` deprecated; thay bằng `THREE.Timer` theo API hiện hành.
- Cài `@vercel/analytics` cần `--legacy-peer-deps` do xung đột peer dependency có sẵn giữa Vite 8 và `esbuild` 0.25; npm cũng báo 5 advisory (4 moderate, 1 high). Chưa chạy `npm audit fix`.
- Kiểm tra sạch sau HMR: ứng dụng render bình thường, không còn lỗi hook; Vercel chưa nhận dữ liệu vì chưa bật/deploy Analytics trên dashboard.

### Mốc Git trong ngày

| Commit | Mốc |
| --- | --- |
| `542abd0` | Khởi tạo nền tảng Toán Tài chính tương tác. |
| `e782309` | Thêm màn hình Game 3D và cập nhật hướng dẫn. |
| `d5a094b` | Bổ sung kịch bản Citadel, âm thanh và UI game. |
| `1f37106` | Thêm mô hình CAT-330 và telemetry chuyến bay. |
| `8f98609` | Cập nhật tài nguyên lớp và UI. |
| `ccc515c` | Thêm tệp lời đọc và mô hình drone-show. |
| `d848a25` | Cập nhật lớn: Winter 3D/GLB, PDF, nội dung bài học, ảnh chụp và README. |

### Trạng thái xác minh

- [x] `npm run lint` — TypeScript không báo lỗi sau khi sắp xếp tài nguyên.
- [x] `npm run build` — build production thành công sau khi cập nhật đường dẫn MP3.
- [x] Mô hình Winter có trong `dist/models/winter/`.
- [x] Bốn MP3 trả HTTP 200 với MIME `audio/mpeg` trên máy chủ development.
- [x] `npm run build` sau khi thêm Vercel Analytics; còn cảnh báo chunk chính vượt 500 kB.
- [x] `git diff --check` không phát hiện whitespace error.
- [ ] Thêm test runner tự động cho công thức/API; hiện `npm run lint` chỉ là type-check.

### Bàn giao

Trạng thái tính năng và giới hạn hiện tại nằm trong [kiến trúc](./ARCHITECTURE.md). Việc cần làm tiếp theo được đánh dấu trong [roadmap](./ROADMAP.md). Đây là nhật ký repo, không phải lịch sử đầy đủ của mọi phiên Copilot.
