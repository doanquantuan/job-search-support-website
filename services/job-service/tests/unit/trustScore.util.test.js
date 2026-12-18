import { describe, test, expect } from '@jest/globals';
import { calculateReportWeight } from '../../src/utils/trustScore.util.js';

describe('trustScore.util - Unit Tests', () => {
  test('tính điểm mặc định cho lý do OTHER không có mô tả', () => {
    expect(calculateReportWeight({ reason: 'OTHER', description: '' })).toBe(0.8);
  });

  test('cộng điểm theo mức độ nghiêm trọng của lý do và độ dài mô tả', () => {
    const longDesc = 'a'.repeat(120);
    expect(calculateReportWeight({ reason: 'FRAUD', description: longDesc })).toBe(1.9);
    expect(calculateReportWeight({ reason: 'FAKE_INFORMATION', description: 'a'.repeat(40) })).toBe(1.5);
    expect(calculateReportWeight({ reason: 'INAPPROPRIATE_CONTENT', description: 'ngắn' })).toBe(1.3);
    expect(calculateReportWeight({ reason: 'DUPLICATE', description: 'ngắn' })).toBe(1.1);
  });

  test('áp dụng trần cộng/trừ theo lịch sử báo cáo và lượt xem', () => {
    const high = calculateReportWeight({
      reason: 'FRAUD',
      description: 'a'.repeat(120),
      resolvedReports: 10,
      rejectedReports: 0,
      totalViews: 20,
    });
    expect(high).toBe(2.9);

    const low = calculateReportWeight({
      reason: 'OTHER',
      description: '',
      resolvedReports: 0,
      rejectedReports: 10,
      totalViews: 0,
    });
    expect(low).toBe(0.2);
  });
});
