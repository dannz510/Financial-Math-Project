# FinMath 12

**Nền tảng học Toán Tài chính tương tác dành cho học sinh lớp 12A1, Trường THPT Châu Thành.**

FinMath 12 kết hợp lộ trình học theo bài, công cụ tính toán tài chính, mô phỏng 3D và trò chơi Cashflow Citadel. Dự án được thực hiện bởi Nhóm 03 trong năm học 2026–2027.

## Giao diện ứng dụng

Ảnh dưới đây được chụp trực tiếp từ ứng dụng đang chạy.

<p align="center">
  <img src="./docs/screenshots/home.png" alt="Trang chủ FinMath 12 với lộ trình và công cụ tính toán" width="49%" />
  <img src="./docs/screenshots/cashflow-citadel.png" alt="Giao diện trạm khởi hành trong game Cashflow Citadel" width="49%" />
</p>

## Tính năng

- **Lộ trình Bài 5–7:** nội dung theo bốn bước, công thức KaTeX, ví dụ và bài luyện tập về lãi suất, lạm phát, tín dụng, giá trị hiện tại và ngân sách.
- **Chín công cụ tài chính:** dùng `decimal.js` cho các phép tính, kèm biểu đồ và mô hình 3D tương tác.
- **Cashflow Citadel:** trò chơi khám phá thành phố 3D, mô hình tàu `.glb`, các trạm thử thách, góc nhìn FPV và phản hồi âm thanh.
- **Winter 3D:** công tắc giao diện độc lập; Three.js dựng tuyết và các nhân vật từ mô hình GLB có sẵn. Cảnh 3D chỉ được tải khi bật chế độ và không nhận sự kiện chuột, nên không chặn thao tác trong ứng dụng.
- **Sổ quỹ lớp 12A1:** theo dõi thu, chi và số dư; hỗ trợ lưu cục bộ và đồng bộ Google Sheets khi cấu hình đăng nhập.
- **Xuất tài liệu PDF:** tạo và tải tài liệu học tập trực tiếp từ ứng dụng.

## Công nghệ

- React 19, TypeScript, Vite
- Three.js và GLTFLoader
- `decimal.js`, KaTeX, Recharts
- Express cho máy chủ ứng dụng và các API phía máy chủ

## Chạy tại máy

Yêu cầu Node.js 22 trở lên và npm.

```bash
npm install
npm run dev
```

Mở địa chỉ được hiển thị trong terminal (mặc định `http://localhost:3000`).

### Kiểm tra và build

```bash
npm run lint
npm run build
npm run preview
```

Các tính năng cần dịch vụ phía máy chủ, Firebase hoặc Google Sheets cần được cấu hình trong `.env` theo mẫu `.env.example`.

## Tài nguyên 3D

- `public/models/cat-330_civil_air_transport.glb`: phương tiện trong Cashflow Citadel.
- `public/models/winter/christmas_characters.glb`: bộ nhân vật trang trí cho Winter 3D; chỉ tải khi bật chế độ.

Mô hình CAT-330 được tham khảo từ [Sketchfab](https://sketchfab.com/3d-models/cat-330-civil-air-transport-c371e83e22b143398e5dff9a90e467ff).

## Cấu trúc chính

```text
public/
  models/                 # Mô hình 3D GLB
  assets/                 # Ảnh và tài nguyên tĩnh
docs/
  screenshots/            # Ảnh chụp giao diện ứng dụng
src/
  components/             # Thành phần giao diện và cảnh Three.js
  data/                   # Dữ liệu học tập và quỹ lớp
  engines/                # Logic tính toán tài chính
  utils/                  # Tiện ích, gồm xuất PDF
server.ts                 # Máy chủ Express
```

## Thông tin dự án

- **Chuyên đề:** Toán Tài chính lớp 12
- **Đơn vị thực hiện:** Lớp 12A1 · Nhóm 03
- **Năm học:** 2026–2027
- **Tác giả:** Bùi Anh Đức
