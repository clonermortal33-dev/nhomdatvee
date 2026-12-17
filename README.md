# Huyco Travel

<p align="center">
  <img src="DO_AN/assets/images/maytravel-icon.png" alt="Logo Huyco Travel" width="120">
</p>

Ứng dụng du lịch mẫu xây dựng bằng Expo / React Native. Dự án gồm ứng dụng chạy trên Android, iOS và web, cùng API Express/MongoDB tùy chọn.

## Chức năng

- **Máy bay:** khám phá chuyến bay nội địa và quốc tế, chọn ngày, số hành khách, hạng vé; lọc và sắp xếp kết quả.
- **Tour:** xem danh sách và chi tiết tour, gửi yêu cầu đặt tour, theo dõi trạng thái.
- **Dịch vụ du lịch:** khám phá khách sạn, hoạt động, tàu hỏa, xe khách, du thuyền, combo, xe đưa đón, ưu đãi và điểm đến.
- **Đặt chỗ:** nhập thông tin hành khách, xem mã đặt chỗ và quản lý yêu cầu/đặt chỗ trong tài khoản.
- **Tài khoản:** đăng ký, đăng nhập, cập nhật hồ sơ và ảnh đại diện.
- **Đã lưu & đánh giá:** lưu điểm đến/ưu đãi, quản lý dữ liệu du lịch cá nhân, đánh giá tour và dịch vụ.
- **Quản trị:** tài khoản được cấp quyền admin có thể quản lý chuyến bay, tour, nội dung dịch vụ và xử lý trạng thái yêu cầu đặt chỗ.

## Sơ đồ tính năng

Hình dưới đây là sơ đồ tổng quan các nhóm chức năng, không phải ảnh chụp màn hình ứng dụng.

![Sơ đồ chức năng Huyco Travel](docs/feature-overview.svg)

## Cài đặt và chạy ứng dụng

### Yêu cầu

- Node.js **22.13 trở lên** (được Expo trong dự án hỗ trợ).
- npm (được cài cùng Node.js).
- Expo Go trên điện thoại nếu muốn thử app qua mã QR.

### Tải mã nguồn

```powershell
git clone https://github.com/clonermortal33-dev/nhomdatvee.git
cd nhomdatvee
```

### Chạy trên web hoặc điện thoại

Mở Terminal/PowerShell tại thư mục dự án đã tải về:

```powershell
cd DO_AN
npm ci
npx expo start
```

- Nhấn `w` trong terminal để mở phiên bản web.
- Quét mã QR bằng Expo Go để chạy trên điện thoại. Điện thoại và máy tính cần ở cùng mạng Wi-Fi.

### Chạy API (tùy chọn)

API cần MongoDB đang chạy trên máy hoặc một MongoDB Atlas URI. Mở terminal thứ hai tại thư mục gốc repo:

```powershell
cd BACKEND
Copy-Item .env.example .env
```

Mở `BACKEND/.env`, cập nhật `MONGODB_URI` nếu MongoDB không chạy mặc định tại máy tính, sau đó chạy:

```powershell
npm ci
npm start
```

API mặc định lắng nghe ở cổng `4000`. Có thể thêm dữ liệu mẫu vào MongoDB:

```powershell
npm run seed:tours
npm run seed:catalog
```

Khi dùng API từ điện thoại hoặc mạng khác, mở terminal tại thư mục gốc repo, tạo file cấu hình app:

```powershell
cd DO_AN
Copy-Item .env.example .env
```

Mở `DO_AN/.env`, bỏ dấu `#` ở dòng `EXPO_PUBLIC_API_URL` và đặt địa chỉ API có thể truy cập, ví dụ `http://192.168.1.10:4000` (thay bằng IP máy chạy backend). Không dùng `localhost` trên điện thoại để trỏ tới máy tính. Sau khi đổi cấu hình `.env`, khởi động lại Expo để ứng dụng nạp giá trị mới.

### Cấp quyền quản trị

1. Đăng ký tài khoản trong ứng dụng.
2. Tại terminal backend, chạy `npm run admin:grant` và nhập email của tài khoản.
3. Đăng xuất rồi đăng nhập lại trong app.

## Ảnh chụp màn hình

Để thêm ảnh giao diện thật vào README:

1. Chạy ứng dụng theo hướng dẫn trên và mở màn hình muốn giới thiệu.
2. Trên Windows, nhấn `Win + Shift + S` để chụp màn hình.
3. Tạo thư mục `docs/screenshots`, lưu ảnh vào đó, ví dụ `docs/screenshots/home.png`.
4. Thêm ảnh vào README bằng Markdown:

   ```markdown
   ![Màn hình khám phá Huyco Travel](docs/screenshots/home.png)
   ```

Sau khi thêm ảnh hoặc sửa README, đẩy thay đổi lên GitHub:

```powershell
git add README.md docs
git commit -m "docs: update project README"
git push
```

## Lưu ý về dữ liệu

Chuyến bay, giá và thông tin đặt chỗ trong dự án là dữ liệu minh họa. App chưa kết nối hãng hàng không/nhà cung cấp thật và không thu hoặc xử lý thanh toán thật. Các yêu cầu đặt chỗ demo không xác nhận chỗ với nhà cung cấp.

Không đưa `BACKEND/.env` hoặc `DO_AN/.env` lên GitHub; chỉ chia sẻ các file `.env.example`.

## Công nghệ

- Ứng dụng: Expo, React Native, TypeScript, Expo Router.
- API: Node.js, Express, MongoDB, Mongoose.
