import { describe, test, expect } from '@jest/globals';
import { parseSearchQuery } from '../../src/search/queryParser.js';

describe('queryParser - Unit Tests', () => {
  test('trả về rỗng khi đầu vào rỗng hoặc không phải chuỗi', () => {
    expect(parseSearchQuery('')).toEqual({
      cleanKeyword: '',
      extractedFilters: {},
      entities: {},
    });
    expect(parseSearchQuery(null)).toEqual({
      cleanKeyword: '',
      extractedFilters: {},
      entities: {},
    });
  });

  test('trích xuất tỉnh thành, cấp bậc, hình thức làm việc và loại hợp đồng', () => {
    const res = parseSearchQuery('Senior Backend NodeJS remote full-time Hà Nội');
    expect(res.extractedFilters).toMatchObject({
      province: 'Hà Nội',
      jobLevel: 'SENIOR',
      workMode: 'REMOTE',
      employmentType: 'FULL_TIME',
    });
    expect(res.cleanKeyword.toLowerCase()).toContain('backend');
    expect(res.cleanKeyword.toLowerCase()).toContain('nodejs');
  });

  test('trích xuất khoảng lương dạng range và min/max', () => {
    const rangeRes = parseSearchQuery('ReactJS lương 15-25 triệu TP.HCM');
    expect(rangeRes.extractedFilters).toMatchObject({
      province: 'Hồ Chí Minh',
      salaryType: 'RANGE',
      minSalary: 15000000,
      maxSalary: 25000000,
    });

    const minRes = parseSearchQuery('Java trên 20 triệu Đà Nẵng');
    expect(minRes.extractedFilters).toMatchObject({
      province: 'Đà Nẵng',
      salaryType: 'RANGE',
      minSalary: 20000000,
    });
  });

  test('trích xuất số năm kinh nghiệm', () => {
    const res = parseSearchQuery('Frontend 2-4 năm kinh nghiệm hybrid');
    expect(res.extractedFilters.workMode).toBe('HYBRID');
    expect(res.extractedFilters.experienceMin).toBe(2);
    expect(res.extractedFilters.experienceMax).toBe(4);
  });
});
