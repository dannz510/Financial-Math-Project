# Kiến trúc hệ thống FinMath 12

Tài liệu này mô tả cấu trúc hiện có dựa trên mã nguồn trong repo. Các điểm được đề xuất cho tương lai được ghi riêng ở cuối; sơ đồ không biểu thị một dịch vụ/cloud resource đã được provision nếu repo không chứng minh điều đó.

## 1. Tóm tắt

FinMath 12 là ứng dụng web React/TypeScript. Một tiến trình Node.js khởi chạy Express trên cổng `3000`; trong development, Express gắn Vite middleware để phục vụ SPA/HMR, còn production phục vụ nội dung đã build trong `dist/`. Express cũng là API gateway nội bộ cho các API Gemini và các thao tác PostgreSQL.

Ứng dụng hỗ trợ hai chế độ dữ liệu:

1. **Khách:** trạng thái học/quỹ/lịch sử được lưu trong `localStorage`.
2. **Đã đăng nhập:** Firebase Authentication cấp ID token; Express xác minh token qua Firebase Admin rồi truy cập PostgreSQL bằng Drizzle ORM.

Các cảnh Three.js và tài nguyên tĩnh được tải trong trình duyệt. Winter 3D chỉ mount khi bật; các tệp đặt trong `assets/source-*` là bản nguồn/tham khảo, không được Vite phục vụ như tệp runtime.

## 2. Sơ đồ thành phần

```mermaid
flowchart LR
  Browser["Trình duyệt<br/>React 19 + TypeScript"]
  Static["Tài nguyên tĩnh<br/>public/ → dist/"]
  Express["Express :3000<br/>API + SPA fallback"]
  Vite["Vite middleware<br/>development"]
  FirebaseClient["Firebase Auth<br/>Google OAuth"]
  FirebaseAdmin["Firebase Admin<br/>verify ID token"]
  Postgres["PostgreSQL<br/>Cloud SQL theo cấu hình"]
  Gemini["Gemini API<br/>AI / embeddings"]
  Sheets["Google Sheets API<br/>OAuth access token"]
  VercelAnalytics["Vercel Web Analytics<br/>page-view telemetry"]
  Local["localStorage<br/>chế độ khách"]

  Browser -->|UI, fetch /api/*| Express
  Browser -->|GLB, MP3, ảnh, template| Static
  Express -->|development only| Vite
  Browser --> FirebaseClient
  Browser -->|Bearer ID token| Express
  Express --> FirebaseAdmin
  Express --> Postgres
  Express -->|GEMINI_API_KEY ở server| Gemini
  Browser -->|OAuth token trong memory| Sheets
  Browser -->|Analytics component| VercelAnalytics
  Browser --> Local
```

`Cloud SQL` trong sơ đồ là vai trò của PostgreSQL trong cấu hình; repo tự nó không xác nhận một instance đang hoạt động hay một môi trường production cụ thể.

## 3. Cấu trúc mã nguồn

| Đường dẫn | Vai trò |
| --- | --- |
| `src/main.tsx` | Entry point React và mount ứng dụng. |
| `src/App.tsx` | Điều phối màn hình, navigation, theme, đăng nhập, dữ liệu cục bộ/cloud và Winter mode. |
| `src/components/views/` | Các màn hình: Home, bài học, phòng thí nghiệm, công cụ, game, quỹ, luyện tập và trình chiếu. |
| `src/components/three/` | Cảnh Three.js: Cashflow Citadel, mô hình bài học/tăng trưởng và Winter. |
| `src/components/` | Thành phần dùng chung như công thức, hướng dẫn, modal và hoạt ảnh. |
| `src/data/` | Seed quỹ lớp, catalog tri thức và nội dung tĩnh cho tìm kiếm. |
| `src/engines/financialEngine.ts` | Các phép tính/công thức tài chính được dùng bởi công cụ và một phần API AI. |
| `src/game/` | Kịch bản Citadel và hiệu ứng âm thanh game. |
| `src/lib/` | Firebase client và Firebase Admin. |
| `src/middleware/auth.ts` | Middleware xác minh Firebase ID token cho route cần đăng nhập. |
| `src/db/` | Kết nối PostgreSQL, schema Drizzle và truy vấn. |
| `src/utils/` | Tiện ích, gồm xuất PDF. |
| `server.ts` | Tạo Express, API, Vite middleware/static serving và lắng nghe cổng `3000`. |
| `vite.config.ts` | React/Tailwind/Vite, alias `@`, dependency optimization và sao chép `src/assets` khi build. |

## 4. Luồng chạy và dữ liệu

### 4.1 Khởi động và phân phối UI

