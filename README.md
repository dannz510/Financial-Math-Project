# FinMath 12 — Chuyên Đề Toán Tài Chính & Cashflow Citadel 3D

Nền tảng học tập, mô phỏng trực quan 2D/3D, tính toán chính xác bằng `decimal.js`, quản lý sổ quỹ lớp **12A1** và trò chơi khám phá 3D Cyberpunk **Cashflow Citadel** dành cho Chuyên đề Toán Tài Chính lớp 12 (Nhóm 03 · Năm học 2026–2027).

<p align="center">
  <img src="public/assets/aistudio/image_284e623b.png" alt="Concept Thành phố Cyberpunk nổi Cashflow Citadel" width="48%" />
  <img src="public/assets/aistudio/image_c00aefb0.png" alt="Tham chiếu đảo đá nổi lơ lửng 3D" width="48%" />
</p>

---

## ✨ Tính Năng Nổi Bật

1. **Lộ trình chuyên đề 4 bước (Bài 5, Bài 6, Bài 7)**
   - **Bài 5**: Lãi đơn, lãi kép, giới hạn ghép lãi liên tục sinh ra số `e`, bài toán ngược tìm thời gian `t` bằng logarit, kể chuyện lạm phát 4 cảnh tương tác, và bài toán 2 giai đoạn **đề Sở GD&ĐT Nghệ An (Anh Hùng)**.
   - **Bài 6**: Vay trả góp theo dư nợ giảm dần, bảng khấu hao từng tháng, mô phỏng áp lực nợ và thẻ tín dụng quá hạn 30%/năm.
   - **Bài 7**: Quy tắc ngân sách 50/30/20, giá trị hiện tại (`PV`) và so sánh tần suất ghép lãi `n = 1..365`.
   - Toàn bộ công thức hiển thị sắc nét bằng **KaTeX** (không lỗi ký tự).

2. **Phòng thí nghiệm 2D/3D & 9 Máy tính tài chính (`FIN-01` → `FIN-09`)**
   - Tính toán sai số bằng không nhờ `decimal.js`.
   - 3 mô hình kiến trúc 3D riêng cho Bài 5, Bài 6, Bài 7 và biểu đồ bề mặt 3D phi tuyến.

3. **Game 3D Cyberpunk — Cashflow Citadel**
   - **Đảo đá nổi Cyberpunk**: vách đá điêu khắc, tinh thể lực đẩy cyan, cao ốc neon, lõi địa cầu holographic trung tâm, tia sáng thể tích, biển mây nền, thác nước ánh sáng và **công thức toán học 3D lơ lửng trong vũ trụ**.
   - **Phương tiện 3D thật (`.glb`)**: mô hình *CAT-330 Civil Air Transport* tải qua `GLTFLoader` gắn hào quang động cơ neon (kèm tàu dự phòng nếu thiếu file).
   - **Ống kính trong suốt kiểu Roller Coaster + Buồng lái FPV**: khi chọn trạm mới, tàu phóng qua ống kính cong có vòng neon; camera tự động chuyển sang **góc nhìn thứ nhất (FPV)** kèm lớp HUD tốc độ, độ nghiêng và thanh tiến độ bay, rồi trả về toàn cảnh khi cập bến.
   - **3 kịch bản chọn tại Trạm 0**: *Săn quà cuối năm*, *Anh Hùng 24T (Đề Sở Nghệ An)*, và *Giải cứu Quỹ lớp 12A1*.
   - **Cơ chế 2-Strike nổ tung**: sai lần 1 cảnh báo rung màn hình cho thử lại; **sai 2 lần liên tiếp trên cùng 1 câu** kích hoạt vụ nổ 3D (lửa, sóng xung kích, mảnh vỡ) kèm âm thanh nổ Web Audio và bắt buộc chơi lại từ Trạm 0.
   - **Âm thanh tổng hợp Web Audio API** (không cần file MP3 ngoài) với nút **Loa Bật/Tắt**.

4. **Sổ quỹ lớp 12A1**
   - Khớp sẵn dữ liệu thực tế HK I 2026–2027 (Thủ quỹ: Nguyễn Văn A): **5 khoản thu = 12.500.000 ₫**, **8 khoản chi = 3.550.000 ₫**, **Tồn quỹ = 8.950.000 ₫** (tự động sửa lỗi tham chiếu dòng của file Excel gốc).
   - Hỗ trợ đồng bộ Google Sheets (khi đăng nhập OAuth) hoặc lưu cục bộ `localStorage`.

