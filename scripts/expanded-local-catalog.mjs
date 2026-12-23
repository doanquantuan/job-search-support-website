const profiles = [
  [3, 'samsung', 'Samsung Electronics', 'Điện tử và bán dẫn', 'Hà Nội', 'https://www.samsung.com/vn/',
    'Samsung Electronics phát triển thiết bị di động, điện tử tiêu dùng và linh kiện bán dẫn.'],
  [4, 'intel', 'Intel', 'Bán dẫn', 'TP. Hồ Chí Minh', 'https://www.intel.com/',
    'Intel thiết kế bộ xử lý và các nền tảng tính toán, đồng thời vận hành các cơ sở sản xuất, lắp ráp và kiểm định chip.'],
  [5, 'ibm', 'IBM', 'Dịch vụ công nghệ doanh nghiệp', 'Hà Nội', 'https://www.ibm.com/',
    'IBM cung cấp giải pháp công nghệ cho doanh nghiệp trong các lĩnh vực điện toán đám mây, dữ liệu và AI.'],
  [6, 'oracle', 'Oracle', 'Cơ sở dữ liệu và điện toán đám mây', 'TP. Hồ Chí Minh', 'https://www.oracle.com/',
    'Oracle phát triển hệ quản trị cơ sở dữ liệu, ứng dụng doanh nghiệp và hạ tầng đám mây OCI.'],
  [7, 'sap', 'SAP', 'Phần mềm quản trị doanh nghiệp', 'TP. Hồ Chí Minh', 'https://www.sap.com/',
    'SAP cung cấp phần mềm hỗ trợ quản lý tài chính, nguồn cung ứng, sản xuất và dữ liệu doanh nghiệp.'],
  [8, 'canon', 'Canon', 'Hình ảnh và sản xuất thiết bị', 'Hà Nội', 'https://global.canon/',
    'Canon phát triển máy ảnh, thiết bị in và công nghệ xử lý hình ảnh cho người dùng và doanh nghiệp.'],
  [9, 'microsoft', 'Microsoft', 'Phần mềm và điện toán đám mây', 'Hà Nội', 'https://www.microsoft.com/',
    'Microsoft phát triển phần mềm, công cụ cộng tác, nền tảng Azure và các dịch vụ dành cho doanh nghiệp.'],
  [10, 'nvidia', 'NVIDIA', 'Tính toán hiệu năng cao và AI', 'Đà Nẵng', 'https://www.nvidia.com/',
    'NVIDIA phát triển GPU và các nền tảng tính toán tăng tốc cho đồ họa, AI và mô phỏng.'],
  [11, 'google', 'Google', 'Dịch vụ số và dữ liệu', 'TP. Hồ Chí Minh', 'https://about.google/',
    'Google phát triển sản phẩm tìm kiếm, công cụ dành cho người dùng và dịch vụ điện toán đám mây.'],
  [12, 'amazon', 'Amazon', 'Thương mại điện tử và điện toán đám mây', 'TP. Hồ Chí Minh', 'https://www.aboutamazon.com/',
    'Amazon hoạt động trong thương mại điện tử, hậu cần và cung cấp dịch vụ đám mây thông qua AWS.'],
];

function companyUuid(id) {
  return `34000000-0000-4000-8000-${String(id).padStart(12, '0')}`;
}

export const additionalCompanies = profiles.map(([id, slug, companyName, industry, province, website, summary]) => ({
  companyId: companyUuid(id),
  recruiterId: companyUuid(id + 100),
  companyName,
  industry,
  province,
  website,
  description: `${summary} Ảnh bìa ghi lại cơ sở của doanh nghiệp ở nước ngoài. Địa điểm và vị trí trong danh mục Jobloria dùng để minh họa.`,
  address: `Khu vực minh họa: ${province}`,
  logo: `/companies/logos/${slug}.png`,
  environmentImages: [`/companies/banners/${slug}.jpg`],
}));