```text
npm run dev
  → tsx server.ts
  → Express + Vite middleware (development)
  → React SPA và API cùng origin :3000

NODE_ENV=production + npm start
  → tsx server.ts
  → Express phục vụ dist/ và SPA fallback
  → API vẫn được phục vụ từ cùng tiến trình
```

`npm run build` chạy Vite để tạo `dist/`. Tệp trong `public/` được Vite chép vào output; plugin trong `vite.config.ts` còn chép `src/assets/` vào `dist/src/assets/` vì một số URL là root-relative. `npm run preview` là Vite preview, không thay thế Express production khi cần API.

### 4.2 Người dùng khách

`App.tsx` khởi tạo và đồng bộ một số trạng thái trong `localStorage`, gồm giao dịch quỹ, XP, bài đã hoàn tất và lịch sử công cụ. `seedFund.ts` cung cấp dữ liệu mặc định cho quỹ lớp. Không có đồng bộ server cho trạng thái khách.

### 4.3 Đăng nhập và dữ liệu cloud

1. Firebase client khởi tạo từ `firebase-applet-config.json`; người dùng đăng nhập Google qua popup.
2. `authFetch` lấy Firebase ID token hiện hành và gửi trong header `Authorization: Bearer ...`.
3. `requireAuth` gọi Firebase Admin `verifyIdToken`; UID/email từ token là danh tính dùng bởi handler.
4. Handler xác thực body bằng Zod, gọi hàm trong `src/db/queries.ts`, rồi Drizzle thao tác PostgreSQL.
5. `/api/db/bootstrap` tải user, giao dịch, lịch sử, kết quả luyện tập, tiến độ bài và cài đặt quỹ để hydrate giao diện.

Google Sheets là một nhánh tích hợp riêng: Firebase Google provider xin thêm Sheets scope; access token được giữ trong bộ nhớ của trình duyệt, không lưu vào `localStorage`/`sessionStorage`.

### 4.4 Các bảng PostgreSQL

Schema được khai báo trong `src/db/schema.ts`:

| Bảng | Vai trò |
| --- | --- |
| `users` | UID Firebase, email, tên hiển thị, XP và streak. |
| `fund_transactions` | Thu/chi theo người dùng; khóa ngoại cascade về `users`. |
| `calculation_history` | Công thức, input đã serialize và tóm tắt kết quả. |
| `practice_attempts` | Câu hỏi, loại bài, điểm, đúng/sai và XP. |
| `lesson_progress` | Trạng thái hoàn tất theo user/lesson; unique theo cặp. |
| `fund_settings` | Lớp, năm học, học kỳ và metadata bảng tính theo user. |

`src/db/index.ts` tạo một `pg.Pool` dùng chung trong tiến trình (tối đa 10 kết nối). Dữ liệu được truy vấn qua Drizzle. Seed quỹ được tạo khi khởi tạo tài khoản lần đầu.

## 5. API Express

Các route được khai báo trong `server.ts`. Route DB có `requireAuth`; các route AI hiện được xử lý bằng API key server-side nhưng không gắn middleware `requireAuth` trong định nghĩa route.

| Nhóm | Method/path | Xác thực | Mục đích |
| --- | --- | --- | --- |
| AI | `POST /api/ai/explain` | Không gắn `requireAuth` | Diễn giải kết quả học tập bằng Gemini. |
| AI | `POST /api/ai/search-web` | Không gắn `requireAuth` | Tra cứu web, trả nội dung và trích dẫn nguồn. |
| AI | `POST /api/ai/semantic-search` | Không gắn `requireAuth` | Embedding truy vấn, xếp hạng nội dung bài học/công thức. |
| AI | `POST /api/ai/classify-transaction` | Không gắn `requireAuth` | Phân loại giao dịch bằng AI. |
| AI | `POST /api/ai/score-case-study` | Không gắn `requireAuth` | Chấm tình huống học tập. |
| DB | `GET /api/db/bootstrap` | Bắt buộc | Tải dữ liệu tài khoản. |
| DB | `POST /api/db/transactions` | Bắt buộc | Tạo giao dịch. |
| DB | `PUT /api/db/transactions/:id` | Bắt buộc | Sửa giao dịch thuộc user. |
| DB | `DELETE /api/db/transactions/:id` | Bắt buộc | Xóa giao dịch thuộc user. |
| DB | `POST /api/db/transactions/import` | Bắt buộc | Nhập tối đa 500 giao dịch. |
| DB | `POST /api/db/transactions/reset` | Bắt buộc | Khôi phục giao dịch mẫu. |
| DB | `POST /api/db/history` | Bắt buộc | Lưu lịch sử tính toán. |
| DB | `POST /api/db/practice` | Bắt buộc | Ghi kết quả luyện tập/XP. |
| DB | `POST /api/db/progress` | Bắt buộc | Cập nhật tiến độ bài. |
| DB | `PUT /api/db/settings` | Bắt buộc | Cập nhật cài đặt quỹ. |

