import { additionalCompanies, additionalJobs } from './expanded-local-catalog.mjs';

export const companies = [
  {
    companyId: '34000000-0000-4000-8000-000000000001',
    recruiterId: '34000000-0000-4000-8000-000000000101',
    companyName: 'NashTech Việt Nam',
    description: 'NashTech phát triển phần mềm, dữ liệu và giải pháp số cho khách hàng quốc tế. Tại Việt Nam, công ty có văn phòng ở Hà Nội, Đà Nẵng và TP. Hồ Chí Minh.',
    logo: '/companies/logos/nashtech.svg',
    environmentImages: ['/companies/banners/nashtech.jpg'],
    website: 'https://www.nashtechglobal.com/',
    province: 'Đà Nẵng',
    address: '35 Thái Phiên, Hải Châu, Đà Nẵng',
    industry: 'Công nghệ thông tin',
  },
  {
    companyId: '34000000-0000-4000-8000-000000000002',
    recruiterId: '34000000-0000-4000-8000-000000000102',
    companyName: 'Bosch Global Software Technologies Việt Nam',
    description: 'Trung tâm phát triển phần mềm của Bosch tại Việt Nam làm việc trong các lĩnh vực kỹ thuật, công nghệ thông tin và giải pháp doanh nghiệp.',
    logo: '/companies/logos/bosch.png',
    environmentImages: ['/companies/banners/bosch.jpg'],
    website: 'https://www.bosch-softwaretechnologies.com/en/locations/vietnam/about-us/',
    province: 'TP. Hồ Chí Minh',
    address: 'Tòa nhà E-Town, đường Cộng Hòa, TP. Hồ Chí Minh',
    industry: 'Phần mềm và kỹ thuật',
  },
  ...additionalCompanies,
];

export const logoUpdates = [
  ['d10e0513-4876-43b9-b883-9366df65c821', 'fpt-software.svg', 'fpt-software.png'],
  ['b27d8904-7a32-4e4b-97e2-45e69bf00f33', 'vng.svg', 'vng.png'],
  ['c3f19472-8804-4c45-b461-71ec50ef9105', 'momo.svg', 'momo-official.svg'],
];

