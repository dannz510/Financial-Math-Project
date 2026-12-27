# Tài liệu dự án FinMath 12

Trang này là mục lục tài liệu kỹ thuật và theo dõi phát triển. Hướng dẫn dùng ứng dụng và cài đặt nhanh nằm tại [README gốc](../README.md).

## Tổng quan hiện tại

- **Sản phẩm:** nền tảng học Toán Tài chính lớp 12, gồm bài học, 9 công cụ tính toán, luyện tập, sổ quỹ, game 3D và chế độ Winter 3D.
- **Kiến trúc:** React + TypeScript/Vite ở trình duyệt; Express phục vụ API, Vite middleware khi phát triển và bản build khi chạy production.
- **Lưu trữ:** localStorage cho khách; Firebase Authentication + PostgreSQL/Drizzle cho đồng bộ tài khoản.
- **Tích hợp:** Gemini cho các API AI, Google Sheets thông qua quyền OAuth của Google.
- **Trạng thái phiên ghi nhận gần nhất:** 27-12-2026, nhánh `main`, commit nền `d848a25`.

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [Nhật ký phát triển](./DEVELOPMENT_LOG.md) | Các mốc đã hoàn thành trong ngày, phiên làm việc và trạng thái xác minh. |
| [Kiến trúc hệ thống](./ARCHITECTURE.md) | Thành phần, luồng dữ liệu, API, xác thực, lưu trữ, cấu hình và ranh giới triển khai. |
| [Roadmap](./ROADMAP.md) | Việc đã xong và danh sách bước tiếp theo dạng checkbox, có ưu tiên. |
| [Danh mục tài nguyên nguồn](../assets/README.md) | Phân biệt tài nguyên nguồn với tài nguyên được phục vụ trong ứng dụng. |

## Cây thư mục cấp cao

```text
assets/
  source-materials/       # Tài liệu/bảng tính nguồn, không phục vụ trực tiếp
  source-models/           # GLB tham khảo, không đưa vào bundle web
docs/
  screenshots/             # Ảnh chụp ứng dụng thật
public/
  assets/aistudio/         # Hình minh họa dùng trong UI/PDF
  audio/narration/         # MP3 được tải bởi hoạt ảnh bài học
  models/                  # GLB runtime
  templates/               # Tài liệu tải xuống
src/
  components/views/        # Màn hình React
  components/three/        # Cảnh Three.js
  data/                    # Dữ liệu bài học/quỹ
  db/                      # PostgreSQL và Drizzle
  engines/                 # Công thức tài chính
  game/                    # Kịch bản và âm thanh game
  lib/                     # Firebase client/admin
  middleware/              # Xác thực Express
  utils/                   # Xuất PDF và tiện ích
server.ts                  # Express API và điểm khởi chạy ứng dụng
```

`firebase-applet-config.json` được giữ ở root vì client và Firebase Admin đang import từ vị trí này. Không ghi giá trị cấu hình hoặc thông tin đăng nhập vào tài liệu.
