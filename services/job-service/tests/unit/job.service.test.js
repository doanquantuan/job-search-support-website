import { jest } from '@jest/globals';
import { createJobPostRepoMock, createJobPublisherMock } from '../helpers/testMocks.js';

const mockOccupationUpsert = jest.fn();

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: {
    occupation: { upsert: mockOccupationUpsert },
    jobPost: { findMany: jest.fn().mockResolvedValue([]) },
  },
}));

const mockJobPostRepository = createJobPostRepoMock(jest);

jest.unstable_mockModule('../../src/repositories/jobPost.repository.js', () => ({
  default: mockJobPostRepository,
}));

jest.unstable_mockModule('../../src/rabbitmq/jobPublisher.js', () => createJobPublisherMock(jest));

const mockCompanyConsumer = {
  getCompanyIdByUserId: jest.fn(),
  getCompanyById: jest.fn().mockResolvedValue(null),
  getCompaniesBatch: jest.fn().mockResolvedValue([]),
};

jest.unstable_mockModule('../../src/rabbitmq/companyConsumer.js', () => ({
  default: mockCompanyConsumer,
}));

const mockSearchJobsInES = jest.fn();
const mockAutocompleteJobsInES = jest.fn();
const mockIndexJob = jest.fn().mockResolvedValue(true);
const mockUpdateJobInES = jest.fn().mockResolvedValue(true);
const mockDeleteJobFromES = jest.fn().mockResolvedValue(true);

jest.unstable_mockModule('../../src/search/jobIndex.js', () => ({
  searchJobsInES: mockSearchJobsInES,
  autocompleteJobsInES: mockAutocompleteJobsInES,
  indexJob: mockIndexJob,
  updateJobInES: mockUpdateJobInES,
  deleteJobFromES: mockDeleteJobFromES,
}));

const { default: jobService } = await import('../../src/services/jobPost.service.js');