export const jobs = [
  {
    id: 1, company: 0, title: 'Backend Engineer (Java / Spring Boot)', specialization: 102,
    province: 'Đà Nẵng', level: 'MIDDLE', mode: 'HYBRID', experience: [2, 4], salary: [22, 34],
    skills: ['Java', 'Spring Boot', 'PostgreSQL'],
    description: 'Phát triển API cho hệ thống xử lý đơn hàng. Theo dõi lỗi giao dịch, tối ưu truy vấn và viết kiểm thử tích hợp.',
  },
  {
    id: 2, company: 0, title: 'Frontend Engineer (React)', specialization: 101,
    province: 'Hà Nội', level: 'JUNIOR', mode: 'HYBRID', experience: [1, 3], salary: [15, 24],
    skills: ['React', 'TypeScript', 'CSS'],
    description: 'Xây dựng màn hình quản trị, chuẩn hóa biểu mẫu và kiểm tra khả năng sử dụng bằng bàn phím.',
  },
  {
    id: 3, company: 0, title: 'QA Automation Engineer', specialization: 108,
    province: 'Đà Nẵng', level: 'MIDDLE', mode: 'ONSITE', experience: [2, 4], salary: [18, 30],
    skills: ['Playwright', 'REST API', 'GitHub Actions'],
    description: 'Viết kịch bản hồi quy cho web và API. Phân tích lỗi kiểm thử và tích hợp báo cáo vào CI.',
  },
  {
    id: 4, company: 0, title: 'Data Engineer (Python / dbt)', specialization: 106,
    province: 'TP. Hồ Chí Minh', level: 'SENIOR', mode: 'HYBRID', experience: [4, 7], salary: [35, 55],
    skills: ['Python', 'dbt', 'SQL'],
    description: 'Xây dựng luồng nạp dữ liệu, chuẩn hóa các bảng báo cáo và theo dõi chất lượng dữ liệu theo ngày.',
  },
  {
    id: 5, company: 0, title: 'Thực tập sinh thiết kế UI/UX', specialization: 201,
    province: 'Hà Nội', level: 'INTERN', mode: 'ONSITE', type: 'INTERNSHIP', experience: [0, 1], salary: [4, 6],
    skills: ['Figma', 'Prototyping', 'User research'],
    description: 'Hỗ trợ tìm hiểu nhu cầu người dùng, dựng prototype và cập nhật thư viện thành phần giao diện.',
  },
  {
    id: 6, company: 0, title: 'Cloud Engineer (AWS)', specialization: 105,
    province: 'Đà Nẵng', level: 'SENIOR', mode: 'REMOTE', type: 'CONTRACT', experience: [4, 6],
    skills: ['AWS', 'Terraform', 'Docker'],
    description: 'Chuẩn hóa môi trường triển khai trên AWS, bảo trì cấu hình hạ tầng và bổ sung cảnh báo vận hành.',
  },
  {
    id: 7, company: 1, title: 'Embedded Software Engineer (C / C++)', specialization: 102,
    province: 'TP. Hồ Chí Minh', level: 'MIDDLE', mode: 'ONSITE', experience: [2, 5], salary: [25, 39],
    skills: ['C', 'C++', 'Embedded Linux'],
    description: 'Phát triển mô-đun phần mềm nhúng, đọc log trên thiết bị và phối hợp xác minh thay đổi với nhóm phần cứng.',
  },
  {
    id: 8, company: 1, title: 'Kỹ sư kiểm thử hệ thống ô tô', specialization: 108,
    province: 'Hà Nội', level: 'JUNIOR', mode: 'ONSITE', experience: [1, 3], salary: [15, 25],
    skills: ['Python', 'CAN', 'Test design'],
    description: 'Chuẩn bị ca kiểm thử, chạy thử trên môi trường mô phỏng và lập báo cáo sai lệch so với yêu cầu.',
  },
  {
    id: 9, company: 1, title: 'Platform Engineer (Kubernetes)', specialization: 105,
    province: 'TP. Hồ Chí Minh', level: 'SENIOR', mode: 'HYBRID', experience: [4, 7], salary: [34, 52],
    skills: ['Kubernetes', 'Helm', 'Prometheus'],
    description: 'Vận hành nền tảng triển khai nội bộ, cải thiện giám sát và hỗ trợ nhóm phát triển đưa ứng dụng lên cụm.',
  },
  {
    id: 10, company: 1, title: 'Kỹ sư dữ liệu sản xuất', specialization: 106,
    province: 'TP. Hồ Chí Minh', level: 'MIDDLE', mode: 'HYBRID', experience: [2, 5],
    skills: ['Python', 'SQL', 'Apache Kafka'],
    description: 'Thu thập dữ liệu từ dây chuyền, theo dõi chất lượng nguồn và xây dựng bảng dữ liệu cho nhóm phân tích.',
  },
  {
    id: 11, company: 1, title: 'Thực tập sinh phát triển công cụ Python', specialization: 102,
    province: 'Hà Nội', level: 'INTERN', mode: 'ONSITE', type: 'INTERNSHIP', experience: [0, 1], salary: [4, 7],
    skills: ['Python', 'Git', 'pytest'],
    description: 'Bổ sung chức năng cho công cụ phân tích log, viết kiểm thử đơn vị và cập nhật tài liệu sử dụng.',
  },
  {
    id: 12, company: 1, title: 'Chuyên viên thiết kế giao diện HMI', specialization: 201,
    province: 'TP. Hồ Chí Minh', level: 'MIDDLE', mode: 'HYBRID', experience: [2, 4], salary: [22, 34],
    skills: ['Figma', 'Design systems', 'Usability testing'],
    description: 'Thiết kế luồng tương tác màn hình HMI và đánh giá khả năng đọc trong các bối cảnh sử dụng khác nhau.',
  },
  ...additionalJobs,
];
