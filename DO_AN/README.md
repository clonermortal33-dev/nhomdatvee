# Huyco Travel

Ứng dụng Expo / React Native đặt vé máy bay mẫu, dùng được trên Android, iOS và web.

## Chạy ứng dụng

Mở terminal tại thư mục `DO_AN`:

```bash
npm install
npx expo start
```

Dùng phím `w` để mở web hoặc quét mã QR bằng Expo Go.

## Luồng đặt vé

1. Mở mục **Máy bay** để duyệt danh sách chuyến.
2. Chọn ngày bay, số hành khách và hạng vé; tìm hoặc sắp xếp chuyến.
3. Mở chi tiết chuyến, kiểm tra giá rồi tiếp tục checkout.
4. Nhập thông tin hành khách và xem mã đặt chỗ trong tab **Vé của tôi**.

Chuyến bay, hãng hàng không, giờ khởi hành và giá hiển thị là dữ liệu minh họa. Ứng dụng không kết nối hãng bay hoặc cổng thanh toán và không phát sinh giao dịch.

## API tùy chọn

API Express/MongoDB trong thư mục cùng cấp `../BACKEND` cung cấp chuyến bay, đăng ký/đăng nhập, đặt chỗ, tour và nội dung danh mục cho Huyco Travel. Mỗi tour có trang chi tiết riêng; admin có thể thêm, sửa, xóa tour trong nước hoặc nước ngoài và cập nhật mô tả, hình ảnh, địa điểm, giá. Ảnh mới chọn từ album được lưu trong MongoDB GridFS; ảnh cũ trong `../BACKEND/uploads` vẫn được phục vụ để tương thích. Ảnh địa danh có thể được admin chọn từ album hoặc nhập tự động từ Wikimedia Commons bằng `npm run import:destination-images` trong thư mục backend; thao tác nhập chỉ bổ sung nơi chưa có ảnh (ngoại trừ URL cờ cũ), lưu ảnh vào GridFS và hiển thị tác giả, nguồn, giấy phép. Điểm đến không dùng cờ hoặc emoji làm ảnh thay thế. Trang chủ và mục khám phá lấy các điểm đến đang bật từ API; khi API lỗi, ứng dụng dùng danh sách dự phòng tích hợp sẵn. Trang quản trị dịch vụ có thể thêm, sửa, ẩn/hiện hoặc xóa khách sạn, hoạt động, tàu hỏa, xe khách, du thuyền, combo, xe đưa đón, ưu đãi, banner và điểm đến (kèm mã sân bay). Các thao tác ghi yêu cầu quyền admin ở ứng dụng và máy chủ.

Khi đăng nhập, hồ sơ du lịch được lưu theo tài khoản MongoDB qua `GET`/`PUT /api/account/travel-data`, gồm mục đã lưu, bộ sưu tập, yêu cầu dịch vụ, hành khách và tùy chọn. Người chưa đăng nhập vẫn lưu dữ liệu trên thiết bị. Chuyến bay và dịch vụ hiển thị là dữ liệu mẫu; yêu cầu dịch vụ không phải xác nhận đặt chỗ, và ứng dụng chưa kết nối hãng cung cấp hoặc cổng thanh toán thật.

Đánh giá tour và dịch vụ được lưu vào MongoDB theo tài khoản: `GET /api/reviews` xem đánh giá công khai, còn tạo/sửa/xóa cần đăng nhập. Mỗi tài khoản có tối đa một đánh giá cho mỗi tour hoặc dịch vụ; có thể cập nhật hoặc xóa đánh giá của chính mình và chọn hiển thị tên hoặc ẩn danh. Điểm trung bình hiển thị trong trang chi tiết và được tính từ các đánh giá đã lưu.

Thiết lập `../BACKEND/.env` từ `../BACKEND/.env.example`. Từ thư mục `DO_AN`, mở terminal riêng và chạy:

```bash
cd ../BACKEND
npm install
npm start
```

Để thêm dữ liệu gợi ý vào MongoDB, chạy `npm run seed:tours` và `npm run seed:catalog` trong thư mục `BACKEND`. Hai lệnh có thể chạy lại mà không tạo bản ghi trùng hoặc ghi đè nội dung đã chỉnh.

API mặc định chạy ở cổng `4000`. Khi chạy Expo trong mạng LAN, app tự lấy địa chỉ host hiện tại để kết nối API, không cần nhập IP cố định. Điện thoại và máy tính phải cùng Wi-Fi; nếu dùng từ mạng khác, cần triển khai API với URL công khai và đặt `EXPO_PUBLIC_API_URL` trong file `.env` của thư mục `DO_AN`.
