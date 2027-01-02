import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import {
  TEST_IDS,
  createMockCandidate,
  createMockJobPost,
  createMockHistory,
} from '../helpers/testUtils.js';

const mockPrisma = {
  $transaction: jest.fn(),
  application: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    count: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    groupBy: jest.fn(),
  },
};

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: mockPrisma,
}));

const { default: applicationRepository } = await import('../../src/repositories/application.repository.js');

const { SEEKER_ID, RECRUITER_ID, COMPANY_ID, JOB_ID, CV_ID, APP_ID } = TEST_IDS;

describe('ApplicationRepository - Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('UT-REPO-01: createApplication chạy transaction tạo user placeholder, upsert jobPost, application và lịch sử APPLIED', async () => {
    const tx = {
      user: {
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      jobPost: {
        upsert: jest.fn().mockResolvedValue(createMockJobPost()),
      },
      application: {
        create: jest.fn(async (args) => ({
          applicationId: APP_ID,
          ...args.data,
          jobPost: createMockJobPost(),
        })),
      },
      applicationStatusHistory: {
        create: jest.fn(async (args) => createMockHistory(args.data)),
      },
    };

    mockPrisma.$transaction.mockImplementation(async (cb) => cb(tx));

    const created = await applicationRepository.createApplication({
      jobSeekerId: SEEKER_ID,
      jobId: JOB_ID,
      cvId: CV_ID,
      cvUrl: 'https://r2.example.com/cv.pdf',
      cvTitle: 'CV Backend',
      coverLetter: 'Xin chào nhà tuyển dụng',
      jobTitle: 'Senior Node.js',
      recruiterId: RECRUITER_ID,
      companyId: COMPANY_ID,
    });

    expect(created.applicationId).toBe(APP_ID);
    expect(tx.user.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skipDuplicates: true,
        data: expect.objectContaining({
          id: SEEKER_ID,
          email: `seeker_${SEEKER_ID.slice(0, 8)}@placeholder.local`,
        }),
      })
    );
    expect(tx.jobPost.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { jobId: JOB_ID },
        create: expect.objectContaining({ title: 'Senior Node.js' }),
      })
    );
    expect(tx.application.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ applicationStatus: 'APPLIED' }),
      })
    );
    expect(tx.applicationStatusHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          applicationId: APP_ID,
          applicationStatus: 'APPLIED',
          changedBy: SEEKER_ID,
        }),
      })
    );
  });

  test('UT-REPO-02: createApplication dùng giá trị mặc định an toàn khi thiếu các trường tùy chọn', async () => {
    const tx = {
      user: { createMany: jest.fn().mockResolvedValue({ count: 0 }) },
      jobPost: {
        upsert: jest.fn().mockResolvedValue({ jobId: JOB_ID, title: 'Tin tuyển dụng' }),
      },
      application: {
        create: jest.fn(async (args) => ({ applicationId: APP_ID, ...args.data })),
      },
      applicationStatusHistory: { create: jest.fn().mockResolvedValue({}) },
    };

    mockPrisma.$transaction.mockImplementation(async (cb) => cb(tx));

    await applicationRepository.createApplication({ jobSeekerId: SEEKER_ID, jobId: JOB_ID });

    const [upsertArgs] = tx.jobPost.upsert.mock.calls[0];
    expect(upsertArgs.create.title).toBe('Tin tuyển dụng');
    expect(upsertArgs.create.recruiterId).toBeNull();
    expect(upsertArgs.create.companyId).toBeNull();

    const [appArgs] = tx.application.create.mock.calls[0];
    expect(appArgs.data.cvId).toBeNull();
    expect(appArgs.data.cvUrl).toBeNull();
    expect(appArgs.data.cvTitle).toBeNull();
    expect(appArgs.data.coverLetter).toBeNull();
  });

  test('UT-REPO-03: findApplicationById ánh xạ candidate sang jobSeeker và trả null khi không tồn tại', async () => {
    const candidate = createMockCandidate();
    mockPrisma.application.findUnique.mockImplementation(async ({ where }) => {
      if (where.applicationId !== APP_ID) return null;
      return {
        applicationId: APP_ID,
        jobSeekerId: candidate.id,
        jobId: JOB_ID,
        applicationStatus: 'APPLIED',
        candidate,
        jobPost: createMockJobPost(),
        statusHistories: [createMockHistory()],
      };
    });

    const missing = await applicationRepository.findApplicationById('00000000-0000-4000-8000-000000000000');
    expect(missing).toBeNull();

    const found = await applicationRepository.findApplicationById(APP_ID);
    expect(found.applicationId).toBe(APP_ID);
    expect(found.candidate).toBeUndefined();
    expect(found.jobSeeker.userId).toBe(candidate.id);
    expect(found.jobSeeker.user.fullName).toBe(candidate.fullName);
  });

  test('UT-REPO-04: findApplicationBySeekerAndJob trả null khi thiếu tham số và truy vấn bản ghi mới nhất khi đủ', async () => {
    mockPrisma.application.findFirst.mockResolvedValue({
      applicationId: APP_ID,
      jobSeekerId: SEEKER_ID,
      jobId: JOB_ID,
    });

    expect(await applicationRepository.findApplicationBySeekerAndJob(null, JOB_ID)).toBeNull();
    expect(await applicationRepository.findApplicationBySeekerAndJob(SEEKER_ID, '')).toBeNull();
    expect(mockPrisma.application.findFirst).not.toHaveBeenCalled();

    const res = await applicationRepository.findApplicationBySeekerAndJob(SEEKER_ID, JOB_ID);
    expect(res.applicationId).toBe(APP_ID);
    expect(mockPrisma.application.findFirst).toHaveBeenCalledWith({
      where: { jobSeekerId: SEEKER_ID, jobId: JOB_ID },
      orderBy: { appliedAt: 'desc' },
    });
  });

  test('UT-REPO-05: findApplicationsByJobSeeker phân trang và áp dụng bộ lọc trạng thái', async () => {
    mockPrisma.application.count.mockResolvedValue(12);
    mockPrisma.application.findMany.mockResolvedValue([
      { applicationId: APP_ID, applicationStatus: 'INTERVIEW' },
    ]);

    const res = await applicationRepository.findApplicationsByJobSeeker(SEEKER_ID, {
      page: '2',
      limit: '5',
      status: 'INTERVIEW',
    });

    expect(mockPrisma.application.count).toHaveBeenCalledWith({
      where: { jobSeekerId: SEEKER_ID, applicationStatus: 'INTERVIEW' },
    });
    expect(mockPrisma.application.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 5, take: 5 })
    );
    expect(res.pagination.totalItems).toBe(12);
    expect(res.pagination.totalPages).toBe(3);
    expect(res.pagination.hasNextPage).toBe(true);
    expect(res.pagination.hasPrevPage).toBe(true);
  });

  test('UT-REPO-06: findApplicationsByJobId bỏ qua status=ALL, viết hoa status hợp lệ và ánh xạ withJobSeeker', async () => {
    const candidate = createMockCandidate();
    mockPrisma.application.count.mockResolvedValue(1);
    mockPrisma.application.findMany.mockResolvedValue([
      {
        applicationId: APP_ID,
        jobId: JOB_ID,
        candidate,
        jobPost: createMockJobPost(),
        statusHistories: [],
      },
    ]);

    await applicationRepository.findApplicationsByJobId(JOB_ID, { status: 'ALL' });
    const filtered = await applicationRepository.findApplicationsByJobId(JOB_ID, { status: 'reviewing' });

    expect(mockPrisma.application.count).toHaveBeenNthCalledWith(1, { where: { jobId: JOB_ID } });
    expect(mockPrisma.application.count).toHaveBeenNthCalledWith(2, {
      where: { jobId: JOB_ID, applicationStatus: 'REVIEWING' },
    });
    expect(filtered.data[0].jobSeeker.userId).toBe(candidate.id);
  });

  test('UT-REPO-07: findApplicationsByRecruiter phân tách scope theo recruiterId, companyId và admin', async () => {
    mockPrisma.application.count.mockResolvedValue(0);
    mockPrisma.application.findMany.mockResolvedValue([]);
    mockPrisma.application.groupBy.mockResolvedValue([
      { applicationStatus: 'APPLIED', _count: { applicationId: 3 } },
      { applicationStatus: 'INTERVIEW', _count: { applicationId: 2 } },
      { applicationStatus: 'HIRED', _count: { applicationId: 1 } },
    ]);

    await applicationRepository.findApplicationsByRecruiter(RECRUITER_ID, {}, null, false);
    const filteredResult = await applicationRepository.findApplicationsByRecruiter(
      RECRUITER_ID,
      { status: 'interview', jobId: JOB_ID },
      COMPANY_ID,
      false
    );
    await applicationRepository.findApplicationsByRecruiter(
      RECRUITER_ID,
      { status: 'REVIEWING,INTERVIEW', jobId: 'all' },
      COMPANY_ID,
      true
    );

    expect(mockPrisma.application.count).toHaveBeenNthCalledWith(1, {
      where: { jobPost: { recruiterId: RECRUITER_ID } },
    });
    expect(mockPrisma.application.count).toHaveBeenNthCalledWith(2, {
      where: {
        jobPost: { OR: [{ companyId: COMPANY_ID }, { recruiterId: RECRUITER_ID }] },
        applicationStatus: 'INTERVIEW',
        jobId: JOB_ID,
      },
    });
    expect(mockPrisma.application.count).toHaveBeenNthCalledWith(3, {
      where: {
        applicationStatus: { in: ['REVIEWING', 'INTERVIEW'] },
      },
    });
    // Summary luôn tính từ baseWhere (không bị ảnh hưởng bởi status filter)
    expect(mockPrisma.application.groupBy).toHaveBeenNthCalledWith(2, {
      by: ['applicationStatus'],
      where: {
        jobPost: { OR: [{ companyId: COMPANY_ID }, { recruiterId: RECRUITER_ID }] },
        jobId: JOB_ID,
      },
      _count: { applicationId: true },
    });
    expect(filteredResult.summary).toMatchObject({
      total: 6,
      APPLIED: 3,
      INTERVIEW: 2,
      HIRED: 1,
      REVIEWING: 0,
    });
  });

  test('UT-REPO-08: updateApplicationStatus và withdrawApplication cập nhật trạng thái và ghi lịch sử trong transaction', async () => {
    const historyCreates = [];
    const candidate = createMockCandidate();
    const tx = {
      application: {
        update: jest.fn(async ({ where, data }) => ({ applicationId: where.applicationId, ...data })),
        findUnique: jest.fn(async ({ where }) => ({
          applicationId: where.applicationId,
          applicationStatus: historyCreates.at(-1).applicationStatus,
          candidate,
          jobPost: createMockJobPost(),
          statusHistories: [...historyCreates],
        })),
      },
      applicationStatusHistory: {
        create: jest.fn(async ({ data }) => {
          historyCreates.push(data);
          return data;
        }),
      },
    };

    mockPrisma.$transaction.mockImplementation(async (cb) => cb(tx));

    const interviewed = await applicationRepository.updateApplicationStatus(APP_ID, {
      status: 'INTERVIEW',
      changedBy: RECRUITER_ID,
      note: 'Lịch phỏng vấn 10:00',
      internalNote: 'Ứng viên rất tiềm năng',
    });
    expect(interviewed.applicationStatus).toBe('INTERVIEW');
    expect(interviewed.jobSeeker.userId).toBe(candidate.id);
    expect(historyCreates[0].internalNote).toBe('Ứng viên rất tiềm năng');

    const withdrawn = await applicationRepository.withdrawApplication(APP_ID, SEEKER_ID);
    expect(withdrawn.applicationStatus).toBe('WITHDRAWN');
    expect(historyCreates[1].changedBy).toBe(SEEKER_ID);
    expect(historyCreates[1].note).toBe('Ứng viên chủ động rút đơn');
  });

  test('UT-REPO-09: updateApplicationReminder cập nhật lastRemindedAt và tăng reminderCount', async () => {
    mockPrisma.application.update.mockImplementation(async (args) => ({
      applicationId: APP_ID,
      lastRemindedAt: args.data.lastRemindedAt,
      reminderCount: 2,
      jobPost: createMockJobPost(),
    }));

    const updated = await applicationRepository.updateApplicationReminder(APP_ID);
    expect(updated.reminderCount).toBe(2);

    const [captured] = mockPrisma.application.update.mock.calls[0];
    expect(captured.where.applicationId).toBe(APP_ID);
    expect(captured.data.lastRemindedAt).toBeInstanceOf(Date);
    expect(captured.data.reminderCount).toEqual({ increment: 1 });
  });

  test('UT-REPO-10: reapplyApplication mở lại bản ghi WITHDRAWN về APPLIED, reset nhắc nhở và ghi lịch sử nộp lại', async () => {
    const tx = {
      jobPost: {
        upsert: jest.fn().mockResolvedValue(createMockJobPost()),
      },
      application: {
        update: jest.fn(async ({ where, data }) => ({
          applicationId: where.applicationId,
          jobSeekerId: SEEKER_ID,
          jobId: JOB_ID,
          ...data,
          jobPost: createMockJobPost(),
        })),
      },
      applicationStatusHistory: {
        create: jest.fn(async ({ data }) => createMockHistory(data)),
      },
    };

    mockPrisma.$transaction.mockImplementation(async (cb) => cb(tx));

    const reapplied = await applicationRepository.reapplyApplication(APP_ID, {
      jobSeekerId: SEEKER_ID,
      jobId: JOB_ID,
      cvId: CV_ID,
      cvUrl: 'https://r2.example.com/cv-new.pdf',
      cvTitle: 'CV mới 2027',
      coverLetter: 'Ứng tuyển lại với CV cập nhật',
      jobTitle: 'Senior Node.js',
      recruiterId: RECRUITER_ID,
      companyId: COMPANY_ID,
    });

    expect(reapplied.applicationId).toBe(APP_ID);
    expect(reapplied.applicationStatus).toBe('APPLIED');
    expect(tx.application.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { applicationId: APP_ID },
        data: expect.objectContaining({
          applicationStatus: 'APPLIED',
          cvUrl: 'https://r2.example.com/cv-new.pdf',
          cvTitle: 'CV mới 2027',
          coverLetter: 'Ứng tuyển lại với CV cập nhật',
          lastRemindedAt: null,
          reminderCount: 0,
        }),
      })
    );
    expect(tx.applicationStatusHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          applicationId: APP_ID,
          applicationStatus: 'APPLIED',
          changedBy: SEEKER_ID,
          note: 'Ứng viên nộp lại hồ sơ ứng tuyển',
        }),
      })
    );
  });
});