Body của các route được giới hạn/kiểm tra bằng Zod trong handler. Các API AI kiểm tra `GEMINI_API_KEY` trước khi gọi dịch vụ.

## 6. Tích hợp ngoài và cấu hình

| Tích hợp | Vị trí | Cấu hình/ranh giới |
| --- | --- | --- |
| Firebase Authentication | `src/lib/firebase.ts` | Cấu hình client được import từ root `firebase-applet-config.json`. |
| Firebase Admin Auth | `src/lib/firebase-admin.ts` | Dùng project ID; credentials phải do môi trường chạy cung cấp, không commit service-account key. |
| PostgreSQL | `src/db/index.ts` | Đọc `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`; pool tối đa 10. |
| Gemini | `server.ts` | `GEMINI_API_KEY` chỉ dùng phía server; AI/embedding/search được gọi từ API. |
| Drizzle Kit | `src/db/drizzle.config.ts` | Cần `SQL_HOST`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` cho thao tác schema. |
| Google Sheets | Firebase client + luồng sổ quỹ | Scope Sheets do người dùng cấp; access token lưu trong memory của trang. |
| Vercel Web Analytics | `src/main.tsx` | React component chạy phía client; phải bật Web Analytics cho project sau khi deploy lên Vercel. |

`.env.example` hiện mô tả `GEMINI_API_KEY` và `APP_URL`; danh sách SQL mà code đang dùng chưa có trong mẫu. Không chép giá trị thật của `.env` hoặc Firebase config vào tài liệu/issue.

Ứng dụng hiện chuyển màn hình bằng state nội bộ, không đổi URL. Component Analytics tiêu chuẩn ghi nhận lượt vào trang; muốn phân tích từng màn hình cần bổ sung custom events.

## 7. Tài nguyên và tải trong trình duyệt

- `public/models/cat-330_civil_air_transport.glb`: mô hình game.
- `public/models/winter/christmas_characters.glb`: pack nhân vật Winter, được yêu cầu khi chế độ Winter mount.
- `public/audio/narration/voice-1.mp3` đến `voice-4.mp3`: lời đọc của hoạt ảnh lạm phát.
- `public/assets/aistudio/`: hình dùng trong UI và PDF.
- `public/templates/`: tài liệu người dùng tải xuống.
- `assets/source-models/` và `assets/source-materials/`: bản nguồn/tham khảo; không phải URL public và không được chép vào bundle Vite.

Winter canvas có `pointer-events: none`; scene chỉ mount khi bật và cần dispose tài nguyên Three.js khi unmount. Game/lesson scenes được tải theo màn hình tương ứng.

## 8. Build, kiểm tra và giới hạn hiện tại

- `npm run lint` thực chất chạy `tsc --noEmit`; hiện package chưa khai báo script test.
- `npm run build` tạo bundle production. Build gần nhất thành công nhưng Vite/Rolldown cảnh báo chunk JavaScript chính vượt 500 kB.
- API, static files và SPA chạy trong cùng tiến trình/port; port `3000` hiện được ghi cố định trong `server.ts`.
- Cache vector semantic-search là biến trong bộ nhớ tiến trình, mất khi server restart.
- `pg.Pool` hiện cấu hình `connectionTimeoutMillis` và `max`, nhưng chưa cấu hình SSL trong `src/db/index.ts`; Drizzle config khai báo `ssl: false`.
- `.env.example` chưa phản ánh đầy đủ biến SQL; kiểm thử tự động và health/readiness route chưa được khai báo trong package/server.
- Kích thước mô hình Winter gần 15 MB; bundle chính lớn. Xem các hạng mục P0/P1 trong [roadmap](./ROADMAP.md).

## 9. Hướng nâng cấp kiến trúc

1. Hoàn thiện config schema và kiểm tra cấu hình khi khởi động; bổ sung mẫu biến SQL và hướng dẫn migration.
2. Bổ sung migration/backup PostgreSQL, health/readiness và kiểm thử đường API.
3. Kiểm soát quota/tần suất cho API AI; theo dõi chi phí và lỗi upstream.
4. Tách tải game, PDF, biểu đồ và cảnh Three.js; đánh giá nén GLB trước khi tăng thêm nội dung 3D.
5. Thêm quan sát hệ thống (structured logs, metrics, trace/correlation ID) trước khi mở rộng người dùng.