const postings = [
  [21, 3, 'Kỹ sư Android (Kotlin)', 104, 'MIDDLE', 'HYBRID', [2, 4], [24, 37], ['Kotlin', 'Android', 'Jetpack Compose'], 'Phát triển giao diện và tích hợp chức năng trên ứng dụng di động. Đo thời gian khởi động và sửa lỗi tương thích thiết bị.'],
  [22, 3, 'Kỹ sư kiểm thử thiết bị di động', 108, 'JUNIOR', 'ONSITE', [1, 3], [15, 24], ['ADB', 'Python', 'Kiểm thử thiết bị'], 'Thiết lập thiết bị kiểm thử, tự động hóa kịch bản thao tác và phân tích lỗi từ log hệ thống.'],
  [23, 4, 'Kỹ sư kiểm định chipset', 108, 'MIDDLE', 'ONSITE', [2, 5], [23, 36], ['Python', 'Linux', 'Test automation'], 'Xây dựng quy trình kiểm định, thu thập số liệu hiệu năng và điều tra sai lệch khi chạy thử chipset.'],
  [24, 4, 'Thực tập sinh phân tích dữ liệu sản xuất', 106, 'INTERN', 'ONSITE', [0, 1], [5, 8], ['SQL', 'Python', 'Power BI'], 'Chuẩn hóa dữ liệu thử nghiệm theo lô, tạo báo cáo lỗi và tự động hóa thao tác tổng hợp số liệu.'],
  [25, 5, 'Kỹ sư nền tảng Red Hat OpenShift', 105, 'SENIOR', 'HYBRID', [4, 7], [37, 58], ['OpenShift', 'Kubernetes', 'Ansible'], 'Triển khai nền tảng container nội bộ, cải thiện khả năng giám sát và hướng dẫn đội dự án chuyển đổi ứng dụng.'],
  [26, 5, 'Chuyên viên tư vấn giải pháp dữ liệu', 106, 'MIDDLE', 'HYBRID', [2, 5], null, ['SQL', 'Data modeling', 'ETL'], 'Khảo sát quy trình, đánh giá nguồn dữ liệu và đề xuất mô hình dữ liệu cho báo cáo nghiệp vụ.'],
  [27, 6, 'Kỹ sư cơ sở dữ liệu Oracle', 110, 'MIDDLE', 'HYBRID', [2, 5], [25, 40], ['Oracle Database', 'PL/SQL', 'Linux'], 'Theo dõi hiệu năng, tối ưu truy vấn và diễn tập sao lưu, khôi phục cho hệ thống cơ sở dữ liệu.'],
  [28, 6, 'Kỹ sư triển khai hạ tầng OCI', 105, 'SENIOR', 'REMOTE', [4, 7], null, ['OCI', 'Terraform', 'Networking'], 'Thiết kế mạng và triển khai hạ tầng OCI bằng mã. Xây dựng cảnh báo chi phí và quy trình xử lý sự cố.'],
  [29, 7, 'Lập trình viên SAP ABAP', 102, 'MIDDLE', 'HYBRID', [2, 4], [25, 38], ['ABAP', 'SAP S/4HANA', 'OData'], 'Phát triển chức năng mở rộng, tích hợp dữ liệu và tối ưu báo cáo trên nền tảng SAP.'],
  [30, 7, 'Chuyên viên phân tích quy trình ERP', 106, 'JUNIOR', 'ONSITE', [1, 3], [16, 26], ['ERP', 'BPMN', 'SQL'], 'Ghi nhận yêu cầu quản lý kho, mô tả luồng xử lý đơn và phối hợp nghiệm thu với người dùng nghiệp vụ.'],
  [31, 8, 'Kỹ sư phần mềm xử lý ảnh', 102, 'MIDDLE', 'ONSITE', [2, 5], [22, 36], ['C++', 'OpenCV', 'Python'], 'Xây dựng bộ lọc ảnh và công cụ đo chất lượng hình ảnh. Kiểm tra hiệu năng khi xử lý dữ liệu kích thước lớn.'],
  [32, 8, 'Kỹ sư tự động hóa kiểm tra ngoại quan', 108, 'JUNIOR', 'ONSITE', [1, 3], [15, 24], ['OpenCV', 'Python', 'Machine vision'], 'Hiệu chỉnh hệ thống camera, chuẩn bị mẫu lỗi và theo dõi độ chính xác khi kiểm tra theo lô.'],
  [33, 9, 'Kỹ sư nền tảng Azure', 105, 'SENIOR', 'HYBRID', [4, 7], [38, 60], ['Azure', 'Bicep', 'GitHub Actions'], 'Vận hành môi trường đám mây, tiêu chuẩn hóa quy trình triển khai và rà soát các cảnh báo hệ thống.'],
  [34, 9, 'Lập trình viên .NET (API tích hợp)', 102, 'MIDDLE', 'HYBRID', [2, 5], [23, 38], ['C#', 'ASP.NET Core', 'SQL Server'], 'Phát triển API kết nối ứng dụng nội bộ, xử lý lỗi tích hợp và viết kiểm thử cho các luồng dữ liệu.'],
  [35, 10, 'Kỹ sư tối ưu mô hình AI (TensorRT)', 107, 'SENIOR', 'HYBRID', [4, 7], [42, 65], ['Python', 'TensorRT', 'CUDA'], 'Đo và tối ưu thời gian suy luận mô hình trên GPU, phân tích mức sử dụng bộ nhớ và kiểm tra sai lệch đầu ra.'],
  [36, 10, 'Kỹ sư mô phỏng 3D', 107, 'MIDDLE', 'HYBRID', [2, 5], [26, 43], ['Python', 'OpenUSD', 'Mô phỏng'], 'Xây dựng cảnh mô phỏng, chuẩn hóa cấu hình vật thể và kiểm tra kết quả theo các kịch bản vận hành.'],
  [37, 11, 'Kỹ sư phân tích dữ liệu (BigQuery)', 106, 'MIDDLE', 'HYBRID', [2, 5], [25, 42], ['BigQuery', 'SQL', 'Looker'], 'Tạo mô hình dữ liệu cho các chỉ số sản phẩm và kiểm tra độ nhất quán giữa nguồn dữ liệu và báo cáo.'],
  [38, 11, 'Kỹ sư phát triển giao diện web', 101, 'JUNIOR', 'HYBRID', [1, 3], [17, 28], ['TypeScript', 'Web Components', 'Accessibility'], 'Xây dựng thành phần giao diện tái sử dụng, tối ưu tốc độ tải và kiểm tra khả năng truy cập bằng bàn phím.'],
  [39, 12, 'Kỹ sư hỗ trợ đám mây AWS', 105, 'MIDDLE', 'REMOTE', [2, 5], [24, 40], ['AWS', 'Linux', 'Networking'], 'Phân tích log dịch vụ, tái hiện sự cố hạ tầng và hướng dẫn khách hàng khôi phục hệ thống.'],
  [40, 12, 'Kỹ sư backend hệ thống kho vận', 102, 'SENIOR', 'HYBRID', [4, 7], [36, 55], ['Java', 'Kafka', 'DynamoDB'], 'Thiết kế API theo dõi đơn hàng, kiểm soát bản ghi trùng và cải thiện khả năng chịu tải khi lưu lượng tăng.'],
];

export const additionalJobs = postings.map(([id, companyId, title, specialization, level, mode, experience, salary, skills, description]) => ({
  id, company: companyId - 1, title, specialization, level, mode, experience, salary, skills, description,
  province: profiles.find(([profileId]) => profileId === companyId)[4],
  type: level === 'INTERN' ? 'INTERNSHIP' : 'FULL_TIME',
}));
