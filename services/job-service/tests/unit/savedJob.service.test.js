import { describe, test, expect, jest, beforeAll, beforeEach } from '@jest/globals';

const mockSavedJobRepository = {
  findByUserAndJob: jest.fn(),
  create: jest.fn(),
  delete: jest.fn(),
  findByUserId: jest.fn(),
  findSavedJobIdsByUser: jest.fn(),
  countByJobId: jest.fn(),
};

const mockJobPostRepository = {
  findById: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/savedJob.repository.js', () => ({
  default: mockSavedJobRepository,
}));

jest.unstable_mockModule('../../src/repositories/jobPost.repository.js', () => ({
  default: mockJobPostRepository,
}));

let savedJobService;

beforeAll(async () => {
  const mod = await import('../../src/services/savedJob.service.js');
  savedJobService = mod.default;
});

beforeEach(() => {
  jest.clearAllMocks();
});

const USER_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const JOB_ID = '11111111-1111-4111-8111-111111111111';

describe('SavedJobService - Unit Tests', () => {
  test('saveJob lưu tin thành công khi tin PUBLISHED và còn hạn', async () => {
    const futureDate = new Date(Date.now() + 86400000).toISOString();
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, status: 'PUBLISHED', deadline: futureDate });
    mockSavedJobRepository.findByUserAndJob.mockResolvedValue(null);
    mockSavedJobRepository.create.mockResolvedValue({ userId: USER_ID, jobId: JOB_ID });

    const res = await savedJobService.saveJob(USER_ID, JOB_ID);

    expect(mockSavedJobRepository.create).toHaveBeenCalledWith(USER_ID, JOB_ID);
    expect(res).toEqual({ userId: USER_ID, jobId: JOB_ID });
  });

  test('saveJob báo lỗi NotFoundError khi tin không tồn tại', async () => {
    mockJobPostRepository.findById.mockResolvedValue(null);
    await expect(savedJobService.saveJob(USER_ID, JOB_ID)).rejects.toThrow('Tin tuyển dụng không tồn tại');
  });

  test('saveJob báo lỗi BadRequestError khi tin chưa công khai', async () => {
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, status: 'DRAFT' });
    await expect(savedJobService.saveJob(USER_ID, JOB_ID)).rejects.toThrow('Không thể lưu tin tuyển dụng chưa công khai hoặc đã đóng');
  });

  test('saveJob báo lỗi BadRequestError khi tin đã hết hạn', async () => {
    const pastDate = new Date(Date.now() - 86400000).toISOString();
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, status: 'PUBLISHED', deadline: pastDate });
    await expect(savedJobService.saveJob(USER_ID, JOB_ID)).rejects.toThrow('Tin tuyển dụng này đã hết hạn nộp hồ sơ');
  });

  test('saveJob báo lỗi ConflictError khi đã lưu trước đó', async () => {
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, status: 'PUBLISHED', deadline: null });
    mockSavedJobRepository.findByUserAndJob.mockResolvedValue({ userId: USER_ID, jobId: JOB_ID });
    await expect(savedJobService.saveJob(USER_ID, JOB_ID)).rejects.toThrow('Bạn đã lưu tin tuyển dụng này trước đó');
  });

  test('unsaveJob xóa tin đã lưu thành công', async () => {
    mockSavedJobRepository.findByUserAndJob.mockResolvedValue({ userId: USER_ID, jobId: JOB_ID });
    mockSavedJobRepository.delete.mockResolvedValue({ userId: USER_ID, jobId: JOB_ID });

    const res = await savedJobService.unsaveJob(USER_ID, JOB_ID);
    expect(mockSavedJobRepository.delete).toHaveBeenCalledWith(USER_ID, JOB_ID);
    expect(res).toEqual({ userId: USER_ID, jobId: JOB_ID });
  });

  test('unsaveJob báo lỗi NotFoundError khi tin chưa được lưu', async () => {
    mockSavedJobRepository.findByUserAndJob.mockResolvedValue(null);
    await expect(savedJobService.unsaveJob(USER_ID, JOB_ID)).rejects.toThrow('Tin tuyển dụng chưa được lưu');
  });

  test('getSavedJobs trả về danh sách phân trang kèm cờ isExpired và isAvailable', async () => {
    const futureDate = new Date(Date.now() + 86400000).toISOString();
    const pastDate = new Date(Date.now() - 86400000).toISOString();
    mockSavedJobRepository.findByUserId.mockResolvedValue({
      total: 2,
      items: [
        { jobId: 'j1', jobPost: { status: 'PUBLISHED', deadline: futureDate } },
        { jobId: 'j2', jobPost: { status: 'PUBLISHED', deadline: pastDate } },
      ],
    });

    const res = await savedJobService.getSavedJobs(USER_ID, { page: 1, limit: 10 });

    expect(res.pagination).toEqual({ total: 2, page: 1, limit: 10, totalPages: 1 });
    expect(res.data[0].isAvailable).toBe(true);
    expect(res.data[0].isExpired).toBe(false);
    expect(res.data[1].isAvailable).toBe(false);
    expect(res.data[1].isExpired).toBe(true);
  });

  test('checkIsJobSaved trả về boolean chính xác', async () => {
    mockSavedJobRepository.findByUserAndJob.mockResolvedValueOnce({ jobId: JOB_ID }).mockResolvedValueOnce(null);

    expect(await savedJobService.checkIsJobSaved(USER_ID, JOB_ID)).toEqual({ isSaved: true });
    expect(await savedJobService.checkIsJobSaved(USER_ID, JOB_ID)).toEqual({ isSaved: false });
  });

  test('checkBatchSaved ánh xạ đúng danh sách jobIds', async () => {
    mockSavedJobRepository.findSavedJobIdsByUser.mockResolvedValue(['j1', 'j3']);
    const res = await savedJobService.checkBatchSaved(USER_ID, ['j1', 'j2', 'j3']);
    expect(res).toEqual({ j1: true, j2: false, j3: true });
  });

  test('getSavedCountByJob trả về tổng lượt lưu', async () => {
    mockSavedJobRepository.countByJobId.mockResolvedValue(7);
    const res = await savedJobService.getSavedCountByJob(JOB_ID);
    expect(res).toEqual({ jobId: JOB_ID, savedCount: 7 });
  });
});
