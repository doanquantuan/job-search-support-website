# Design Audit — Jobloria Frontend Redesign ("Petrol & Saffron")

> Tài liệu ghi nhận kết quả kiểm tra codebase trước/sau khi áp dụng `FRONTEND_REDESIGN_GUIDE.md`.

## 1. Phase 0 — Khảo sát codebase hiện trạng

### 1.1 Routes hiện có (`frontend/src/App.jsx`)
- Public: `/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/:id`, `/login`, `/register`, `/verify-otp`, `/forgot-password`, `/reset-password`, `/privacy`, `/terms`, `/recruiter`, `/recruiter/login`, `/recruiter/register`.
- Protected Job Seeker: `/profile`, `/cvs`, `/my-applications` (alias `/applications`, `/jobs/applied`), `/saved` (alias `/jobs/saved`), `/companies/following` (alias `/following`), `/jobs/alerts` (alias `/notifications`).
- Protected Recruiter: `/recruiter/dashboard`, `/recruiter/jobs`, `/recruiter/jobs/create`, `/recruiter/jobs/:jobId/edit`, `/recruiter/applications`, `/recruiter/jobs/:jobId/candidates`, `/recruiter/analytics`, `/recruiter/verification`, `/recruiter/company`, `/recruiter/notifications`.

### 1.2 Ghi nhận khác biệt giữa Guide và Code thực tế (không sửa logic/API/route)
1. **Route đơn ứng tuyển**: Guide ghi `/applications`, thực tế route chính trong `App.jsx` là `/my-applications` (đã có redirect `/applications -> /my-applications`). Giữ nguyên route `/my-applications` để không phá vỡ logic.
2. **Định dạng trường lương từ API**: API `job-service` hiện trả về chuỗi `job.salary` (ví dụ `"20 - 35 triệu"`, `"$1500 - $2500"`, `"Thỏa thuận"`) và có thể có `salaryMin`/`salaryMax`/`salaryCurrency`. Do đó `formatSalary` trong `src/lib/format.js` sẽ hỗ trợ **cả object `{ min, max, currency, negotiable }` lẫn chuỗi `string`** để chuẩn hóa về một định dạng thống nhất mà không cần đổi API.
3. **Đếm số việc đang mở của công ty**: Lỗi `activeJobsCount: 0` do `JOB_SERVICE_URL` cứng `localhost:5003` đã được sửa ở `company-service` và `docker-compose.staging.yml` trước đó; dữ liệu API hiện trả đúng số tin mở (2–3 tin/công ty).
4. **Dữ liệu `occupations`**: Bản ghi test `"a"` đã được dọn trong DB `job_search_job.occupations`; frontend vẫn lọc bỏ các mục ngắn bất thường phòng ngừa.
5. **Trình duyệt chụp ảnh / đối chiếu mục [mẫu chung]**: Không thể kết nối Chrome DevTools cục bộ (`DevToolsActivePort` không mở), tuy nhiên người dùng đã cung cấp ảnh chụp thực tế trang chủ `vietnamworks.com` để đối chiếu cấu trúc thông tin.

### 1.3 Các vấn đề giao diện cần xử lý theo ưu tiên
- **Màu xanh dương / gradient / glassmorphism (bị cấm ở hệ mới)**: Xuất hiện nhiều tại `HomePage.jsx` (50+ chỗ xanh `#005AFF`/`#001F5C`, 5 gradient), `AppHeader.jsx` (26 chỗ), `AppFooter.jsx` (10 chỗ), `Button.jsx`, `Tag.jsx`, `StatusTrack.jsx`, `MetricCard.jsx`, `RecruiterDashboardOverviewPage.jsx`.
- **Màu kem / vàng chanh cũ còn sót**: `ProfileSidebar.jsx`, `JobFilterBar.jsx`, `ProfileHeader.jsx`, `JobDetailPage.jsx`, `index.css` (`.salary-marker`).
- **Bo góc `rounded-2xl` / `rounded-3xl` và `backdrop-blur`**: `CandidateDrawer.jsx`, `CandidateATSPage.jsx`, `ApplyJobModal.jsx`, `ReportJobModal.jsx`, `Toast.jsx`, `RecruiterDashboardLayout.jsx`.
- **Chỉ số "lượt xem" công ty**: Còn xuất hiện ở `CompanyDetailPage.jsx` — cần ẩn khỏi giao diện ứng viên (giữ nguyên hàm gọi API nếu cần cho phân tích NTD).
- **DaisyUI styling mặc định (`badge-`, `btn-primary`, `card-body`)**: Rải rác ở `JobDetailPage.jsx`, `CompanyDetailPage.jsx`, `MyApplicationsPage.jsx`, `CandidateATSPage.jsx`, `CandidateDrawer.jsx`, `LoginForm.jsx`, `RegisterForm.jsx`.
- **Dữ liệu hiển thị**: Một số nơi còn fallback `"Doanh nghiệp"` thay vì `"Nhà tuyển dụng ẩn danh"`, lương chưa đi qua hàm `formatSalary` duy nhất.

