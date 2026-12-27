# Roadmap

Các việc chưa hoàn thành dưới đây là đề xuất cho các phiên sau, không phải cam kết ngày phát hành. Ưu tiên dựa trên rủi ro vận hành, độ tin cậy và hiệu năng.

## Đã hoàn thành

- [x] Lộ trình bài học, công thức và 9 công cụ tài chính.
- [x] Cashflow Citadel với mô hình 3D, các trạm và góc nhìn FPV.
- [x] Lời đọc MP3, lưu trạng thái khách cục bộ và đồng bộ tài khoản.
- [x] Xuất PDF từ ứng dụng.
- [x] Winter 3D dùng Three.js/GLB, bật/tắt độc lập và không dùng emoji làm vật thể.
- [x] README sản phẩm với ảnh chụp thực tế.
- [x] Phân tách tài nguyên nguồn và tài nguyên public; lập chỉ mục tài liệu kỹ thuật.
- [x] Gắn Vercel Analytics React component vào entry point.

## P0 — Độ tin cậy trước khi mở rộng

- [ ] Thêm kiểm thử đơn vị cho `financialEngine.ts` và các trường hợp làm tròn tiền/lãi.
- [ ] Thêm kiểm thử API cho xác thực, kiểm tra dữ liệu Zod và quyền sở hữu bản ghi.
- [ ] Bổ sung health/readiness endpoint; kiểm tra kết nối PostgreSQL trước khi nhận lưu lượng.
- [ ] Hoàn thiện `.env.example` với tên các biến SQL cần thiết; chỉ ghi placeholder, không ghi bí mật.
- [ ] Xác định quy trình migration PostgreSQL có thể lặp lại và ghi rõ cách backup/restore.
- [ ] Xác nhận cấu hình TLS cho Cloud SQL trong môi trường production.
- [ ] Kiểm tra xác thực và giới hạn tần suất cho các API AI để kiểm soát chi phí Gemini.
- [ ] Sửa trạng thái thông báo đăng nhập: chỉ báo đồng bộ Cloud SQL/Sheets thành công khi bootstrap và token tương ứng thực sự sẵn sàng.
- [ ] Chuẩn hóa lỗi ghi cloud; không âm thầm fallback dữ liệu local khi người dùng đã đăng nhập, tránh tạo hai nguồn dữ liệu lệch nhau.
- [ ] Bật Vercel Web Analytics trên project production và xác nhận sự kiện đầu tiên sau deploy.

## P1 — Hiệu năng và trải nghiệm

- [ ] Tách tải các màn hình nặng (game, mô phỏng Three.js, PDF) bằng dynamic import.
- [ ] Đo kích thước bundle theo từng chunk và đặt ngưỡng kiểm tra trong CI.
- [ ] Đánh giá nén GLB/texture; tải mô hình theo chế độ cần dùng và theo dõi thời gian tải trên mạng chậm.
- [ ] Kiểm thử giao diện trên điện thoại, bàn phím và trình đọc màn hình.
- [ ] Bổ sung kiểm thử end-to-end cho luồng bài học, đăng nhập, sổ quỹ, PDF và bật/tắt Winter.

## P2 — Vận hành và mở rộng

- [ ] Thêm logging có cấu trúc, correlation ID, metrics và cảnh báo lỗi API/DB.
- [ ] Quy định cách đồng bộ/khôi phục dữ liệu khách localStorage khi người dùng đăng nhập.
- [ ] Đánh giá cache embedding bền vững và chiến lược làm mới corpus; hiện cache chỉ tồn tại trong tiến trình server.
- [ ] Thiết lập CI cho lint, build, kiểm thử và kiểm tra đường dẫn tài nguyên public.
- [ ] Rà soát quy trình phát hành, rollback và quản lý biến môi trường theo từng môi trường.

## Điều kiện đóng một mục

- [ ] Có thay đổi mã/tài liệu tương ứng và checklist được cập nhật trong cùng PR/commit.
- [ ] Chạy lệnh kiểm tra phù hợp; ghi kết quả trong nhật ký phát triển.
- [ ] Không đưa `.env`, token OAuth, khóa dịch vụ hay dữ liệu cá nhân vào repo/log.
