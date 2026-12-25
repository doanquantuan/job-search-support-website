# Đăng nhập GitHub

Tạo một [GitHub OAuth App](https://github.com/settings/developers). Website Jobloria và URL callback phải dùng cùng origin. Chọn đúng URL theo môi trường.

| Môi trường | Homepage URL | Authorization callback URL |
| --- | --- | --- |
| Local | `http://localhost:3000` | `http://localhost:3000/auth/github/callback` |
| Jobloria | `https://jobloria.click` | `https://jobloria.click/auth/github/callback` |

Dùng đúng cổng và tên miền đang mở trong trình duyệt. Có thể dùng OAuth App riêng cho local và staging để tách thông tin xác thực.

Điền ba biến vào `services/auth-service/.env` khi chạy local hoặc vào `/srv/jobloria/staging/host.env` khi deploy.

```dotenv
GITHUB_OAUTH_CLIENT_ID=
GITHUB_OAUTH_CLIENT_SECRET=
GITHUB_OAUTH_CALLBACK_URL=http://localhost:3000/auth/github/callback
```

Giữ Client Secret ở backend. Sau khi khởi động lại auth-service, nút GitHub tự xuất hiện khi cấu hình hợp lệ. Redis lưu phiên OAuth ngắn hạn và dùng một lần. GitHub chỉ cấp quyền đọc hồ sơ và email.

Tài khoản cũ giữ nguyên hồ sơ và lịch sử. Để dùng GitHub với tài khoản Jobloria đã xác minh, chọn cùng email đã xác minh làm email chính trên GitHub. Nếu không dùng được email đó trên GitHub, dùng **Quên mật khẩu** với email thật đã đăng ký ở Jobloria. Tài khoản Facebook cũ chỉ có email đại diện cần được hỗ trợ khôi phục riêng.
