# Tài nguyên nguồn

Thư mục `assets/` chứa tệp gốc/tham khảo cần giữ trong repository nhưng không được phục vụ trực tiếp từ web. Tài nguyên chạy trong trình duyệt thuộc `public/`.

## Phân loại

| Thư mục | Nội dung | Runtime |
| --- | --- | --- |
| `source-models/` | Các GLB nguồn/tham khảo và bản nguồn của mô hình CAT-330/Winter. | Không. Các bản được dùng trong UI nằm ở `public/models/`. |
| `source-materials/` | Tài liệu chuyên đề và bảng tính gốc của lớp. | Không. Tệp tải từ UI nằm ở `public/templates/`. |

## Mô hình nguồn

| Tệp | Vai trò hiện tại |
| --- | --- |
| `cartoon_christmas_reindeer__skybrush_drone_show.glb` | Tài nguyên tham khảo; không được code runtime tham chiếu. |
| `cat-330_civil_air_transport.glb` | Bản nguồn; bản runtime ở `public/models/cat-330_civil_air_transport.glb`. |
| `christmas_gift_reveal__crostars_csv_drone_show.glb` | Tài nguyên tham khảo; không được code runtime tham chiếu. |
| `looping_snow_2.glb` | Tài nguyên tham khảo; không được code runtime tham chiếu. |
| `santa_with_sleigh__drotek_io_star_drone_show.glb` | Tài nguyên tham khảo; không được code runtime tham chiếu. |
| `santas_sleigh_in_3d_volume__openusd_drone_show.glb` | Tài nguyên tham khảo; không được code runtime tham chiếu. |
| `sneaking_gingerbread_man__openusd_drone_show.glb` | Tài nguyên tham khảo; không được code runtime tham chiếu. |
| `snowman_-_the_lonely__3dinktober2019-freeze.glb` | Tài nguyên tham khảo; không được code runtime tham chiếu. |
| `stylized_christmas_pack.glb` | Bản nguồn của pack nhân vật Winter; bản runtime đã đặt tại `public/models/winter/christmas_characters.glb`. |

## Quy tắc

- Không import trực tiếp từ `assets/` vào UI để tránh vô tình đưa toàn bộ tài nguyên nguồn vào bundle.
- Khi thêm model runtime, đặt bản tối ưu hóa trong `public/models/` và ghi rõ đường dẫn loader trong mã.
- Trước khi phát hành hoặc tái phân phối, xác minh giấy phép/điều kiện sử dụng của từng model nguồn.
- Không lưu `.env`, token, service-account key hay dữ liệu cá nhân tại đây.
