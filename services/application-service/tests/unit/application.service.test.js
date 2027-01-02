import { describe, test, expect, jest, beforeEach, afterEach } from '@jest/globals';
import {
  TEST_IDS,
  createMockApplication,
  createMockCandidate,
  createMockJobPost,
  createMockHistory,
} from '../helpers/testUtils.js';

const mockApplicationRepository = {
  findApplicationBySeekerAndJob: jest.fn(),
  createApplication: jest.fn(),
  reapplyApplication: jest.fn(),
  findApplicationsByJobSeeker: jest.fn(),
  findApplicationById: jest.fn(),
  updateApplicationStatus: jest.fn(),
  withdrawApplication: jest.fn(),
  findApplicationsByJobId: jest.fn(),
  findApplicationsByRecruiter: jest.fn(),
  updateApplicationReminder: jest.fn(),
};

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  jobPost: {
    findUnique: jest.fn(),
  },
};

const mockPublish = jest.fn().mockResolvedValue(true);

const mockCompanyClient = {
  getCompanyIdByRecruiter: jest.fn(),
  getCompaniesBatch: jest.fn(),
  getCompanyById: jest.fn(),
};

const mockJobClient = {
  getJobById: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/application.repository.js', () => ({
  default: mockApplicationRepository,
}));

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: mockPrisma,
}));

jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({
  publish: mockPublish,
}));

jest.unstable_mockModule('../../src/rabbitmq/companyClient.js', () => ({
  default: mockCompanyClient,
}));

jest.unstable_mockModule('../../src/rabbitmq/jobClient.js', () => ({
  default: mockJobClient,
}));

const { default: applicationService } = await import('../../src/services/application.service.js');

const {
  SEEKER_ID,
  OTHER_SEEKER_ID,
  RECRUITER_ID,
  OTHER_RECRUITER_ID,
  ADMIN_ID,
  COMPANY_ID,
  OTHER_COMPANY_ID,
  JOB_ID,
  CV_ID,
  APP_ID,
} = TEST_IDS;

