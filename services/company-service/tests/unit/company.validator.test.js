import { jest } from '@jest/globals';
import {
  getPublicCompaniesQuerySchema,
  getAdminCompaniesQuerySchema,
  suggestCompaniesQuerySchema,
  updateCompanyProfileSchema,
} from '../../src/validators/company.validator.js';
import { validate, validateQuery } from '../../src/middlewares/validate.middleware.js';
import { BadRequestError } from '#shared/utils/errors.util.js';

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

  describe('updateCompanyProfileSchema', () => {
    it('chuẩn hóa foundedYear, founded và retainedEnvironments qua nhiều định dạng', () => {
      const parsed = updateCompanyProfileSchema.parse({
        companyName: 'FPT Software',
        foundedYear: '2010',
        founded: '',
        retainedEnvironments: '["environments/a.webp"]',
        website: '',
      });
      expect(parsed.foundedYear).toBe(2010);
      expect(parsed.founded).toBeNull();
      expect(parsed.retainedEnvironments).toEqual(['environments/a.webp']);

      const withNulls = updateCompanyProfileSchema.parse({
        foundedYear: null,
        founded: '2015',
        retainedEnvironments: ['environments/b.webp'],
      });
      expect(withNulls.foundedYear).toBeNull();
      expect(withNulls.founded).toBe(2015);
      expect(withNulls.retainedEnvironments).toEqual(['environments/b.webp']);

      expect(updateCompanyProfileSchema.safeParse({ retainedEnvironments: '' }).success).toBe(false);
      expect(updateCompanyProfileSchema.safeParse({ foundedYear: 'abc' }).success).toBe(false);
      expect(updateCompanyProfileSchema.safeParse({ founded: 'abc' }).success).toBe(false);
      expect(updateCompanyProfileSchema.safeParse({ retainedEnvironments: 'not-json' }).success).toBe(false);
      expect(updateCompanyProfileSchema.safeParse({ retainedEnvironments: '{"a":1}' }).success).toBe(false);
      expect(updateCompanyProfileSchema.safeParse({ retainedEnvironments: 123 }).success).toBe(false);
    });
  });

  describe('validate & validateQuery middlewares', () => {
    it('parse location JSON/object, chuyển lỗi Zod thành BadRequestError và forward lỗi lạ', () => {
      const mw = validate(updateCompanyProfileSchema);

      const reqJsonLoc = { body: { location: JSON.stringify({ province: 'Hà Nội', address: 'Cầu Giấy' }) } };
      const next1 = jest.fn();
      mw(reqJsonLoc, {}, next1);
      expect(reqJsonLoc.validatedBody.province).toBe('Hà Nội');
      expect(next1).toHaveBeenCalledWith();

      const reqBadJsonLoc = { body: { location: '{invalid-json', companyName: 'Valid Co' } };
      const next2 = jest.fn();
      mw(reqBadJsonLoc, {}, next2);
      expect(next2).toHaveBeenCalledWith();

      const reqObjLoc = { body: { location: { province: 'Đà Nẵng' } } };
      const next3 = jest.fn();
      mw(reqObjLoc, {}, next3);
      expect(reqObjLoc.validatedBody.province).toBe('Đà Nẵng');

      const nextZodErr = jest.fn();
      mw({ body: { email: 'not-an-email' } }, {}, nextZodErr);
      expect(nextZodErr.mock.calls[0][0]).toBeInstanceOf(BadRequestError);

      const badSchema = { parse: () => { throw new Error('boom'); } };
      const nextGeneric = jest.fn();
      validate(badSchema)({ body: {} }, {}, nextGeneric);
      expect(nextGeneric.mock.calls[0][0].message).toBe('boom');

      const nextQueryGeneric = jest.fn();
      validateQuery(badSchema)({ query: {} }, {}, nextQueryGeneric);
      expect(nextQueryGeneric.mock.calls[0][0].message).toBe('boom');
    });
  });
});
