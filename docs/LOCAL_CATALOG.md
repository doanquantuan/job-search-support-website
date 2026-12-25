# Danh mục giới thiệu Jobloria

Chạy `node scripts/prepare-local-catalog.mjs` ở thư mục gốc sau khi có dữ liệu nền và các dịch vụ local. Script dùng cấu hình của Company Service và Job Service, nạp lại được theo ID cố định và đồng bộ sang Elasticsearch cùng luồng gợi ý hiện có.

Danh mục bổ sung 12 doanh nghiệp và 32 tin minh họa tại Hà Nội, Đà Nẵng và TP. Hồ Chí Minh. Đợt đầu có NashTech và Bosch. Đợt tiếp theo có 10 công ty, mỗi công ty 2 tin. Nội dung, lương và hạn nộp dùng để trình diễn. Xem website doanh nghiệp để biết vị trí đang tuyển thực tế. Hồ sơ bổ sung thuộc danh mục local, không đi kèm tài khoản đăng nhập.

Những tin có tiêu đề `[Test]` và thuộc dải UUID của `seed-recommendation-test-jobs.js` được đóng. Script giữ các bản ghi và quan hệ liên quan, đồng thời loại tin đã đóng khỏi danh sách công khai. Bộ dữ liệu và script dành cho kiểm thử vẫn được giữ trong dự án.

## Nguồn hình ảnh

| Doanh nghiệp | Nguồn và chủ đề ảnh bìa |
| --- | --- |
| FPT Software | Logo và ảnh tòa nhà từ [FPT Software](https://fptsoftware.com/) |
| VNG | Logo từ [VNG](https://vng.com.vn/) và ảnh cổng trụ sở từ [VNG Campus](https://vng.com.vn/gallery-detail/vng-campus.1.html) |
| MoMo | Logo từ [MoMo](https://momo.vn/tuyen-dung) và ảnh văn phòng từ [Valor Studio](https://www.valor.studio/portfolio/momo-office) |
| Viettel | Ảnh trụ sở Hà Nội từ [Gensler](https://www.gensler.com/projects/viettel-group-headquarters). Giữ logo Viettel hiện có. |
| Shopee | Ảnh chuyến thăm văn phòng TP. Hồ Chí Minh từ [VietSeeds](https://vietseeds.org/hcm-company-tour-shopee-vietnam). Giữ logo Shopee hiện có. |
| VinAI | Ảnh khu vực đặt trụ sở từ [VinAI](https://www.vinai.io/our-locations/). Giữ logo VinAI hiện có. |
| NashTech | Logo từ [NashTech](https://www.nashtechglobal.com/our-locations) và ảnh khai trương văn phòng Đà Nẵng từ [NashTech Insights](https://www.nashtechglobal.com/insights/nashtech-paves-the-way-for-growth-and-success-with-new-office-in-danang-vietnam?hs_amp=true) |
| Bosch | Logo từ [Bosch Global Software Technologies](https://www.bosch-softwaretechnologies.com/en/locations/vietnam/about-us/) và ảnh văn phòng TP. Hồ Chí Minh từ [Bosch Global](https://www.bosch.com/company/) |

Ảnh và logo thuộc các bên công bố. Cần xác nhận quyền sử dụng nếu đưa bộ ảnh lên bản triển khai công khai.

### Nguồn ảnh cho 10 công ty bổ sung

Ảnh bìa là ảnh trụ sở hoặc văn phòng quốc tế. Các tệp JPEG được thu nhỏ và nén.

| Công ty | Logo | Ảnh bìa, tác giả và giấy phép |
| --- | --- | --- |
| Samsung Electronics | [Logo](https://commons.wikimedia.org/wiki/File:Samsung_Black_icon.svg) | [Ảnh gốc](https://commons.wikimedia.org/wiki/File:Samsung_headquarters.jpg) · Oskar Alexanderson · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/deed.en) |
| Intel | [Logo](https://commons.wikimedia.org/wiki/File:Intel_logo_2023.svg) | [Ảnh gốc](https://commons.wikimedia.org/wiki/File:Intel_Headquarters_in_2023.jpg) · Coolcaesar · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.en) |
| IBM | [Logo](https://commons.wikimedia.org/wiki/File:IBM_logo.svg) | [Ảnh gốc](https://commons.wikimedia.org/wiki/File:IBM_CHQ_-_Oct_2014.jpg) · Treesmittenex · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.en) |
| Oracle | [Logo](https://commons.wikimedia.org/wiki/File:Oracle_logo.svg) | [Ảnh gốc](https://commons.wikimedia.org/wiki/File:Oracle_Campus_in_Austin_2018.jpg) · DronePhotographer · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| SAP | [Logo](https://commons.wikimedia.org/wiki/File:SAP_2011_logo.svg) | [Ảnh gốc](https://commons.wikimedia.org/wiki/File:Sap-wdf.jpg) · MichaelBr90 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.en) |
| Canon | [Logo](https://commons.wikimedia.org/wiki/File:Canon_wordmark.svg) | [Ảnh gốc](https://commons.wikimedia.org/wiki/File:Canon_headquarters_2024-05-04.jpg) · Asanagi · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| Microsoft | [Logo](https://commons.wikimedia.org/wiki/File:Microsoft_logo_%282012%29.svg) | [Ảnh gốc](https://commons.wikimedia.org/wiki/File:Aerial_Microsoft_West_Campus_August_2009.jpg) · Jelson25 · Phạm vi công cộng |
| NVIDIA | [Logo](https://commons.wikimedia.org/wiki/File:NVIDIA_logo.svg) | [Ảnh gốc](https://commons.wikimedia.org/wiki/File:2788-2888_San_Tomas_Expwy.jpg) · Coolcaesar · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.en) |
| Google | [Logo](https://commons.wikimedia.org/wiki/File:Google_2026_logo.svg) | [Ảnh gốc](https://commons.wikimedia.org/wiki/File:Googleplex_HQ_%28cropped%29.jpg) · Asoundd · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.en) |
| Amazon | [Logo](https://commons.wikimedia.org/wiki/File:Amazon_2024.svg) | [Ảnh gốc](https://commons.wikimedia.org/wiki/File:Amazon_Hyderabad_Campus_%28HYD13%29_32.jpg) · Wasiul Bahar · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.en) |
