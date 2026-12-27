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
- Tạo bộ tài liệu riêng cho tiến độ, roadmap, cấu trúc và kiến trúc hệ thống.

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
- [x] `git diff --check` không phát hiện whitespace error.
- [ ] Tạo kiểm thử tự động cho công thức và API; hiện `npm run lint` chỉ là type-check.

### Bàn giao

Trạng thái tính năng và giới hạn hiện tại nằm trong [kiến trúc](./ARCHITECTURE.md). Việc cần làm tiếp theo được đánh dấu trong [roadmap](./ROADMAP.md). Đây là nhật ký repo, không phải lịch sử đầy đủ của mọi phiên Copilot.
