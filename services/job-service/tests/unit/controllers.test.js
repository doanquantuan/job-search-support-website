import { describe, test, expect, jest, beforeAll, beforeEach } from '@jest/globals';

const mockSavedJobService = {
  saveJob: jest.fn(),
  unsaveJob: jest.fn(),
  getSavedJobs: jest.fn(),
  checkIsJobSaved: jest.fn(),
  checkBatchSaved: jest.fn(),
  getSavedCountByJob: jest.fn(),
};

const mockJobReportService = {
  createReport: jest.fn(),
  getReports: jest.fn(),
  getMyReports: jest.fn(),
  getReportById: jest.fn(),
  updateReportStatus: jest.fn(),
  deleteReport: jest.fn(),
};

jest.unstable_mockModule('../../src/services/savedJob.service.js', () => ({
  default: mockSavedJobService,
}));

jest.unstable_mockModule('../../src/services/jobReport.service.js', () => ({
  default: mockJobReportService,
}));

let savedJobController;
let jobReportController;

beforeAll(async () => {
  savedJobController = (await import('../../src/controllers/savedJob.controller.js')).default;
  jobReportController = (await import('../../src/controllers/jobReport.controller.js')).default;
});

beforeEach(() => {
  jest.clearAllMocks();
});

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('SavedJobController - Unit Tests', () => {
  test('saveJob trả về 201 và gọi service đúng tham số', async () => {
    mockSavedJobService.saveJob.mockResolvedValue({ jobId: 'j1' });
    const res = createMockRes();
    const next = jest.fn();

    await savedJobController.saveJob({ user: { id: 'u1' }, params: { jobId: 'j1' } }, res, next);

    expect(mockSavedJobService.saveJob).toHaveBeenCalledWith('u1', 'j1');
    expect(res.status).toHaveBeenCalledWith(201);
    expect(next).not.toHaveBeenCalled();
  });

  test('unsaveJob, getSavedJobs, checkIsJobSaved, checkBatchSaved, getSavedCount xử lý thành công', async () => {
    mockSavedJobService.unsaveJob.mockResolvedValue(true);
    mockSavedJobService.getSavedJobs.mockResolvedValue({ data: [] });
    mockSavedJobService.checkIsJobSaved.mockResolvedValue({ isSaved: true });
    mockSavedJobService.checkBatchSaved.mockResolvedValue({ j1: true });
    mockSavedJobService.getSavedCountByJob.mockResolvedValue({ jobId: 'j1', savedCount: 3 });

    const next = jest.fn();
    const res = createMockRes();

    await savedJobController.unsaveJob({ user: { id: 'u1' }, params: { jobId: 'j1' } }, res, next);
    await savedJobController.getSavedJobs({ user: { id: 'u1' }, query: { page: 1 } }, res, next);
    await savedJobController.checkIsJobSaved({ user: { id: 'u1' }, params: { jobId: 'j1' } }, res, next);
    await savedJobController.checkBatchSaved({ user: { id: 'u1' }, body: { jobIds: ['j1'] } }, res, next);
    await savedJobController.getSavedCount({ params: { jobId: 'j1' } }, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  test('chuyển lỗi sang next khi service throw', async () => {
    mockSavedJobService.saveJob.mockRejectedValue(new Error('DB error'));
    const next = jest.fn();
    await savedJobController.saveJob({ user: { id: 'u1' }, params: { jobId: 'j1' } }, createMockRes(), next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });
});

describe('JobReportController - Unit Tests', () => {
  test('createReport trả về 201 và gọi service đúng tham số', async () => {
    mockJobReportService.createReport.mockResolvedValue({ reportId: 'r1' });
    const res = createMockRes();
    const next = jest.fn();

    await jobReportController.createReport(
      { user: { id: 'u1' }, body: { jobId: 'j1', reason: 'FRAUD' } },
      res,
      next
    );

    expect(mockJobReportService.createReport).toHaveBeenCalledWith('u1', { jobId: 'j1', reason: 'FRAUD' });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(next).not.toHaveBeenCalled();
  });

  test('getReports, getMyReports, getReportById, updateReportStatus, deleteReport xử lý thành công', async () => {
    mockJobReportService.getReports.mockResolvedValue({ data: [] });
    mockJobReportService.getMyReports.mockResolvedValue({ data: [] });
    mockJobReportService.getReportById.mockResolvedValue({ reportId: 'r1' });
    mockJobReportService.updateReportStatus.mockResolvedValue({ reportId: 'r1', status: 'RESOLVED' });
    mockJobReportService.deleteReport.mockResolvedValue(true);

    const next = jest.fn();
    const res = createMockRes();

    await jobReportController.getReports({ query: {} }, res, next);
    await jobReportController.getMyReports({ user: { id: 'u1' }, query: {} }, res, next);
    await jobReportController.getReportById({ params: { reportId: 'r1' } }, res, next);
    await jobReportController.updateReportStatus(
      { user: { id: 'admin1' }, params: { reportId: 'r1' }, body: { status: 'RESOLVED' } },
      res,
      next
    );
    await jobReportController.deleteReport({ params: { reportId: 'r1' } }, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  test('chuyển lỗi sang next khi getReportById thất bại', async () => {
    mockJobReportService.getReportById.mockRejectedValue(new Error('Not found'));
    const next = jest.fn();
    await jobReportController.getReportById({ params: { reportId: 'missing' } }, createMockRes(), next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });
});