5. **Luyện tập tổng hợp & Tour Guide**
   - Hệ thống câu hỏi trắc nghiệm, bài tính có dung sai làm tròn hợp lý, kèm **bài đề Sở GD&ĐT Nghệ An** (`c7`).
   - Hướng dẫn tương tác **Tour Guide** tương thích tốt cả máy tính, iPad lẫn điện thoại (tự cuộn, khoét sáng vùng cần chú ý).

---

## 🧮 Bảng Kiểm Chứng Đáp Án Chuẩn Trong Hệ Thống

| Bài toán | Tham số | Đáp án chuẩn |
| :--- | :--- | :--- |
| Lãi kép Trạm 1 (`FIN-03`) | `P = 100.000.000 ₫`, `r = 6%/năm`, `n = 12`, `t = 2 năm` | **`112.715.978 ₫`** |
| Vay trả góp Trạm 2 (`FIN-07`) | `V = 500.000.000 ₫`, `r = 7,4%/năm`, `n = 60 tháng` | **`9.995.231 ₫/tháng`** *(game chấp nhận `±10.000 ₫`)* |
| Giá trị hiện tại Trạm 3 (`FIN-08`) | `A = 100.000.000 ₫`, `r = 6%/năm`, `n = 12`, `t = 2 năm` | **`88.718.567 ₫`** |
| **Đề Sở GD&ĐT Nghệ An — Anh Hùng** | Gửi đầu tháng `10 tr`: 12T đầu `4%/năm`, 12T sau `5%/năm` | **`252.206.306 ₫`** |
| Sổ quỹ lớp 12A1 (HK I 2026–2027) | Tổng thu `12.500.000 ₫` − Tổng chi `3.550.000 ₫` | **`8.950.000 ₫`** |

---

## 📁 Cấu Trúc Thư Mục Chính

```text
.
├── public/
│   ├── models/
│   │   └── cat-330_civil_air_transport.glb   # Mô hình tàu bay 3D (607 KB)
│   └── assets/aistudio/                      # Ảnh minh họa tham chiếu
├── src/
│   ├── components/
│   │   ├── three/                            # Cảnh Three.js (Citadel, Bài 5/6/7, Biểu đồ 3D)
│   │   ├── views/                            # Các màn hình chính (Home, Learn, Lab, Game, Finance, Practice)
│   │   ├── MathExpression.tsx                # Render công thức KaTeX
│   │   └── TourGuide.tsx                     # Hướng dẫn từng bước theo màn hình
│   ├── data/                                 # Dữ liệu quỹ lớp 12A1 & ngân hàng câu hỏi
│   ├── engines/financialEngine.ts            # Lõi tính toán decimal.js
│   └── game/
│       ├── citadelChallenges.ts              # 3 kịch bản & câu hỏi xoay vòng
│       └── soundFX.ts                        # Âm thanh tổng hợp Web Audio API
├── server.ts                                 # Backend Express (dev/full-stack)
├── .env.example                              # Mẫu biến môi trường (không chứa secret)
└── package.json
```

---

## 💻 Hướng Dẫn Chạy Local (Trên Máy Cá Nhân)

### 1. Yêu cầu môi trường
- **Node.js** phiên bản `>= 18.x` (khuyến nghị `20 LTS` hoặc `22 LTS`).
- **npm** đi kèm Node.js.
- Trình duyệt hỗ trợ WebGL 2 (Chrome, Edge, Safari, Firefox bản mới).

### 2. Cài đặt phụ thuộc
```bash
git clone <url-repo-cua-ban>
cd <thu-muc-du-an>
npm install
```

### 3. Cấu hình biến môi trường (tùy chọn)
Sao chép file mẫu `.env.example` thành `.env`:
```bash
cp .env.example .env
```
- **Chế độ học & chơi offline/khách**: không cần điền API key hay database — mọi mô phỏng, 9 máy tính, Game 3D và lưu quỹ cục bộ (`localStorage`) đều chạy ngay lập tức.
- **Chế độ đồng bộ Google Sheets / Cloud SQL** (nếu tự triển khai backend): điền các biến kết nối DB / Firebase tương ứng theo hướng dẫn trong `.env.example`.

### 4. Chạy máy chủ phát triển
```bash
npm run dev
```
Sau đó mở trình duyệt tại **`http://localhost:3000`**.

