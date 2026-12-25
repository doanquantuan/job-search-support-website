# Kiểm thử hiệu năng Jobloria

**Mục tiêu.** Kiểm tra hệ thống có đáp ứng trong **3 giây** khi **100 người dùng đồng thời** xem và tìm kiếm việc làm trên bộ dữ liệu **1.000 tin tuyển dụng**.

## Cách kiểm thử

Dùng Apache JMeter 5.6.3 trên máy Windows để gửi yêu cầu đến hệ thống Docker cục bộ. Mỗi người dùng ảo lần lượt xem danh sách việc làm, tìm từ khóa `Developer` và xem danh mục nghề nghiệp, với 4 giây nghỉ trước mỗi yêu cầu. Mỗi lượt chạy 55 giây, gồm 15 giây tăng dần lên 100 người dùng. Hai phiên bản dùng cùng bộ dữ liệu và kịch bản.

## Kết quả

| Phiên bản | Yêu cầu | Lỗi | Vượt 3 giây | p95 tìm kiếm | Phản hồi chậm nhất |
| --- | ---: | ---: | ---: | ---: | ---: |
| Trước tối ưu | 1.136 | 0 | 0 | 66 ms | 186 ms |
| Sau tối ưu | 1.137 | 0 | 0 | 110 ms | 933 ms |

**Kết luận.** Cả hai phiên bản đạt mục tiêu 3 giây trên ba API được kiểm thử. Sau khi gộp các lượt đọc Redis, số lệnh đọc trung bình trên mỗi yêu cầu danh sách hoặc tìm kiếm giảm từ **20 xuống 1**. Ở mức tải này, p95 tìm kiếm tăng từ 66 lên 110 ms, nên lượt đo không cho thấy thời gian phản hồi giảm. Các số liệu trên áp dụng cho API trong môi trường thử nghiệm cục bộ.

## Minh chứng

| Lượt đo | Ảnh bảng kết quả JMeter | Dữ liệu từng yêu cầu |
| --- | --- | --- |
| Trước tối ưu | [Ảnh PNG](../reports/performance/scale-20261221-223050/evidence/baseline-100-jmeter.png) | [Tệp JTL](../reports/performance/scale-20261221-223050/baseline/100-users.jtl) |
| Sau tối ưu | [Ảnh PNG](../reports/performance/scale-20261221-223050/evidence/optimized-100-jmeter.png) | [Tệp JTL](../reports/performance/scale-20261221-223050/optimized/100-users.jtl) |

[Kịch bản JMeter](../tests/performance/jobloria-scale.jmx)

## Kiểm tra bổ sung

- **Đăng nhập:** kiểm thử tích hợp xác nhận Access Token trong phản hồi và Refresh Token trong cookie `HttpOnly`, tối đa 7 ngày.
- **Tải CV:** kiểm thử middleware xác nhận PDF, DOC và DOCX theo phần mở rộng và MIME. Tệp đúng 10 MiB được chấp nhận, tệp lớn hơn 1 byte bị từ chối.
- **Gợi ý việc làm:** ba hồ sơ mẫu được bộ máy gợi ý trên Azure xử lý trong **9,10–9,51 giây**, dưới ngưỡng 60 giây. Phép đo chưa bao gồm đăng nhập và đọc CV đã lưu.
