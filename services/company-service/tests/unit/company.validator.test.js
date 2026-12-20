import {
  getPublicCompaniesQuerySchema,
  getAdminCompaniesQuerySchema,
  suggestCompaniesQuerySchema,
} from '../../src/validators/company.validator.js';

describe('Company Validators Unit Tests', () => {
  describe('getPublicCompaniesQuerySchema', () => {
    it('phân tích CSV và mảng cho industries/sizes, khử trùng lặp và điền mặc định', () => {
      const fromCsv = getPublicCompaniesQuerySchema.parse({
        industries: 'fintech_company, ai_data_company, fintech_company',
        sizes: 'SIZE_1_50,SIZE_51_200,SIZE_1_50',
        sortBy: 'jobs',
      });

      expect(fromCsv.page).toBe(1);
      expect(fromCsv.limit).toBe(10);
      expect(fromCsv.industries).toEqual(['fintech_company', 'ai_data_company']);
      expect(fromCsv.sizes).toEqual(['SIZE_1_50', 'SIZE_51_200']);
      expect(fromCsv.sortBy).toBe('jobs');

      const fromArray = getPublicCompaniesQuerySchema.parse({
        industries: ['game_company', 'telecom_company'],
        sizes: ['SIZE_201_500'],
      });
      expect(fromArray.industries).toEqual(['game_company', 'telecom_company']);
      expect(fromArray.sizes).toEqual(['SIZE_201_500']);
    });

    it('loại bỏ verificationStatus ở schema public (chống lộ công ty chưa duyệt)', () => {
      const parsed = getPublicCompaniesQuerySchema.parse({
        verificationStatus: 'ALL',
        search: 'fpt',
      });
      expect(parsed.verificationStatus).toBeUndefined();
      expect(parsed.search).toBe('fpt');
    });

    it('từ chối khi industries > 10 phần tử, sizes không hợp lệ, limit > 100 hoặc sortBy sai', () => {
      expect(() =>
        getPublicCompaniesQuerySchema.parse({
          industries: Array.from({ length: 11 }, (_, i) => `ind_${i}`),
        })
      ).toThrow();

      expect(() =>
        getPublicCompaniesQuerySchema.parse({ sizes: 'SIZE_INVALID' })
      ).toThrow();

      expect(() =>
        getPublicCompaniesQuerySchema.parse({ limit: 101 })
      ).toThrow();

      expect(() =>
        getPublicCompaniesQuerySchema.parse({ page: 0 })
      ).toThrow();

      expect(() =>
        getPublicCompaniesQuerySchema.parse({ sortBy: 'invalid_sort' })
      ).toThrow();
    });
  });

  describe('getAdminCompaniesQuerySchema', () => {
    it('mặc định verificationStatus=ALL và chấp nhận các trạng thái thẩm định', () => {
      const def = getAdminCompaniesQuerySchema.parse({});
      expect(def.verificationStatus).toBe('ALL');

      const pending = getAdminCompaniesQuerySchema.parse({
        verificationStatus: 'PENDING',
        page: 2,
        limit: 20,
      });
      expect(pending.verificationStatus).toBe('PENDING');
      expect(pending.page).toBe(2);
      expect(pending.limit).toBe(20);
    });
  });

  describe('suggestCompaniesQuerySchema', () => {
    it('yêu cầu q không rỗng và giới hạn limit tối đa 10', () => {
      const valid = suggestCompaniesQuerySchema.parse({ q: ' fpt ' });
      expect(valid).toEqual({ q: 'fpt', limit: 5 });

      expect(() => suggestCompaniesQuerySchema.parse({})).toThrow();
      expect(() => suggestCompaniesQuerySchema.parse({ q: '   ' })).toThrow();
      expect(() => suggestCompaniesQuerySchema.parse({ q: 'fpt', limit: 50 })).toThrow();
    });
  });
});