## 2. Mục ngoài phạm vi (Mục 11 — Ghi chú cho nhóm quyết định)
1. **Tín hiệu phản hồi (`ResponseSignal`)**: Hiện API chưa trả tỷ lệ xem hồ sơ / thời gian phản hồi trung bình từ `ApplicationStatusHistory`. Component `ResponseSignal` sẽ ẩn hoàn toàn khi không có dữ liệu (không bịa số).
2. **Kiểm tra tiêu đề tin khi nhà tuyển dụng đăng**: Cảnh báo nhồi lương/ký hiệu `|` ở form đăng tin là nghiệp vụ validation backend/form, ghi chú để bổ sung sau.
3. **Cờ `hot`/`urgent` do nhà tuyển dụng bật**: Hiện dùng căn cứ thời gian thực (`publishedAt <= 3 ngày` -> `Mới`, `deadline <= 7 ngày` -> `Gấp`, `job.isHot` -> `Hot` nếu API có).
4. **Đánh giá công ty (review)**: Ngoài phạm vi đồ án, không hiển thị sao đánh giá.

---

## 3. Nhật ký nghiệm thu các Phase

- **Phase 0 (Audit)**: Hoàn thành quét routes, component, DaisyUI defaults, màu cũ (kem/vàng chanh/xanh dương), và ghi chú phạm vi ngoài đợt này.
- **Phase 1 (Nền tảng)**: Cập nhật `tailwind.config.js`, `index.css`, `index.html` (`lang="vi"`, `data-theme="jobloria"`, hệ màu Petrol & Saffron, `Be Vietnam Pro`, bỏ dark mode và bỏ mọi màu xanh dương/tím/gradient).
- **Phase 2 (Tiện ích dữ liệu)**: Tạo `src/lib/format.js` (`formatSalary`, `monogram`, `formatRelativeTime`, `formatShortTimestamp`, `getJobBadge`, `getCompanyDisplayName`, `formatLocationCompact`), áp dụng vào `CompanyLogo` và toàn bộ hiển thị lương/công ty.
- **Phase 3 (Component nền tảng)**: Xây dựng đầy đủ `Button`, `SearchBar`, `Tag`, `Salary`, `JobBadge`, `JobCard`, `JobRow`, `StatusTrack`, `ResponseSignal`, `Tabs`, `Pagination`, `Panel`, `EmptyState`, `JobCardSkeleton`, `JobRowSkeleton`, `Toast` (kèm hỗ trợ Hoàn tác) và trang dev `/__ui`.
- **Phase 4 (Header & Footer)**: Header cao 60px sticky (`Jobloria`, menu `Duyệt theo ▾` 3 cột, dải cảnh báo mạo danh đóng được qua `localStorage`), Footer 4 cột gọn không link giả.
- **Phase 5 (Tìm việc & Chi tiết)**: `/jobs` với 1 nguồn lọc thống nhất + chip xóa, Tabs chủ đề, bố cục hai khung (≥1024px) đồng bộ URL `?job=...`, `StatusTrack` cho tin đã nộp; `/jobs/:id` 8/12 + 4/12 sticky, `dl` không icon từng dòng, hạn nộp ≤3 ngày màu `danger`, thanh ứng tuyển cố định trên mobile.
- **Phase 6 (Trang chủ)**: Hero 7/5 (panel Lương theo vị trí chỉ hiện khi ≥3 tin/vị trí, fallback Việc mới nhất không lặp với lưới dưới), hàng `Đang tuyển` chỉ hiện công ty có việc thật, dải `Đơn ứng tuyển của bạn` gọn, danh sách việc theo Tab (không lặp tin), khối `Duyệt theo` 3 cột, `Công ty nổi bật` hàng ngang căn trái, dải CTA `petrol-800`.
- **Phase 7 (Công ty, Đơn của tôi, ATS & Drawer)**: `/companies` dạng hàng ngang không lộ lượt xem; `/companies/:id` bỏ lượt xem và dùng `JobCard`; `/my-applications` dạng bảng desktop + thẻ dọc mobile + chi tiết `StatusTrack full` + rút đơn Optimistic UI; `CandidateATSPage` + `CandidateDrawer` rộng 560px, trượt 150ms, đóng `Esc` trả focus, không `backdrop-blur`.
- **Phase 8 & 9 (Auth, Kiểm tra & Build)**: `LoginPage` và `RegisterPage` hai cột với khối `petrol-800` đặc + `StatusTrack` thật; dọn màu cũ tại `ProfileSidebar` và `ProfileHeader`; `npm run build` và Docker staging build thông qua.

### Checklist nghiệm thu (Mục 13)
- [x] Hệ màu Mist `#F4F6F5` + Petrol `#0E4D52` + Saffron `#F2A71B` + `StatusTrack`.
- [x] Không còn xanh dương, tím, hồng, gradient, `backdrop-blur`, `rounded-2xl` trên các trang chính đã thiết kế lại.
- [x] Không còn nhãn đánh số `01 / …`, không còn mono cho nhãn/chip/địa điểm.
- [x] Tối đa 1 nút `accent` trên mỗi viewport; saffron luôn dùng chữ `ink`.
- [x] Toàn bộ lương đi qua `formatSalary`; mọi thẻ có tên công ty hợp lệ; công ty thiếu logo dùng `monogram`.
- [x] Không đổi API, Zustand store, route hay logic nghiệp vụ.
- [x] `npm run build` sạch lỗi, triển khai live tại `https://jobloria.click`.

