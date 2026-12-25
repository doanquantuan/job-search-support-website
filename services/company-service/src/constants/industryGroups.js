/**
 * Mapping nhóm lĩnh vực công ty (đồng bộ với frontend/src/constants/categories.js)
 * giúp backend lọc chính xác theo cả ID ổn định lẫn tên hiển thị cũ.
 */
export const COMPANY_INDUSTRY_GROUPS = [
  {
    id: 'it_services_company',
    labels: ['Phát triển Phần mềm & Dịch vụ CNTT', 'Phần mềm & IT Outsourcing'],
    aliases: [
      'phần mềm',
      'software',
      'it services',
      'outsourcing',
      'gia công phần mềm',
      'công nghệ thông tin',
      'it software',
      'fpt',
    ],
  },
  {
    id: 'product_saas_company',
    labels: ['Sản phẩm công nghệ & SaaS (Product Tech)', 'Sản phẩm công nghệ (Product)'],
    aliases: [
      'product',
      'saas',
      'nền tảng',
      'công nghệ',
      'platform',
      'product tech',
      'vng',
      'zalo',
    ],
  },
  {
    id: 'fintech_company',
    labels: ['Fintech & Công nghệ tài chính', 'Fintech & Ngân hàng số', 'Fintech & Ví điện tử'],
    aliases: [
      'fintech',
      'tài chính',
      'tài chính công nghệ',
      'ví điện tử',
      'ngân hàng số',
      'digital banking',
      'momo',
      'zalopay',
    ],
  },
  {
    id: 'ai_data_company',
    labels: ['Trí tuệ nhân tạo & Dữ liệu lớn (AI / DeepTech)', 'AI & Dữ liệu lớn'],
    aliases: [
      'ai',
      'trí tuệ nhân tạo',
      'deeptech',
      'dữ liệu lớn',
      'big data',
      'computer vision',
      'vinai',
    ],
  },
  {
    id: 'ecommerce_company',
    labels: ['Thương mại điện tử & Bán lẻ số', 'E-Commerce Tech'],
    aliases: [
      'thương mại điện tử',
      'e-commerce',
      'ecommerce',
      'logistics tech',
      'tech retail',
      'shopee',
      'tiki',
      'lazada',
    ],
  },
  {
    id: 'telecom_company',
    labels: ['Viễn thông & Hạ tầng số', 'Viễn thông & 5G/IoT'],
    aliases: [
      'viễn thông',
      'hạ tầng số',
      'dịch vụ số',
      'telecom',
      '5g',
      'iot',
      'viettel',
      'vnpt',
    ],
  },
  {
    id: 'game_company',
    labels: ['Trò chơi điện tử & Game Studio', 'Game Studio & Giải trí số'],
    aliases: [
      'game',
      'game studio',
      'trò chơi điện tử',
      'trò chơi trực tuyến',
      'game development',
      'studio game',
    ],
  },
];

/**
 * Chuẩn hóa chuỗi tiếng Việt để so khớp không dấu, chữ thường.
 */
export const normalizeVietnameseText = (value = '') =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();

/**
 * Từ một giá trị filter (ID nhóm, nhãn hiển thị hoặc text tự do),
 * trả về danh sách từ khóa mở rộng để đối chiếu trên industry / companyName.
 */
export const resolveIndustryTerms = (rawValues = []) => {
  const inputs = Array.isArray(rawValues) ? rawValues : [rawValues];
  const groups = [];

  for (const raw of inputs) {
    const trimmed = String(raw || '').trim();
    if (!trimmed || trimmed === 'all' || trimmed === 'Tất cả') continue;

    const normalized = normalizeVietnameseText(trimmed);
    const matchedGroup = COMPANY_INDUSTRY_GROUPS.find(
      (g) =>
        g.id === trimmed ||
        g.labels.some((lbl) => normalizeVietnameseText(lbl) === normalized)
    );

    if (matchedGroup) {
      groups.push([...new Set(matchedGroup.aliases)]);
    } else {
      groups.push([trimmed]);
    }
  }

  return groups;
};
