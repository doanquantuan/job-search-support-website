import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import { TEST_IDS, createMockReqResNext } from '../helpers/testUtils.js';

const mockApplicationService = {
  applyJob: jest.fn(),
  getMyApplications: jest.fn(),
  checkAppliedStatus: jest.fn(),
  getApplicationDetail: jest.fn(),
  withdrawApplication: jest.fn(),
  remindRecruiter: jest.fn(),
  getJobApplications: jest.fn(),
  getAllRecruiterApplications: jest.fn(),
  updateApplicationStatus: jest.fn(),
};

const mockAnalyticsService = {
  getRecruiterAnalytics: jest.fn(),
};

jest.unstable_mockModule('../../src/services/application.service.js', () => ({
  default: mockApplicationService,
}));

jest.unstable_mockModule('../../src/services/analytics.service.js', () => ({
  default: mockAnalyticsService,
}));

const { default: applicationController } = await import('../../src/controllers/application.controller.js');
const { default: analyticsController } = await import('../../src/controllers/analytics.controller.js');

const { SEEKER_ID, RECRUITER_ID, ADMIN_ID, JOB_ID, APP_ID } = TEST_IDS;

describe('ApplicationController & AnalyticsController - Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('UT-CTRL-01: ApplicationController chuyển đúng tham số tới service và trả JSON thành công cho mọi action', async () => {
    const cases = [
      {
        controllerMethod: 'applyJob',
        serviceMethod: 'applyJob',
        reqOverrides: { user: { userId: SEEKER_ID }, body: { jobId: JOB_ID } },
        expectedStatus: 201,
        expectedArgs: [SEEKER_ID, { jobId: JOB_ID }],
        serviceResult: { applicationId: APP_ID },
      },
      {
        controllerMethod: 'getMyApplications',
        serviceMethod: 'getMyApplications',
        reqOverrides: { user: { userId: SEEKER_ID }, query: { page: '1' } },
        expectedStatus: 200,
        expectedArgs: [SEEKER_ID, { page: '1' }],
        serviceResult: { data: [] },
      },
      {
        controllerMethod: 'checkAppliedStatus',
        serviceMethod: 'checkAppliedStatus',
        reqOverrides: { user: { id: SEEKER_ID }, params: { jobId: JOB_ID } },
        expectedStatus: 200,
        expectedArgs: [SEEKER_ID, JOB_ID],
        serviceResult: { hasApplied: true },
      },
      {
        controllerMethod: 'checkAppliedStatusInternal',
        serviceMethod: 'checkAppliedStatus',
        reqOverrides: { params: { jobId: JOB_ID, jobSeekerId: SEEKER_ID } },
        expectedStatus: 200,
        expectedArgs: [SEEKER_ID, JOB_ID],
        serviceResult: { hasApplied: false },
      },
      {
        controllerMethod: 'getApplicationDetail',
        serviceMethod: 'getApplicationDetail',
        reqOverrides: { user: { id: SEEKER_ID, role: 'JOB_SEEKER' }, params: { id: APP_ID } },
        expectedStatus: 200,
        expectedArgs: [APP_ID, { id: SEEKER_ID, role: 'JOB_SEEKER' }],
        serviceResult: { applicationId: APP_ID },
      },
      {
        controllerMethod: 'withdrawApplication',
        serviceMethod: 'withdrawApplication',
        reqOverrides: { user: { userId: SEEKER_ID }, params: { id: APP_ID }, body: { note: 'Hủy' } },
        expectedStatus: 200,
        expectedArgs: [SEEKER_ID, APP_ID, 'Hủy'],
        serviceResult: { applicationStatus: 'WITHDRAWN' },
      },
      {
        controllerMethod: 'remindRecruiter',
        serviceMethod: 'remindRecruiter',
        reqOverrides: { user: { userId: SEEKER_ID }, params: { id: APP_ID } },
        expectedStatus: 200,
        expectedArgs: [SEEKER_ID, APP_ID],
        serviceResult: { reminderCount: 1 },
      },
      {
        controllerMethod: 'getJobApplications',
        serviceMethod: 'getJobApplications',
        reqOverrides: { user: { id: RECRUITER_ID }, params: { jobId: JOB_ID }, query: { status: 'APPLIED' } },
        expectedStatus: 200,
        expectedArgs: [RECRUITER_ID, JOB_ID, { status: 'APPLIED' }],
        serviceResult: { data: [] },
      },
      {
        controllerMethod: 'getAllRecruiterApplications',
        serviceMethod: 'getAllRecruiterApplications',
        reqOverrides: { user: { id: ADMIN_ID, role: 'ADMIN' }, query: { page: '2' } },
        expectedStatus: 200,
        expectedArgs: [ADMIN_ID, { page: '2' }, true],
        serviceResult: { data: [] },
      },
      {
        controllerMethod: 'updateApplicationStatus',
        serviceMethod: 'updateApplicationStatus',
        reqOverrides: { user: { id: RECRUITER_ID }, params: { id: APP_ID }, body: { status: 'HIRED' } },
        expectedStatus: 200,
        expectedArgs: [RECRUITER_ID, APP_ID, { status: 'HIRED' }],
        serviceResult: { applicationStatus: 'HIRED' },
      },
    ];

    for (const c of cases) {
      mockApplicationService[c.serviceMethod].mockReset();
      mockApplicationService[c.serviceMethod].mockResolvedValue(c.serviceResult);

      const { req, res, next } = createMockReqResNext(c.reqOverrides);
      await applicationController[c.controllerMethod](req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(c.expectedStatus);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'success',
          data: c.serviceResult,
        })
      );
      expect(mockApplicationService[c.serviceMethod]).toHaveBeenCalledWith(...c.expectedArgs);
    }
  });

  test('UT-CTRL-02: ApplicationController chuyển tiếp mọi lỗi từ service sang next(error)', async () => {
    const methods = [
      ['applyJob', 'applyJob', { body: null }],
      ['getMyApplications', 'getMyApplications', {}],
      ['checkAppliedStatus', 'checkAppliedStatus', { params: { jobId: JOB_ID } }],
      ['checkAppliedStatusInternal', 'checkAppliedStatus', { params: { jobId: JOB_ID, jobSeekerId: SEEKER_ID } }],
      ['getApplicationDetail', 'getApplicationDetail', { params: { id: APP_ID } }],
      ['withdrawApplication', 'withdrawApplication', { params: { id: APP_ID }, body: null }],
      ['remindRecruiter', 'remindRecruiter', { params: { id: APP_ID } }],
      ['getJobApplications', 'getJobApplications', { params: { jobId: JOB_ID } }],
      ['getAllRecruiterApplications', 'getAllRecruiterApplications', {}],
      ['updateApplicationStatus', 'updateApplicationStatus', { params: { id: APP_ID }, body: null }],
    ];

    for (const [ctrlMethod, svcMethod, reqOverrides] of methods) {
      const boom = new Error(`fail-${ctrlMethod}`);
      mockApplicationService[svcMethod].mockRejectedValueOnce(boom);

      const { req, res, next } = createMockReqResNext(reqOverrides);
      await applicationController[ctrlMethod](req, res, next);
      expect(next).toHaveBeenCalledWith(boom);
    }
  });

  test('UT-CTRL-03: AnalyticsController gọi analyticsService với giá trị mặc định, role ADMIN và xử lý lỗi', async () => {
    mockAnalyticsService.getRecruiterAnalytics.mockResolvedValueOnce({
      timeRange: '7d',
      kpis: { applications: 3 },
    });

    const { req, res, next } = createMockReqResNext({
      user: { id: ADMIN_ID, role: 'ADMIN' },
      query: {},
    });
    await analyticsController.getRecruiterAnalytics(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(mockAnalyticsService.getRecruiterAnalytics).toHaveBeenCalledWith(ADMIN_ID, {
      timeRange: '7d',
      jobId: null,
      isAdmin: true,
    });

    const err = new Error('Analytics failure');
    mockAnalyticsService.getRecruiterAnalytics.mockRejectedValueOnce(err);
    const errCtx = createMockReqResNext({
      user: { userId: RECRUITER_ID, role: 'RECRUITER' },
      query: { timeRange: '30d', jobId: JOB_ID },
    });
    await analyticsController.getRecruiterAnalytics(errCtx.req, errCtx.res, errCtx.next);
    expect(errCtx.next).toHaveBeenCalledWith(err);
  });
});