describe('JobPostService Unit Tests', () => {
  const userId = 'user-123-uuid';
  const otherUserId = 'other-user-uuid';
  const jobId = 'job-123-uuid';
  const companyId = 'company-123-uuid';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createJobPost', () => {
    it('should create job post successfully when companyId is provided', async () => {
      const inputData = {
        title: 'Backend Engineer',
        companyId,
        deadline: '2026-12-31',
        specializationIds: ['spec-1'],
      };

      const expectedSaved = { jobId, ...inputData, userId };
      mockJobPostRepository.create.mockResolvedValue(expectedSaved);

      const result = await jobService.createJobPost(userId, inputData);

      expect(mockJobPostRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Backend Engineer',
          userId,
          companyId,
          deadline: expect.any(Date),
        }),
        ['spec-1']
      );
      expect(mockIndexJob).toHaveBeenCalledWith(expectedSaved);
      expect(result).toEqual(expectedSaved);
    });

    it('should fetch companyId from message broker if not provided in input', async () => {
      const inputData = {
        title: 'Frontend Engineer',
        specializationIds: [],
      };

      mockCompanyConsumer.getCompanyIdByUserId.mockResolvedValue(companyId);
      mockJobPostRepository.create.mockResolvedValue({ jobId, ...inputData, userId, companyId });

      const result = await jobService.createJobPost(userId, inputData);

      expect(mockCompanyConsumer.getCompanyIdByUserId).toHaveBeenCalledWith(userId);
      expect(result.companyId).toBe(companyId);
    });

    it('should throw BadRequestError if user is not associated with any company', async () => {
      mockCompanyConsumer.getCompanyIdByUserId.mockResolvedValue(null);

      await expect(
        jobService.createJobPost(userId, { title: 'Tester' })
      ).rejects.toThrow('Tài khoản nhà tuyển dụng chưa được liên kết với bất kỳ công ty nào');
    });

    it('should map quantity to vacancies, parse experience string, sanitize industry and keep skills', async () => {
      const inputData = {
        title: 'Fullstack Engineer',
        companyId,
        quantity: 3,
        experience: '1 - 3 năm',
        skills: ['React', 'Node.js', '  Docker  '],
        industry: 'Công nghệ thông tin',
        occupationId: 'it',
      };

      mockOccupationUpsert.mockRejectedValueOnce(new Error('Database unavailable'));
      mockJobPostRepository.create.mockResolvedValue({ jobId, ...inputData, userId });

      await jobService.createJobPost(userId, inputData);

      expect(mockJobPostRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Fullstack Engineer',
          vacancies: 3,
          experienceMin: 1,
          experienceMax: 3,
          skills: ['React', 'Node.js', 'Docker'],
          educationLevel: 'NO_REQUIREMENT',
          workingHours: 'Thứ 2 - Thứ 6 (08:30 - 17:30)',
        }),
        []
      );
      const callArg = mockJobPostRepository.create.mock.calls[0][0];
      expect(callArg.industry).toBeUndefined();
      expect(callArg.quantity).toBeUndefined();
      expect(callArg.occupationId).toBeUndefined();
    });
  });

  describe('searchJobs (Elasticsearch & NLP)', () => {
    it('should search jobs via Elasticsearch and return structured results with scores', async () => {
      const mockHits = [
        {
          jobId,
          title: 'ReactJS Developer',
          companyId,
          companyName: 'Tech Corp',
          salaryType: 'RANGE',
          salaryMin: 15000000,
          salaryMax: 25000000,
          experienceMin: 1,
          experienceMax: 3,
          jobLevel: 'JUNIOR',
          province: 'Hà Nội',
          _score: 3.5,
        },
      ];

      mockSearchJobsInES.mockResolvedValue({
        hits: mockHits,
        total: 1,
      });

      mockCompanyConsumer.getCompaniesBatch.mockResolvedValue([
        { companyId, companyName: 'Tech Corp', logo: 'https://logo.png' },
      ]);

      const result = await jobService.searchJobs({
        keyword: 'ReactJS',
        page: 1,
        limit: 10,
      });

      expect(mockSearchJobsInES).toHaveBeenCalledWith(
        expect.objectContaining({
          keyword: 'ReactJS',
          page: 1,
          limit: 10,
        })
      );
      expect(result.source).toBe('elasticsearch');
      expect(result.pagination.total).toBe(1);
      expect(result.jobs).toHaveLength(1);
      expect(result.jobs[0].salary).toBe('15 - 25 triệu');
      expect(result.jobs[0].experience).toBe('1 - 3 năm');
      expect(result.jobs[0]._score).toBe(3.5);
    });

    it('should extract NLP entities from natural query and pass clean keyword to ES', async () => {
      mockSearchJobsInES.mockResolvedValue({ hits: [], total: 0 });

      const result = await jobService.searchJobs({
        keyword: 'tuyển intern reactjs hà nội lương trên 10 triệu',
      });

      expect(mockSearchJobsInES).toHaveBeenCalledWith(
        expect.objectContaining({
          keyword: 'reactjs',
          province: 'Hà Nội',
          jobLevel: 'INTERN',
          salaryType: 'RANGE',
          minSalary: 10000000,
        })
      );
      expect(result.filters.cleanKeyword).toBe('reactjs');
      expect(result.filters.parsedEntities).toMatchObject({
        province: 'Hà Nội',
        jobLevel: 'INTERN',
        salary: { min: 10000000 },
      });
    });

    it('should fallback to PostgreSQL if Elasticsearch fails', async () => {
      mockSearchJobsInES.mockRejectedValue(new Error('ES Connection Refused'));

      mockJobPostRepository.findMany.mockResolvedValue({
        total: 1,
        jobs: [
          {
            jobId,
            title: 'NodeJS Developer',
            companyId,
            salaryType: 'NEGOTIABLE',
            experienceMin: null,
            experienceMax: null,
          },
        ],
      });

      const result = await jobService.searchJobs({ keyword: 'NodeJS' });

      expect(result.source).toBe('postgresql');
      expect(result.jobs).toHaveLength(1);
      expect(result.jobs[0].salary).toBe('Thỏa thuận');
      expect(mockJobPostRepository.findMany).toHaveBeenCalled();
    });

    it('should query PostgreSQL directly without status filter when status is ALL', async () => {
      mockJobPostRepository.findMany.mockResolvedValue({
        total: 2,
        jobs: [
          {
            jobId: 'job-1',
            title: 'Draft Job',
            companyId,
            status: 'DRAFT',
            salaryType: 'RANGE',
            salaryMin: 15000000,
            salaryMax: 25000000,
            experienceMin: 1,
            experienceMax: 3,
          },
          {
            jobId: 'job-2',
            title: 'Closed Job',
            companyId,
            status: 'CLOSED',
            salaryType: 'NEGOTIABLE',
            experienceMin: null,
            experienceMax: null,
          },
        ],
      });

      mockCompanyConsumer.getCompaniesBatch.mockResolvedValue([
        { companyId, name: 'Acme Corp', logo: null },
      ]);

      const result = await jobService.searchJobs({ status: 'ALL', page: 1, limit: 10 });

      expect(mockSearchJobsInES).not.toHaveBeenCalled();
      expect(mockJobPostRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
        })
      );
      expect(result.source).toBe('postgresql');
      expect(result.pagination.total).toBe(2);
      expect(result.jobs[0].companyName).toBe('Acme Corp');
      expect(result.jobs[0].salary).toBe('15 - 25 triệu');
      expect(result.jobs[0].salaryMin).toBe(15000000);
      expect(result.jobs[0].salaryMax).toBe(25000000);
      expect(result.jobs[1].status).toBe('CLOSED');
    });

    it('should query PostgreSQL directly when status is DRAFT', async () => {
      mockJobPostRepository.findMany.mockResolvedValue({
        total: 1,
        jobs: [
          {
            jobId: 'job-draft',
            title: 'Draft Job',
            companyId,
            status: 'DRAFT',
            salaryType: 'NEGOTIABLE',
          },
        ],
      });

      const result = await jobService.searchJobs({ status: 'DRAFT' });

      expect(mockSearchJobsInES).not.toHaveBeenCalled();
      expect(mockJobPostRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: 'DRAFT' },
        })
      );
      expect(result.source).toBe('postgresql');
      expect(result.jobs[0].status).toBe('DRAFT');
    });

    it('should apply combined filters, keyword search, and sorting in DB mode', async () => {
      mockJobPostRepository.findMany.mockResolvedValue({ total: 0, jobs: [] });

      await jobService.searchJobs({
        status: 'ALL',
        keyword: 'React',
        province: 'Hà Nội',
        companyId,
        occupationId: 'occ-1',
        jobLevel: 'SENIOR',
        workMode: 'HYBRID',
        employmentType: 'FULL_TIME',
        salaryType: 'RANGE',
        minSalary: 15000000,
        maxSalary: 30000000,
        sortBy: 'salaryMax',
        sortOrder: 'desc',
      });

      expect(mockJobPostRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            companyId,
            jobLevel: 'SENIOR',
            workMode: 'HYBRID',
            employmentType: 'FULL_TIME',
            salaryType: 'RANGE',
            province: { contains: 'Hà Nội', mode: 'insensitive' },
            jobPostSpecializations: { some: { specialization: { occupationId: 'occ-1' } } },
          }),
          orderBy: { salaryMax: 'desc' },
        })
      );
    });

    it('should include occupationId/occupationName and fallback to PostgreSQL when ES returns 0 for occupationId filter', async () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        mockSearchJobsInES.mockResolvedValue({ hits: [], total: 0 });
        mockJobPostRepository.findMany.mockResolvedValue({
          total: 1,
          jobs: [
            {
              jobId: 'job-occ-1',
              title: 'Software Engineer',
              companyId,
              status: 'PUBLISHED',
              salaryType: 'NEGOTIABLE',
              jobPostSpecializations: [
                {
                  specialization: {
                    occupationId: 'occ-backend',
                    occupation: { occupationId: 'occ-backend', occupationName: 'Lập trình Backend' },
                  },
                },
              ],
            },
          ],
        });

        const result = await jobService.searchJobs({ occupationId: 'occ-backend' });

        expect(result.source).toBe('postgresql');
        expect(result.jobs).toHaveLength(1);
        expect(result.jobs[0]).toMatchObject({
          jobId: 'job-occ-1',
          occupationId: 'occ-backend',
          occupationIds: ['occ-backend'],
          occupationName: 'Lập trình Backend',
          industry: 'Lập trình Backend',
        });
      } finally {
        warnSpy.mockRestore();
      }
    });
  });

  describe('autocompleteJobs', () => {
    it('should return empty array if prefix is empty or whitespace', async () => {
      const res1 = await jobService.autocompleteJobs('');
      const res2 = await jobService.autocompleteJobs('   ');
      expect(res1).toEqual([]);
      expect(res2).toEqual([]);
      expect(mockAutocompleteJobsInES).not.toHaveBeenCalled();
    });

    it('should call autocompleteJobsInES with trimmed prefix and limit', async () => {
      const mockSuggestions = [
        { text: 'ReactJS Developer', type: 'job_title' },
        { text: 'React Native', type: 'completion' },
      ];
      mockAutocompleteJobsInES.mockResolvedValue(mockSuggestions);

      const result = await jobService.autocompleteJobs(' reac ', 5);

      expect(mockAutocompleteJobsInES).toHaveBeenCalledWith('reac', 5);
      expect(result).toEqual(mockSuggestions);
    });
  });

  describe('getJobPostById', () => {
    it('should return job detail when job exists and merge company info', async () => {
      const mockJob = { jobId, title: 'Job 1', companyId };
      mockJobPostRepository.findById.mockResolvedValue(mockJob);
      mockCompanyConsumer.getCompanyById.mockResolvedValue({
        companyId,
        companyName: 'FPT Software',
        logo: 'https://logo.png',
      });

      const result = await jobService.getJobPostById(jobId);
      expect(result).toMatchObject({
        ...mockJob,
        companyName: 'FPT Software',
        companyLogo: 'https://logo.png',
      });
    });

    it('should throw NotFoundError when job does not exist', async () => {
      mockJobPostRepository.findById.mockResolvedValue(null);

      await expect(jobService.getJobPostById(jobId)).rejects.toThrow('Không tìm thấy tin tuyển dụng');
    });
  });

  describe('updateJobPost', () => {
    it('should throw NotFoundError if job does not exist', async () => {
      mockJobPostRepository.findById.mockResolvedValue(null);

      await expect(jobService.updateJobPost(jobId, userId, {})).rejects.toThrow('Không tìm thấy tin tuyển dụng');
    });

    it('should throw ForbiddenError if user is not the owner', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId: otherUserId });

      await expect(jobService.updateJobPost(jobId, userId, {})).rejects.toThrow('Bạn không có quyền chỉnh sửa');
    });

    it('should throw ForbiddenError if job is AUTO_HIDDEN or BANNED', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId, status: 'AUTO_HIDDEN' });

      await expect(jobService.updateJobPost(jobId, userId, { title: 'New' })).rejects.toThrow(
        'Tin tuyển dụng đang bị tạm ẩn hoặc cấm do vi phạm quy định'
      );

      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId, status: 'BANNED' });

      await expect(jobService.updateJobPost(jobId, userId, { title: 'New' })).rejects.toThrow(
        'Tin tuyển dụng đang bị tạm ẩn hoặc cấm do vi phạm quy định'
      );
    });

    it('should throw ForbiddenError if recruiter tries to set status to BANNED or AUTO_HIDDEN', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId, status: 'PUBLISHED' });

      await expect(jobService.updateJobPost(jobId, userId, { status: 'BANNED' })).rejects.toThrow(
        'Chỉ quản trị viên mới có quyền chuyển tin tuyển dụng sang trạng thái tạm ẩn hoặc bị cấm'
      );
    });

    it('should allow recruiter in the same company to update job even if not original creator', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId: otherUserId, companyId, status: 'PUBLISHED' });
      mockCompanyConsumer.getCompanyIdByUserId.mockResolvedValue(companyId);
      mockJobPostRepository.update.mockResolvedValue({ jobId, title: 'Updated By Colleague', status: 'PUBLISHED' });

      const result = await jobService.updateJobPost(jobId, userId, { title: 'Updated By Colleague' });

      expect(result.title).toBe('Updated By Colleague');
      expect(mockJobPostRepository.update).toHaveBeenCalledTimes(1);
    });

    it('should update job and sync to Elasticsearch if user is the owner', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId });
      mockJobPostRepository.update.mockResolvedValue({ jobId, title: 'Updated Title' });

      const result = await jobService.updateJobPost(jobId, userId, {
        title: 'Updated Title',
        specializationIds: ['spec-1'],
        deadline: '2026-12-31',
      });

      expect(mockJobPostRepository.update).toHaveBeenCalledWith(
        jobId,
        expect.objectContaining({
          title: 'Updated Title',
          deadline: expect.any(Date),
        }),
        ['spec-1']
      );
      expect(mockIndexJob).toHaveBeenCalledWith(result);
      expect(result.title).toBe('Updated Title');
    });
  });

  describe('updateJobPostStatus', () => {
    it('does not publish an incomplete draft', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId, title: 'Backend developer', status: 'DRAFT' });

      await expect(jobService.updateJobPostStatus(jobId, userId, 'PUBLISHED')).rejects.toThrow('province');
      expect(mockJobPostRepository.updateStatus).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenError if user is not owner', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId: otherUserId });

      await expect(
        jobService.updateJobPostStatus(jobId, userId, 'PUBLISHED')
      ).rejects.toThrow('Bạn không có quyền thay đổi trạng thái');
    });

    it('should throw ForbiddenError if current job status is AUTO_HIDDEN or BANNED for non-ADMIN', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId, status: 'AUTO_HIDDEN' });

      await expect(jobService.updateJobPostStatus(jobId, userId, 'PUBLISHED', 'RECRUITER')).rejects.toThrow(
        'Tin tuyển dụng đang bị tạm ẩn hoặc cấm do vi phạm quy định'
      );

      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId, status: 'BANNED' });

      await expect(jobService.updateJobPostStatus(jobId, userId, 'PUBLISHED', 'RECRUITER')).rejects.toThrow(
        'Tin tuyển dụng đang bị tạm ẩn hoặc cấm do vi phạm quy định'
      );
    });

    it('should throw ForbiddenError if RECRUITER attempts to set status to BANNED or AUTO_HIDDEN', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId, status: 'PUBLISHED' });

      await expect(jobService.updateJobPostStatus(jobId, userId, 'BANNED', 'RECRUITER')).rejects.toThrow(
        'Chỉ quản trị viên mới có quyền chuyển tin tuyển dụng sang trạng thái tạm ẩn hoặc bị cấm'
      );

      await expect(jobService.updateJobPostStatus(jobId, userId, 'AUTO_HIDDEN', 'RECRUITER')).rejects.toThrow(
        'Chỉ quản trị viên mới có quyền chuyển tin tuyển dụng sang trạng thái tạm ẩn hoặc bị cấm'
      );
    });

    it('should allow ADMIN to set BANNED or AUTO_HIDDEN and delete job from ES', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId: otherUserId, status: 'PUBLISHED' });
      mockJobPostRepository.updateStatus.mockResolvedValue({ jobId, status: 'BANNED' });

      const banned = await jobService.updateJobPostStatus(jobId, userId, 'BANNED', 'ADMIN');

      expect(banned.status).toBe('BANNED');
      expect(mockJobPostRepository.updateStatus).toHaveBeenCalledWith(jobId, 'BANNED');
      expect(mockDeleteJobFromES).toHaveBeenCalledWith(jobId);

      jest.clearAllMocks();
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId: otherUserId, status: 'PUBLISHED' });
      mockJobPostRepository.updateStatus.mockResolvedValue({ jobId, status: 'AUTO_HIDDEN' });

      await jobService.updateJobPostStatus(jobId, userId, 'AUTO_HIDDEN', 'ADMIN');
      expect(mockDeleteJobFromES).toHaveBeenCalledWith(jobId);
    });

    const expectPublishedSync = (result) => {
      expect(result.status).toBe('PUBLISHED');
      expect(mockJobPostRepository.updateStatus).toHaveBeenCalledWith(jobId, 'PUBLISHED');
      expect(mockUpdateJobInES).toHaveBeenCalledWith(
        jobId,
        expect.objectContaining({ status: 'PUBLISHED' })
      );
    };

    it('should allow ADMIN to restore AUTO_HIDDEN or BANNED job back to PUBLISHED and re-index in ES', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId: otherUserId, status: 'AUTO_HIDDEN' });
      const restored = { jobId, status: 'PUBLISHED', title: 'Restored Job' };
      mockJobPostRepository.updateStatus.mockResolvedValue(restored);

      const result = await jobService.updateJobPostStatus(jobId, userId, 'PUBLISHED', 'ADMIN');
      expect(result.status).toBe('PUBLISHED');
      expect(mockJobPostRepository.updateStatus).toHaveBeenCalledWith(jobId, 'PUBLISHED');
      expect(mockIndexJob).toHaveBeenCalledWith(restored);

      jest.clearAllMocks();
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId: otherUserId, status: 'BANNED' });
      mockJobPostRepository.updateStatus.mockResolvedValue(restored);

      const unbanned = await jobService.updateJobPostStatus(jobId, userId, 'PUBLISHED', 'ADMIN');
      expect(unbanned.status).toBe('PUBLISHED');
      expect(mockIndexJob).toHaveBeenCalledWith(restored);
    });

    it('should delete job from ES when status changes to DRAFT', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId, status: 'PUBLISHED' });
      mockJobPostRepository.updateStatus.mockResolvedValue({ jobId, status: 'DRAFT' });

      await jobService.updateJobPostStatus(jobId, userId, 'DRAFT', 'RECRUITER');

      expect(mockDeleteJobFromES).toHaveBeenCalledWith(jobId);
    });

    it('should update status and sync to Elasticsearch when user is owner', async () => {
      mockJobPostRepository.findById.mockResolvedValue({ jobId, userId });
      mockJobPostRepository.updateStatus.mockResolvedValue({ jobId, status: 'PUBLISHED' });

      const result = await jobService.updateJobPostStatus(jobId, userId, 'PUBLISHED');
      expectPublishedSync(result);
    });
  });
});
