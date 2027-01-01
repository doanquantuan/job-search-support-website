import { jest } from '@jest/globals';
import {
  validateJobIdParam,
  validateSearchJobsQuery,
  validateCreateJobPost,
  validateUpdateJobPost,
  validateUpdateJobStatus,
  validateReportIdParam,
  validateCreateReport,
  validateUpdateReportStatus,
  validateJobIdsArray,
} from '../../src/middlewares/validate.middleware.js';

describe('Validate Middleware Tests', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = {
      params: {},
      body: {},
      query: {},
    };
    res = {};
    next = jest.fn();
  });

  describe('validateJobIdParam', () => {
    it('should call next with error if jobId is missing', () => {
      validateJobIdParam(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('jobId không hợp lệ'),
        })
      );
    });

    it('should call next with error if jobId is not a valid UUID', () => {
      req.params.jobId = 'not-a-valid-uuid';
      validateJobIdParam(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('jobId không hợp lệ'),
        })
      );
    });

    it('should call next without error when jobId is valid UUID', () => {
      req.params.jobId = 'a1234567-b89c-4def-0123-456789abcdef';
      validateJobIdParam(req, res, next);
      expect(next).toHaveBeenCalledWith();
    });
  });

  describe('validateCreateJobPost', () => {
    const validBody = {
      companyId: 'a1234567-b89c-4def-0123-456789abcdef',
      title: 'Senior Node.js Developer',
      province: 'Hồ Chí Minh',
      address: '123 Đường ABC, Quận 1',
      description: 'Mô tả công việc...',
      requirements: 'Yêu cầu ứng viên...',
      benefits: 'Chế độ đãi ngộ...',
      workingHours: 'Thứ 2 - Thứ 6 (8h30 - 17h30)',
      salaryType: 'RANGE',
      salaryMin: 20000000,
      salaryMax: 40000000,
      experienceMin: 2,
      experienceMax: 5,
      jobLevel: 'SENIOR',
      educationLevel: 'UNIVERSITY',
      workMode: 'HYBRID',
      employmentType: 'FULL_TIME',
      specializationIds: ['b1234567-b89c-4def-0123-456789abcdef'],
    };

    it('should call next without error when data is valid', () => {
      req.body = { ...validBody };
      validateCreateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith();
    });

    it('accepts an early draft with just a title', () => {
      req.body = { title: 'Backend developer', status: 'DRAFT' };
      validateCreateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith();
      expect(req.body).toMatchObject({ address: '', description: '', status: 'DRAFT' });
    });

    it('should reject when companyId is invalid', () => {
      req.body = { ...validBody, companyId: 'invalid-id' };
      validateCreateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('companyId phải là UUID hợp lệ'),
        })
      );
    });

    it('should reject when a required field is empty', () => {
      req.body = { ...validBody, title: '   ' };
      validateCreateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('Tiêu đề tin tuyển dụng (title) là bắt buộc'),
        })
      );
    });

    it('should reject when salaryType is invalid', () => {
      req.body = { ...validBody, salaryType: 'UNKNOWN' };
      validateCreateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('salaryType không hợp lệ'),
        })
      );
    });

    it('should reject when salaryType is RANGE and salaryMin > salaryMax', () => {
      req.body = { ...validBody, salaryMin: 50000000, salaryMax: 30000000 };
      validateCreateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('salaryMin không được lớn hơn salaryMax'),
        })
      );
    });

    it('should reject when experienceMin > experienceMax', () => {
      req.body = { ...validBody, experienceMin: 5, experienceMax: 2 };
      validateCreateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('experienceMin không được lớn hơn experienceMax'),
        })
      );
    });

    it('should reject invalid specializationId format', () => {
      req.body = { ...validBody, specializationIds: ['not-a-uuid'] };
      validateCreateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('specializationId không hợp lệ'),
        })
      );
    });
  });

  describe('validateUpdateJobPost', () => {
    it('should pass on valid partial update data', () => {
      req.body = {
        title: 'Lead Engineer',
        salaryType: 'NEGOTIABLE',
        jobLevel: 'LEAD',
      };
      validateUpdateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith();
    });

    it('should reject if invalid enum is provided', () => {
      req.body = {
        jobLevel: 'CEO',
      };
      validateUpdateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('jobLevel không hợp lệ'),
        })
      );
    });

    it('should reject moderation statuses (BANNED / AUTO_HIDDEN) in recruiter update payload', () => {
      req.body = { status: 'BANNED' };
      validateUpdateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('status không hợp lệ'),
        })
      );
    });
  });

  describe('validateUpdateJobStatus', () => {
    it('should call next without error for valid statuses including BANNED and AUTO_HIDDEN', () => {
      for (const status of ['DRAFT', 'PUBLISHED', 'CLOSED', 'EXPIRED', 'AUTO_HIDDEN', 'BANNED']) {
        next.mockClear();
        req.body = { status };
        validateUpdateJobStatus(req, res, next);
        expect(next).toHaveBeenCalledWith();
      }
    });

    it('should reject empty status', () => {
      req.body = {};
      validateUpdateJobStatus(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('Trường status là bắt buộc'),
        })
      );
    });

    it('should reject invalid status value', () => {
      req.body = { status: 'ARCHIVED' };
      validateUpdateJobStatus(req, res, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: expect.stringContaining('status không hợp lệ'),
        })
      );
    });
  });

  describe('BVA & Decision Table - validateCreateJobPost', () => {
    const baseBody = {
      companyId: 'a1234567-b89c-4def-0123-456789abcdef',
      title: 'Backend Engineer',
      province: 'Hồ Chí Minh',
      address: 'Quận 1',
      description: 'Mô tả công việc',
      requirements: 'Yêu cầu ứng viên',
      benefits: 'Quyền lợi',
      salaryType: 'RANGE',
      salaryMin: 15000000,
      salaryMax: 25000000,
      jobLevel: 'MIDDLE',
      educationLevel: 'UNIVERSITY',
      workMode: 'HYBRID',
      employmentType: 'FULL_TIME',
    };

    const assertCreateJobValidation = (override, shouldPass) => {
      req.body = { ...baseBody, ...override };
      validateCreateJobPost(req, res, next);
      if (shouldPass) {
        expect(next).toHaveBeenCalledWith();
      } else {
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
      }
    };

    test.each([
      ['RANGE với salaryMin == salaryMax (biên bằng nhau)', { salaryType: 'RANGE', salaryMin: 20000000, salaryMax: 20000000 }, true],
      ['RANGE thiếu salaryMin', { salaryType: 'RANGE', salaryMin: undefined, salaryMax: 20000000 }, false],
      ['RANGE thiếu salaryMax', { salaryType: 'RANGE', salaryMin: 15000000, salaryMax: undefined }, false],
      ['RANGE với salaryMin > salaryMax', { salaryType: 'RANGE', salaryMin: 20000001, salaryMax: 20000000 }, false],
      ['NEGOTIABLE không cần salaryMin và salaryMax', { salaryType: 'NEGOTIABLE', salaryMin: undefined, salaryMax: undefined }, true],
      ['experienceMin = -1 (dưới biên)', { experienceMin: -1, experienceMax: 2 }, false],
      ['experienceMin = 0 (đúng biên dưới)', { experienceMin: 0, experienceMax: 0 }, true],
      ['vacancies = 0 (dưới biên)', { vacancies: 0 }, false],
      ['vacancies = 1 (đúng biên dưới)', { vacancies: 1 }, true],
    ])('Bảng quyết định & BVA tạo tin: %s', (_label, override, shouldPass) => {
      assertCreateJobValidation(override, shouldPass);
    });

    test.each([
      ['deadline sai định dạng', { deadline: 'not-a-date' }],
      ['salaryMin là chuỗi không phải số (NaN)', { salaryMin: 'abc' }],
      ['skills không phải mảng', { skills: 'Node.js' }],
      ['skills chứa phần tử không phải chuỗi', { skills: ['Node.js', 123] }],
      ['specializationIds không phải mảng', { specializationIds: 'a1234567-b89c-4def-0123-456789abcdef' }],
    ])('Error Guessing cho input dị biệt: %s', (_label, override) => {
      req.body = { ...baseBody, ...override };
      validateCreateJobPost(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    });
  });

  describe('BVA - validateSearchJobsQuery', () => {
    test.each([
      ['page = 0 (dưới biên)', { page: '0' }, false],
      ['page = 1 (đúng biên)', { page: '1' }, true],
      ['limit = 0 (dưới biên)', { limit: '0' }, false],
      ['limit = 1 (đúng biên)', { limit: '1' }, true],
      ['experienceMin = -1 (dưới biên)', { experienceMin: '-1' }, false],
      ['experienceMin = 0 (đúng biên)', { experienceMin: '0', experienceMax: '0' }, true],
      ['minSalary == maxSalary (biên bằng nhau)', { minSalary: '15000000', maxSalary: '15000000' }, true],
      ['minSalary > maxSalary', { minSalary: '15000001', maxSalary: '15000000' }, false],
    ])('%s', (_label, query, shouldPass) => {
      req.query = query;
      validateSearchJobsQuery(req, res, next);
      if (shouldPass) {
        expect(next).toHaveBeenCalledWith();
      } else {
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
      }
    });
  });

  describe('BVA & Error Guessing - validateJobIdsArray', () => {
    const validUuid = 'a1234567-b89c-4def-0123-456789abcdef';

    it('từ chối mảng rỗng (biên 0)', () => {
      req.body = { jobIds: [] };
      validateJobIdsArray(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    });

    it('chấp nhận đúng biên dưới (1 phần tử) và biên trên (100 phần tử)', () => {
      req.body = { jobIds: [validUuid] };
      validateJobIdsArray(req, res, next);
      expect(next).toHaveBeenCalledWith();

      next.mockClear();
      req.body = { jobIds: Array.from({ length: 100 }, () => validUuid) };
      validateJobIdsArray(req, res, next);
      expect(next).toHaveBeenCalledWith();
    });

    it('từ chối vượt biên trên (101 phần tử) hoặc chứa UUID sai định dạng', () => {
      req.body = { jobIds: Array.from({ length: 101 }, () => validUuid) };
      validateJobIdsArray(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));

      next.mockClear();
      req.body = { jobIds: [validUuid, 'bad-uuid'] };
      validateJobIdsArray(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    });
  });

  describe('EP & Error Guessing (XSS) - Report Validators', () => {
    const validUuid = 'a1234567-b89c-4def-0123-456789abcdef';

    it('validateReportIdParam kiểm tra phân vùng UUID hợp lệ và không hợp lệ', () => {
      req.params = { reportId: validUuid };
      validateReportIdParam(req, res, next);
      expect(next).toHaveBeenCalledWith();

      next.mockClear();
      req.params = { reportId: 'invalid-report-id' };
      validateReportIdParam(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    });

    it('validateCreateReport từ chối reason ngoài tập hợp lệ và description sai kiểu', () => {
      req.body = { jobId: validUuid, reason: 'SPAM' };
      validateCreateReport(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));

      next.mockClear();
      req.body = { jobId: validUuid, reason: 'FRAUD', description: 12345 };
      validateCreateReport(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    });

    it('validateCreateReport làm sạch payload XSS trong description', () => {
      req.body = {
        jobId: validUuid,
        reason: 'FRAUD',
        description: '  <script>alert("xss")</script>Lừa đảo  ',
      };
      validateCreateReport(req, res, next);
      expect(next).toHaveBeenCalledWith();
      expect(req.body.description).not.toContain('<script>');
      expect(req.body.description).toContain('&lt;script&gt;');
      expect(req.body.description).toContain('Lừa đảo');
    });

    it('validateUpdateReportStatus kiểm tra tập trạng thái hợp lệ và kiểu adminNote', () => {
      req.body = { status: 'RESOLVED', adminNote: 'Đã xác minh' };
      validateUpdateReportStatus(req, res, next);
      expect(next).toHaveBeenCalledWith();

      next.mockClear();
      req.body = { status: 'CLOSED' };
      validateUpdateReportStatus(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));

      next.mockClear();
      req.body = { status: 'REJECTED', adminNote: { text: 'obj' } };
      validateUpdateReportStatus(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    });
  });
});

