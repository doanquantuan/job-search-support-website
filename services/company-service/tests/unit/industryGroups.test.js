import {
  COMPANY_INDUSTRY_GROUPS,
  normalizeVietnameseText,
  resolveIndustryTerms,
} from '../../src/constants/industryGroups.js';

describe('Industry Groups & Vietnamese Normalization Unit Tests', () => {
  it('normalizeVietnameseText chuẩn hóa dấu, chữ đ/Đ và khoảng trắng', () => {
    expect(normalizeVietnameseText('  Công Nghệ Thông Tin & Đổi Mới  ')).toBe(
      'cong nghe thong tin & doi moi'
    );
    expect(normalizeVietnameseText('Đà Nẵng - TP. Hồ Chí Minh')).toBe(
      'da nang - tp. ho chi minh'
    );
  });

  it('resolveIndustryTerms ánh xạ ID nhóm, nhãn hiển thị cũ, text tự do và bỏ qua all/rỗng', () => {
    const byId = resolveIndustryTerms(['fintech_company']);
    expect(byId).toHaveLength(1);
    expect(byId[0]).toEqual(expect.arrayContaining(['fintech', 'tài chính', 'momo']));

    const byLabel = resolveIndustryTerms(['Fintech & Ngân hàng số']);
    expect(byLabel[0]).toEqual(
      COMPANY_INDUSTRY_GROUPS.find((g) => g.id === 'fintech_company').aliases
    );

    const mixed = resolveIndustryTerms(['all', 'Tất cả', '', 'ai_data_company', 'Blockchain']);
    expect(mixed).toHaveLength(2);
    expect(mixed[0]).toEqual(expect.arrayContaining(['ai', 'trí tuệ nhân tạo']));
    expect(mixed[1]).toEqual(['Blockchain']);
  });
});