describe('ApplicationService - Unit Tests', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalRabbitUrl = process.env.RABBITMQ_URL;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPublish.mockResolvedValue(true);
    process.env.NODE_ENV = 'test';
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env.NODE_ENV = originalNodeEnv;
    if (originalRabbitUrl === undefined) {
      delete process.env.RABBITMQ_URL;
    } else {
      process.env.RABBITMQ_URL = originalRabbitUrl;
    }
  });

  test('UT-SVC-01: _formatHistoryNote lọc bỏ khối [Nội bộ] cho ứng viên và ghép ghi chú đầy đủ cho nhà tuyển dụng', () => {
    const schedule = 'Lịch hẹn phỏng vấn - Thời gian: 10:00';
    const legacyNote = `${schedule}\r\n  [Nội bộ] Điểm kỹ thuật 9/10\nĐề xuất offer`;

    expect(
      applicationService._formatHistoryNote({ note: legacyNote, internalNote: 'Ẩn' }, true)
    ).toBe(schedule);
    expect(
      applicationService._formatHistoryNote({ note: '[Nội bộ] Chỉ HR xem' }, true)
    ).toBeNull();
    expect(
      applicationService._formatHistoryNote({ note: schedule, internalNote: 'Đạt vòng CV' }, false)
    ).toBe(`${schedule}\n[Nội bộ] Đạt vòng CV`);
    expect(
      applicationService._formatHistoryNote({ note: null, internalNote: 'Ghi chú riêng' }, false)
    ).toBe('[Nội bộ] Ghi chú riêng');
    expect(applicationService._formatHistoryNote(null, false)).toBeNull();
  });

  test('UT-SVC-02: _formatApplicationResponse trả null nếu rỗng, tự tạo lịch sử khởi tạo APPLIED và fallback tên ứng viên', () => {
    expect(applicationService._formatApplicationResponse(null)).toBeNull();

    const formatted = applicationService._formatApplicationResponse({
      applicationId: APP_ID,
      jobSeekerId: SEEKER_ID,
      jobId: JOB_ID,
      applicationStatus: 'APPLIED',
      appliedAt: new Date('2026-12-20T09:00:00.000Z'),
      jobSeeker: { user: { email: 'backend.dev@example.com' } },
      statusHistories: [],
    });

    expect(formatted.id).toBe(APP_ID);
    expect(formatted.candidateName).toBe('backend.dev');
    expect(formatted.jobTitle).toBe('Tin tuyển dụng');
    expect(formatted.statusHistories).toHaveLength(1);
    expect(formatted.statusHistories[0].status).toBe('APPLIED');
    expect(formatted.lastNote).toBe('Ứng viên nộp hồ sơ ứng tuyển');

    const fallbackName = applicationService._formatApplicationResponse({
      applicationId: APP_ID,
      applicationStatus: 'APPLIED',
      statusHistories: [],
    });
    expect(fallbackName.candidateName).toBe('Ứng viên');
  });

  test('UT-SVC-03: applyJob báo lỗi 400 khi thiếu jobSeekerId hoặc jobId', async () => {
    await expect(applicationService.applyJob(null, { jobId: JOB_ID })).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/ID ứng viên không hợp lệ/i),
    });

    await expect(applicationService.applyJob(SEEKER_ID, {})).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/ID tin tuyển dụng không được để trống/i),
    });
  });

  test('UT-SVC-04: applyJob báo lỗi 409 khi đơn đang hoạt động và cho phép nộp lại nếu đơn trước đó đã rút (WITHDRAWN)', async () => {
    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValueOnce({
      applicationId: APP_ID,
      applicationStatus: 'APPLIED',
    });

    await expect(applicationService.applyJob(SEEKER_ID, { jobId: JOB_ID })).rejects.toMatchObject({
      statusCode: 409,
      message: expect.stringMatching(/Bạn đã nộp đơn ứng tuyển cho công việc này rồi/i),
    });

    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValueOnce({
      applicationId: APP_ID,
      applicationStatus: 'WITHDRAWN',
    });
    mockApplicationRepository.reapplyApplication.mockImplementation(async (id, data) => ({
      applicationId: id,
      ...data,
      applicationStatus: 'APPLIED',
      appliedAt: new Date(),
    }));

    const reapplied = await applicationService.applyJob(SEEKER_ID, {
      jobId: JOB_ID,
      cvId: CV_ID,
      cvUrl: 'https://r2.example.com/cv-v2.pdf',
      cvTitle: 'CV v2',
      coverLetter: '  Nộp lại hồ sơ  ',
    });

    expect(mockApplicationRepository.createApplication).not.toHaveBeenCalled();
    expect(mockApplicationRepository.reapplyApplication).toHaveBeenCalledWith(
      APP_ID,
      expect.objectContaining({
        jobSeekerId: SEEKER_ID,
        jobId: JOB_ID,
        cvUrl: 'https://r2.example.com/cv-v2.pdf',
        coverLetter: 'Nộp lại hồ sơ',
      })
    );
    expect(reapplied.applicationStatus).toBe('APPLIED');
  });

  test('UT-SVC-05: applyJob tạo đơn thành công với CV snapshot và trim coverLetter', async () => {
    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValue(null);
    mockApplicationRepository.createApplication.mockImplementation(async (data) => ({
      applicationId: APP_ID,
      ...data,
      applicationStatus: 'APPLIED',
      appliedAt: new Date(),
    }));

    const res = await applicationService.applyJob(SEEKER_ID, {
      jobId: JOB_ID,
      cvId: CV_ID,
      cvUrl: 'https://r2.example.com/cv.pdf',
      cvTitle: 'CV Backend Developer',
      coverLetter: '  Tôi rất quan tâm đến vị trí này  ',
      jobTitle: 'Backend Developer',
    });

    expect(res.applicationId).toBe(APP_ID);
    expect(mockApplicationRepository.createApplication).toHaveBeenCalledWith(
      expect.objectContaining({
        coverLetter: 'Tôi rất quan tâm đến vị trí này',
      })
    );
    expect(res.cvUrl).toBe('https://r2.example.com/cv.pdf');
    expect(res.applicationStatus).toBe('APPLIED');
  });

  test('UT-SVC-06: applyJob chặn tin DRAFT hoặc CLOSED khi kiểm tra qua jobClient ở môi trường non-test', async () => {
    process.env.NODE_ENV = 'production';
    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValue(null);

    mockJobClient.getJobById.mockResolvedValueOnce({ jobId: JOB_ID, status: 'DRAFT' });
    await expect(applicationService.applyJob(SEEKER_ID, { jobId: JOB_ID })).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/bản nháp/i),
    });

    mockJobClient.getJobById.mockResolvedValueOnce({ jobId: JOB_ID, status: 'CLOSED' });
    await expect(applicationService.applyJob(SEEKER_ID, { jobId: JOB_ID })).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/đã đóng hoặc không còn nhận hồ sơ/i),
    });
  });

  test('UT-SVC-07: applyJob tự đồng bộ recruiterId/companyId/jobTitle từ jobClient và xử lý khi jobClient lỗi ở non-test', async () => {
    process.env.NODE_ENV = 'production';
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});

    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValue(null);
    mockApplicationRepository.createApplication.mockImplementation(async (data) => ({
      applicationId: APP_ID,
      ...data,
      applicationStatus: 'APPLIED',
      appliedAt: new Date(),
      jobPost: { recruiterId: data.recruiterId, title: data.jobTitle },
    }));
    mockJobClient.getJobById.mockResolvedValueOnce({
      jobId: JOB_ID,
      status: 'PUBLISHED',
      userId: RECRUITER_ID,
      companyId: COMPANY_ID,
      title: 'Synced Node.js Role',
    });
    mockPrisma.user.findUnique.mockResolvedValue({
      fullName: 'Nguyễn Minh Quân',
      email: 'quan@example.com',
    });

    const res = await applicationService.applyJob(SEEKER_ID, { jobId: JOB_ID });
    expect(res.applicationId).toBe(APP_ID);
    expect(mockApplicationRepository.createApplication).toHaveBeenCalledWith(
      expect.objectContaining({
        recruiterId: RECRUITER_ID,
        companyId: COMPANY_ID,
        jobTitle: 'Synced Node.js Role',
      })
    );
    expect(mockPublish).toHaveBeenCalled();

    // Nếu jobClient ném lỗi mạng không phải BadRequestError thì vẫn tiếp tục nộp đơn
    mockJobClient.getJobById.mockRejectedValueOnce(new Error('RPC unavailable'));
    const res2 = await applicationService.applyJob(SEEKER_ID, {
      jobId: JOB_ID,
      jobTitle: 'Fallback Title',
    });
    expect(res2.applicationId).toBe(APP_ID);
  });

  test('UT-SVC-08: _enrichCompanyInfo bổ sung companyName/logo theo batch và bỏ qua khi không có companyId', async () => {
    expect(await applicationService._enrichCompanyInfo([])).toEqual([]);

    mockCompanyClient.getCompaniesBatch.mockResolvedValue([
      { companyId: COMPANY_ID, companyName: 'TechNova', logo: 'https://cdn/logo.png' },
    ]);

    const withoutCompany = [{ applicationId: APP_ID, jobPost: { jobId: JOB_ID } }];
    expect(await applicationService._enrichCompanyInfo(withoutCompany)).toEqual(withoutCompany);
    expect(mockCompanyClient.getCompaniesBatch).not.toHaveBeenCalled();

    const enriched = await applicationService._enrichCompanyInfo([
      { applicationId: APP_ID, jobPost: { companyId: COMPANY_ID } },
      { applicationId: 'app-2', jobPost: { companyId: OTHER_COMPANY_ID } },
      { applicationId: 'app-3', jobPost: { companyId: COMPANY_ID } },
    ]);

    expect(mockCompanyClient.getCompaniesBatch).toHaveBeenCalledWith([COMPANY_ID, OTHER_COMPANY_ID]);
    expect(enriched[0].companyName).toBe('TechNova');
    expect(enriched[0].companyLogo).toBe('https://cdn/logo.png');
    expect(enriched[1].companyName).toBeNull();
    expect(enriched[1].company).toEqual({ companyId: OTHER_COMPANY_ID });
  });

  test('UT-SVC-09: checkAppliedStatus xử lý thiếu ID, chưa nộp, đã rút (WITHDRAWN) và đang ứng tuyển', async () => {
    expect(await applicationService.checkAppliedStatus(null, JOB_ID)).toEqual({ hasApplied: false });
    expect(await applicationService.checkAppliedStatus(SEEKER_ID, null)).toEqual({ hasApplied: false });

    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValueOnce(null);
    expect(await applicationService.checkAppliedStatus(SEEKER_ID, JOB_ID)).toEqual({
      hasApplied: false,
      applicationId: null,
      status: null,
      appliedAt: null,
    });

    const appliedAt = new Date('2026-12-20T09:00:00.000Z');
    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValueOnce({
      applicationId: APP_ID,
      applicationStatus: 'WITHDRAWN',
      appliedAt,
    });
    const withdrawnRes = await applicationService.checkAppliedStatus(SEEKER_ID, JOB_ID);
    expect(withdrawnRes.hasApplied).toBe(false);
    expect(withdrawnRes.status).toBe('WITHDRAWN');

    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValueOnce({
      applicationId: APP_ID,
      applicationStatus: 'INTERVIEW',
      appliedAt,
    });
    const activeRes = await applicationService.checkAppliedStatus(SEEKER_ID, JOB_ID);
    expect(activeRes.hasApplied).toBe(true);
    expect(activeRes.applicationId).toBe(APP_ID);
    expect(activeRes.status).toBe('INTERVIEW');
  });

  test('UT-SVC-10: getMyApplications kiểm tra input, lọc status không phân biệt hoa thường và ẩn ghi chú nội bộ', async () => {
    await expect(applicationService.getMyApplications(null)).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/ID ứng viên không hợp lệ/i),
    });

    await expect(
      applicationService.getMyApplications(SEEKER_ID, { status: 'INVALID_STATUS' })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/Trạng thái lọc không hợp lệ/i),
    });

    mockApplicationRepository.findApplicationsByJobSeeker.mockResolvedValue({
      data: [
        createMockApplication({
          statusHistories: [
            createMockHistory({
              applicationStatus: 'INTERVIEW',
              note: 'Lịch phỏng vấn 14:00',
              internalNote: 'Ghi chú bí mật HR',
            }),
          ],
        }),
      ],
      pagination: { totalItems: 1, page: 1, limit: 10 },
    });
    mockCompanyClient.getCompaniesBatch.mockResolvedValue([
      { companyId: COMPANY_ID, companyName: 'TechNova', logo: null },
    ]);

    const res = await applicationService.getMyApplications(SEEKER_ID, { status: 'interview' });
    expect(mockApplicationRepository.findApplicationsByJobSeeker).toHaveBeenCalledWith(
      SEEKER_ID,
      expect.objectContaining({ status: 'INTERVIEW' })
    );
    expect(res.data[0].lastNote).toBe('Lịch phỏng vấn 14:00');
    expect(JSON.stringify(res.data[0])).not.toMatch(/Ghi chú bí mật HR/);
  });

  test('UT-SVC-11: getApplicationDetail kiểm tra quyền Seeker/Recruiter/Admin và tự động chuyển APPLIED -> VIEWED cho Recruiter', async () => {
    await expect(
      applicationService.getApplicationDetail(null, { id: SEEKER_ID, role: 'JOB_SEEKER' })
    ).rejects.toMatchObject({ statusCode: 400 });

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(null);
    await expect(
      applicationService.getApplicationDetail(APP_ID, { id: SEEKER_ID, role: 'JOB_SEEKER' })
    ).rejects.toMatchObject({ statusCode: 404 });

    const mockApp = createMockApplication({
      applicationStatus: 'APPLIED',
      statusHistories: [
        createMockHistory({ note: 'Công khai', internalNote: 'Bí mật HR' }),
      ],
    });
    mockApplicationRepository.findApplicationById.mockResolvedValue(mockApp);

    // Seeker khác -> 403
    await expect(
      applicationService.getApplicationDetail(APP_ID, { id: OTHER_SEEKER_ID, role: 'JOB_SEEKER' })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Recruiter khác công ty -> 403
    await expect(
      applicationService.getApplicationDetail(APP_ID, { id: OTHER_RECRUITER_ID, role: 'RECRUITER' })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Chính ứng viên -> 200, ẩn internalNote, không tự chuyển sang VIEWED
    mockApplicationRepository.updateApplicationStatus.mockImplementation(async (id, payload) =>
      createMockApplication({
        applicationId: id,
        applicationStatus: payload.status,
        statusHistories: [createMockHistory({ applicationStatus: payload.status, note: payload.note })],
      })
    );

    const seekerView = await applicationService.getApplicationDetail(APP_ID, {
      userId: SEEKER_ID,
      role: 'JOB_SEEKER',
    });
    expect(mockApplicationRepository.updateApplicationStatus).not.toHaveBeenCalled();
    expect(seekerView.lastNote).toBe('Công khai');

    // Admin -> 200, thấy internalNote, không tự chuyển sang VIEWED
    const adminView = await applicationService.getApplicationDetail(APP_ID, {
      userId: ADMIN_ID,
      role: 'ADMIN',
    });
    expect(mockApplicationRepository.updateApplicationStatus).not.toHaveBeenCalled();
    expect(adminView.lastNote).toMatch(/\[Nội bộ\] Bí mật HR/);

    // Recruiter chủ job mở xem lần đầu -> tự chuyển APPLIED -> VIEWED
    const recruiterView = await applicationService.getApplicationDetail(APP_ID, {
      userId: RECRUITER_ID,
      role: 'RECRUITER',
    });
    expect(mockApplicationRepository.updateApplicationStatus).toHaveBeenCalledTimes(1);
    expect(recruiterView.applicationStatus).toBe('VIEWED');
  });

  test('UT-SVC-12: getApplicationDetail hỗ trợ quyền theo companyId-scope và fallback đồng bộ từ job-service', async () => {
    const mockApp = createMockApplication({
      applicationStatus: 'REVIEWING',
      jobPost: createMockJobPost({ recruiterId: RECRUITER_ID, companyId: null }),
    });
    mockApplicationRepository.findApplicationById.mockResolvedValue(mockApp);
    jest.spyOn(applicationService, '_getCompanyIdByRecruiter').mockResolvedValue(COMPANY_ID);
    jest.spyOn(applicationService, '_syncJobPostFromJobService').mockResolvedValue({
      jobId: JOB_ID,
      recruiterId: RECRUITER_ID,
      companyId: COMPANY_ID,
    });

    const detail = await applicationService.getApplicationDetail(APP_ID, {
      id: OTHER_RECRUITER_ID,
      role: 'RECRUITER',
    });
    expect(detail.applicationId).toBe(APP_ID);
    expect(detail.applicationStatus).toBe('REVIEWING');
  });

  test('UT-SVC-13: withdrawApplication kiểm tra đầy đủ các trường hợp lỗi và rút đơn thành công', async () => {
    await expect(applicationService.withdrawApplication(null, APP_ID)).rejects.toMatchObject({
      statusCode: 400,
    });

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(null);
    await expect(applicationService.withdrawApplication(SEEKER_ID, APP_ID)).rejects.toMatchObject({
      statusCode: 404,
    });

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({ jobSeekerId: OTHER_SEEKER_ID })
    );
    await expect(
      applicationService.withdrawApplication(SEEKER_ID, APP_ID, 'Rút đơn')
    ).rejects.toMatchObject({
      statusCode: 403,
      message: expect.stringMatching(/Bạn không có quyền rút đơn ứng tuyển của người khác/i),
    });

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({ applicationStatus: 'WITHDRAWN' })
    );
    await expect(applicationService.withdrawApplication(SEEKER_ID, APP_ID)).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/đã được rút trước đó/i),
    });

    for (const status of ['REVIEWING', 'INTERVIEW', 'HIRED', 'REJECTED']) {
      mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
        createMockApplication({ applicationStatus: status })
      );
      await expect(applicationService.withdrawApplication(SEEKER_ID, APP_ID)).rejects.toMatchObject({
        statusCode: 400,
        message: expect.stringMatching(/Không thể rút đơn khi hồ sơ đã chuyển sang trạng thái/i),
      });
    }

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({ applicationStatus: 'APPLIED' })
    );
    mockApplicationRepository.withdrawApplication.mockImplementation(async (id, _uid, note) =>
      createMockApplication({
        applicationId: id,
        applicationStatus: 'WITHDRAWN',
        statusHistories: [createMockHistory({ applicationStatus: 'WITHDRAWN', note })],
      })
    );

    const resApplied = await applicationService.withdrawApplication(SEEKER_ID, APP_ID, 'Rút khi mới nộp');
    expect(resApplied.applicationStatus).toBe('WITHDRAWN');

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({ applicationStatus: 'VIEWED' })
    );
    const res = await applicationService.withdrawApplication(SEEKER_ID, APP_ID, 'Đã nhận offer khác');
    expect(res.applicationStatus).toBe('WITHDRAWN');
    expect(res.lastNote).toBe('Đã nhận offer khác');
  });

  test('UT-SVC-14: _hydratePlaceholderSeekers đồng bộ thông tin thật từ user-service và bỏ qua lỗi mạng an toàn', async () => {
    process.env.NODE_ENV = 'production';
    jest.spyOn(console, 'warn').mockImplementation(() => {});

    const apps = [
      {
        applicationId: APP_ID,
        jobSeekerId: SEEKER_ID,
        jobSeeker: { user: { email: 'seeker_11111111@placeholder.local', fullName: null } },
      },
      {
        applicationId: 'app-2',
        jobSeekerId: OTHER_SEEKER_ID,
        jobSeeker: { user: { email: 'real@example.com', fullName: 'Trần Bảo Anh' } },
      },
    ];

    mockPrisma.user.update.mockImplementation(async (args) => args.data);

    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      expect(String(url)).toMatch(new RegExp(SEEKER_ID));
      expect(String(url)).not.toMatch(new RegExp(OTHER_SEEKER_ID));
      return {
        ok: true,
        json: async () => ({
          data: [
            {
              id: SEEKER_ID,
              fullName: 'Lê Hoàng Nam',
              email: 'nam.le@example.com',
              avatar: 'https://cdn/nam.png',
              phone: '0988777666',
            },
          ],
        }),
      };
    });

    await applicationService._hydratePlaceholderSeekers(apps);
    expect(apps[0].jobSeeker.user.fullName).toBe('Lê Hoàng Nam');
    expect(apps[0].jobSeeker.user.email).toBe('nam.le@example.com');
    expect(apps[0].jobSeeker.user.phone).toBe('0988777666');
    expect(mockPrisma.user.update).toHaveBeenCalledTimes(1);

    // Lỗi fetch không làm văng exception
    fetchSpy.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    await expect(
      applicationService._hydratePlaceholderSeekers([{ jobSeekerId: SEEKER_ID }])
    ).resolves.toBeUndefined();
  });

  test('UT-SVC-15: getJobApplications & getAllRecruiterApplications kiểm tra quyền sở hữu và lọc hợp lệ', async () => {
    await expect(applicationService.getJobApplications(RECRUITER_ID, null)).rejects.toMatchObject({
      statusCode: 400,
    });
    await expect(
      applicationService.getJobApplications(RECRUITER_ID, JOB_ID, { status: 'BAD' })
    ).rejects.toMatchObject({ statusCode: 400 });

    mockPrisma.jobPost.findUnique.mockResolvedValueOnce(
      createMockJobPost({ recruiterId: OTHER_RECRUITER_ID, companyId: OTHER_COMPANY_ID })
    );
    jest.spyOn(applicationService, '_getCompanyIdByRecruiter').mockResolvedValue(COMPANY_ID);

    await expect(applicationService.getJobApplications(RECRUITER_ID, JOB_ID)).rejects.toMatchObject({
      statusCode: 403,
      message: expect.stringMatching(/Bạn không có quyền xem danh sách ứng viên/i),
    });

    // Cùng công ty -> được phép xem
    mockPrisma.jobPost.findUnique.mockResolvedValueOnce(
      createMockJobPost({ recruiterId: OTHER_RECRUITER_ID, companyId: COMPANY_ID })
    );
    mockApplicationRepository.findApplicationsByJobId.mockResolvedValue({
      data: [createMockApplication()],
      pagination: { totalItems: 1 },
    });

    const jobApps = await applicationService.getJobApplications(RECRUITER_ID, JOB_ID, { status: 'ALL' });
    expect(jobApps.data).toHaveLength(1);

    // getAllRecruiterApplications
    await expect(applicationService.getAllRecruiterApplications(null)).rejects.toMatchObject({
      statusCode: 400,
    });
    await expect(
      applicationService.getAllRecruiterApplications(RECRUITER_ID, { status: 'INVALID' })
    ).rejects.toMatchObject({ statusCode: 400 });

    mockApplicationRepository.findApplicationsByRecruiter.mockResolvedValue({
      data: [createMockApplication()],
      pagination: { totalItems: 1 },
    });

    const adminApps = await applicationService.getAllRecruiterApplications(
      ADMIN_ID,
      { status: 'REVIEWING,INTERVIEW' },
      true
    );
    expect(mockApplicationRepository.findApplicationsByRecruiter).toHaveBeenCalledWith(
      ADMIN_ID,
      { status: 'REVIEWING,INTERVIEW' },
      null,
      true
    );
    expect(adminApps.data).toHaveLength(1);
  });

  test('UT-SVC-16: updateApplicationStatus kiểm tra validation, phân quyền, trạng thái WITHDRAWN và định dạng lịch phỏng vấn', async () => {
    await expect(
      applicationService.updateApplicationStatus(RECRUITER_ID, APP_ID, {})
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      applicationService.updateApplicationStatus(RECRUITER_ID, APP_ID, { status: 'UNKNOWN' })
    ).rejects.toMatchObject({ statusCode: 400 });

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(null);
    await expect(
      applicationService.updateApplicationStatus(RECRUITER_ID, APP_ID, { status: 'VIEWED' })
    ).rejects.toMatchObject({ statusCode: 404 });

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({
        jobPost: createMockJobPost({ recruiterId: OTHER_RECRUITER_ID, companyId: OTHER_COMPANY_ID }),
      })
    );
    await expect(
      applicationService.updateApplicationStatus(RECRUITER_ID, APP_ID, { status: 'VIEWED' })
    ).rejects.toMatchObject({ statusCode: 403 });

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({ applicationStatus: 'WITHDRAWN' })
    );
    await expect(
      applicationService.updateApplicationStatus(RECRUITER_ID, APP_ID, { status: 'INTERVIEW' })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/Ứng viên đã rút đơn/i),
    });

    // Happy path với interviewDetails + internalNote tách biệt
    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({ applicationStatus: 'REVIEWING' })
    );
    mockApplicationRepository.updateApplicationStatus.mockImplementation(async (id, payload) =>
      createMockApplication({
        applicationId: id,
        applicationStatus: payload.status,
        statusHistories: [
          createMockHistory({
            applicationStatus: payload.status,
            note: payload.note,
            internalNote: payload.internalNote,
          }),
        ],
      })
    );

    const updated = await applicationService.updateApplicationStatus(RECRUITER_ID, APP_ID, {
      status: 'interview',
      note: '  Ứng viên trả lời tốt  ',
      interviewDetails: {
        date: '2026-12-30T09:30:00.000Z',
        location: 'Google Meet',
        interviewer: 'Tech Lead',
      },
    });

    expect(updated.applicationStatus).toBe('INTERVIEW');
    const [, capturedUpdate] = mockApplicationRepository.updateApplicationStatus.mock.calls[0];
    expect(capturedUpdate.note).toMatch(
      /^Lịch hẹn phỏng vấn - Thời gian: .* \| Địa điểm: Google Meet \| Người phụ trách: Tech Lead$/
    );
    expect(capturedUpdate.internalNote).toBe('Ứng viên trả lời tốt');
    expect(updated.lastNote).toMatch(/\[Nội bộ\] Ứng viên trả lời tốt/);
  });

  test('UT-SVC-17: remindRecruiter kiểm tra đầy đủ lỗi quyền, trạng thái kết thúc, cooldown 24h và thành công khi hết cooldown', async () => {
    await expect(applicationService.remindRecruiter(null, APP_ID)).rejects.toMatchObject({
      statusCode: 400,
    });

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(null);
    await expect(applicationService.remindRecruiter(SEEKER_ID, APP_ID)).rejects.toMatchObject({
      statusCode: 404,
    });

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({ jobSeekerId: SEEKER_ID })
    );
    await expect(applicationService.remindRecruiter(OTHER_SEEKER_ID, APP_ID)).rejects.toMatchObject({
      statusCode: 403,
      message: expect.stringMatching(/Bạn không có quyền thao tác trên đơn ứng tuyển của người khác/i),
    });

    for (const terminal of ['HIRED', 'REJECTED', 'WITHDRAWN']) {
      mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
        createMockApplication({ applicationStatus: terminal })
      );
      await expect(applicationService.remindRecruiter(SEEKER_ID, APP_ID)).rejects.toMatchObject({
        statusCode: 400,
        message: expect.stringMatching(/Không thể gửi lời nhắc khi trạng thái hồ sơ đã là/i),
      });
    }

    // Cooldown boundary: 23h59m trước -> vẫn bị chặn
    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({
        applicationStatus: 'APPLIED',
        lastRemindedAt: new Date(Date.now() - (23 * 60 + 59) * 60 * 1000),
      })
    );
    await expect(applicationService.remindRecruiter(SEEKER_ID, APP_ID)).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringMatching(/Bạn đã gửi lời nhắc gần đây/i),
    });

    // Cooldown boundary: 24h01m trước -> được phép gửi nhắc nhở
    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({
        applicationStatus: 'REVIEWING',
        lastRemindedAt: new Date(Date.now() - (24 * 60 + 1) * 60 * 1000),
        candidate: createMockCandidate({ fullName: null, email: 'candidate.x@example.com' }),
      })
    );
    mockApplicationRepository.updateApplicationReminder.mockImplementation(async (id) =>
      createMockApplication({
        applicationId: id,
        applicationStatus: 'REVIEWING',
        lastRemindedAt: new Date(),
        reminderCount: 2,
      })
    );

    const res = await applicationService.remindRecruiter(SEEKER_ID, APP_ID);
    expect(res.applicationId).toBe(APP_ID);
    expect(res.reminderCount).toBe(2);
    expect(res.lastRemindedAt).toBeTruthy();
  });

  test('UT-SVC-18: updateApplicationStatus chặn 403 khi tin BANNED/AUTO_HIDDEN và vẫn cho phép khi tin CLOSED/EXPIRED', async () => {
    for (const lockedStatus of ['BANNED', 'AUTO_HIDDEN']) {
      mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
        createMockApplication({
          applicationStatus: 'REVIEWING',
          jobPost: createMockJobPost({ status: lockedStatus }),
        })
      );

      await expect(
        applicationService.updateApplicationStatus(RECRUITER_ID, APP_ID, { status: 'INTERVIEW' })
      ).rejects.toMatchObject({
        statusCode: 403,
        message: expect.stringMatching(/đang bị khóa hoặc tạm ẩn/i),
      });
    }
    expect(mockApplicationRepository.updateApplicationStatus).not.toHaveBeenCalled();

    for (const normalClosedStatus of ['CLOSED', 'EXPIRED']) {
      mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
        createMockApplication({
          applicationStatus: 'REVIEWING',
          jobPost: createMockJobPost({ status: normalClosedStatus }),
        })
      );
      mockApplicationRepository.updateApplicationStatus.mockResolvedValueOnce(
        createMockApplication({
          applicationStatus: 'INTERVIEW',
          jobPost: createMockJobPost({ status: normalClosedStatus }),
        })
      );

      const updated = await applicationService.updateApplicationStatus(RECRUITER_ID, APP_ID, {
        status: 'INTERVIEW',
      });
      expect(updated.applicationStatus).toBe('INTERVIEW');
    }
  });

  test('UT-SVC-19: getApplicationDetail chỉ cho xem read-only và không tự chuyển APPLIED -> VIEWED khi tin BANNED hoặc AUTO_HIDDEN', async () => {
    for (const lockedStatus of ['BANNED', 'AUTO_HIDDEN']) {
      mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
        createMockApplication({
          applicationStatus: 'APPLIED',
          jobPost: createMockJobPost({ status: lockedStatus }),
        })
      );

      const detail = await applicationService.getApplicationDetail(APP_ID, {
        userId: RECRUITER_ID,
        role: 'RECRUITER',
      });

      expect(detail.applicationStatus).toBe('APPLIED');
      expect(detail.jobStatus).toBe(lockedStatus);
    }

    expect(mockApplicationRepository.updateApplicationStatus).not.toHaveBeenCalled();
  });
});