### 5. Kiểm tra lỗi TypeScript & đóng gói thử
```bash
npm run lint       # Kiểm tra kiểu dữ liệu (tsc --noEmit)
npm run build      # Đóng gói bản production vào thư mục dist/
npm run preview    # Xem thử bản production tại máy local
```

> **Lưu ý về file 3D `.glb`**: Đảm bảo file `public/models/cat-330_civil_air_transport.glb` tồn tại trong thư mục `public/models/` để Vite tự sao chép sang `dist/models/` khi build.

---

## 🚀 Hướng Dẫn Deploy Lên Vercel (Từng Bước)

Ứng dụng sử dụng Vite + React nên deploy tĩnh lên **Vercel** rất nhanh (các tính năng học tập, mô phỏng 3D, Game 3D và Sổ quỹ lưu trên trình duyệt hoạt động đầy đủ ngay sau khi deploy).

### Cách 1: Deploy qua GitHub (khuyến nghị)
1. Đẩy toàn bộ mã nguồn dự án (bao gồm cả `public/models/cat-330_civil_air_transport.glb`) lên một repository GitHub.
2. Đăng nhập [vercel.com](https://vercel.com) → chọn **Add New… → Project** → chọn repo GitHub vừa tạo.
3. Cấu hình build trong màn hình Vercel:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
4. *(Tùy chọn)* Thêm các biến môi trường cần thiết ở mục **Environment Variables** nếu bạn kết nối Firebase Auth client (`VITE_*`).
5. Bấm **Deploy** và đợi ~1–2 phút để nhận đường dẫn `.vercel.app`.

### Cách 2: Deploy bằng Vercel CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

### Cấu hình SPA Routing (`vercel.json` tùy chọn)
Nếu bạn mở trực tiếp các đường dẫn con trên trình duyệt, tạo thêm file `vercel.json` ở thư mục gốc:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

> **Lưu ý về Backend Cloud SQL**: Trên Vercel bản deploy tĩnh ở trên, dữ liệu XP/quỹ lớp sẽ tự động fallback sang `localStorage` cho từng máy. Nếu muốn đồng bộ cơ sở dữ liệu PostgreSQL tập trung (`server.ts`), bạn nên deploy thêm backend lên Render / Railway / Fly.io rồi trỏ API về đó.

---

## 🎮 Phím Tắt & Điều Khiển Trong Game 3D

| Thao tác | Tác dụng |
| :--- | :--- |
| Kéo chuột / vuốt màn hình | Xoay góc nhìn quanh đảo đá nổi Cyberpunk |
| Cuộn chuột / chụm 2 ngón | Phóng to – thu nhỏ |
| Bấm trực tiếp vào trạm / nút dưới đáy | Tàu bay **CAT-330** phóng qua ống kính kính trong suốt ở góc nhìn **FPV** |
| Nút **Loa** (thanh HUD trên) | Bật / tắt âm thanh hiệu ứng Web Audio |
| Nút **Điền mẫu** | Hỗ trợ điền nhanh đáp án khi thuyết trình trước lớp |
| Sai 2 lần liên tiếp cùng 1 câu | Kích hoạt vụ nổ 3D & **Game Over**, chơi lại từ Trạm 0 |

---

## 🙏 Ghi Nguồn Mô Hình 3D

- **Tàu bay vận tải 3D**: *CAT-330 Civil Air Transport* — tải từ Sketchfab:
  [https://sketchfab.com/3d-models/cat-330-civil-air-transport-c371e83e22b143398e5dff9a90e467ff](https://sketchfab.com/3d-models/cat-330-civil-air-transport-c371e83e22b143398e5dff9a90e467ff)
  *(File `public/models/cat-330_civil_air_transport.glb` — bản sử dụng học tập/trình diễn).*

---

## 👥 Thông Tin Dự Án

- **Chuyên đề**: Toán Tài Chính lớp 12 (Bài 5, Bài 6, Bài 7)
- **Thực hiện**: Lớp 12A1 · Nhóm 03 · Năm học 2026–2027
- **Tài liệu đề mẫu**: File đề *Sở GD&ĐT Nghệ An* (bài toán gửi định kỳ 2 giai đoạn của anh Hùng) & sổ quỹ lớp `Bang_Thu_Chi_Quy_Lop_Chi_Tiet.xlsx`.
