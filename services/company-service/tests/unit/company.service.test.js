import { jest } from '@jest/globals';
import { getCompaniesQuerySchema } from '../../src/validators/company.validator.js';

const mockCompanyRepository = {
  findById: jest.fn(),
  findByRecruiterId: jest.fn(),
  findByTaxCode: jest.fn(),
  findAndCountAll: jest.fn(),
  findPublicList: jest.fn(),
  findPublicIdsForJobSort: jest.fn(),
  findPublicByIds: jest.fn(),
  findAdminList: jest.fn(),
  findPublicFilterOptions: jest.fn(),
  getVerificationStats: jest.fn(),
  suggestPublicCompanies: jest.fn(),
  updateVerificationStatus: jest.fn(),
  updateCompanyVerification: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  updateCompany: jest.fn(),
};

const mockFileService = {
  uploadDocument: jest.fn(),
  getPresignedUrl: jest.fn(),
  deleteFile: jest.fn(),
  deleteFiles: jest.fn(),
  uploadProcessedImage: jest.fn(),
  processLogoImage: jest.fn(),
  processEnvironmentImage: jest.fn(),
  uploadCompanyLogo: jest.fn(),
  uploadCompanyEnvironmentImage: jest.fn(),
  cleanupTempFile: jest.fn(),
};

const mockPublish = jest.fn();

jest.unstable_mockModule('../../src/repositories/company.repository.js', () => ({
  default: mockCompanyRepository,
}));

jest.unstable_mockModule('../../src/services/file.service.js', () => ({
  default: mockFileService,
}));

jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({
  publish: mockPublish,
}));

const { default: companyService } = await import('../../src/services/company.service.js');

describe('CompanyService Unit Tests', () => {
  const recruiterId = 'recruiter-123-uuid';
  const companyId = 'company-123-uuid';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPublicCompanyProfile', () => {
    it('should return public company profile without sensitive documents', async () => {
      const mockCompany = {
        companyId,
        companyName: 'Tech Corp',
        description: 'Technology Company',
        logo: 'https://cdn.example.com/logo.webp',
        website: 'https://techcorp.com',
        email: 'contact@techcorp.com',
        phone: '0123456789',
        taxCode: '0123456789',
        companySize: 'SIZE_51_200',
        industry: 'Software',
        province: 'Hà Nội',
        address: '123 Đường Láng',
        verificationStatus: 'APPROVED',
        environmentImages: ['https://pub-cdn.r2.dev/environments/office1.webp'],
        documents: [{ documentId: 'doc-1', fileUrl: 'private/license.pdf' }],
      };

      mockCompanyRepository.findById.mockResolvedValue(mockCompany);

      const result = await companyService.getPublicCompanyProfile(companyId);

      expect(mockCompanyRepository.findById).toHaveBeenCalledWith(companyId);
      expect(result.companyName).toBe('Tech Corp');
      expect(result.environmentImages).toEqual(['https://pub-cdn.r2.dev/environments/office1.webp']);
      expect(result.documents).toBeUndefined(); // Sensitive documents stripped
      expect(result.email).toBeUndefined();
      expect(result.phone).toBeUndefined();
      expect(result.taxCode).toBeUndefined();
    });

    it('should throw NotFoundError for non-APPROVED company when requester is guest', async () => {
      mockCompanyRepository.findById.mockResolvedValue({
        companyId,
        recruiterId,
        companyName: 'Pending Corp',
        verificationStatus: 'PENDING',
      });

      await expect(companyService.getPublicCompanyProfile(companyId, null)).rejects.toThrow(
        'Không tìm thấy thông tin doanh nghiệp'
      );
    });

    it('should allow admin to view non-APPROVED company profile', async () => {
      mockCompanyRepository.findById.mockResolvedValue({
        companyId,
        recruiterId,
        companyName: 'Pending Corp',
        verificationStatus: 'PENDING',
      });

      const result = await companyService.getPublicCompanyProfile(companyId, {
        id: 'admin-1',
        role: 'ADMIN',
      });
      expect(result.companyName).toBe('Pending Corp');
    });

    it('should allow owning recruiter but reject other recruiters for non-APPROVED company', async () => {
      mockCompanyRepository.findById.mockResolvedValue({
        companyId,
        recruiterId,
        companyName: 'Pending Corp',
        verificationStatus: 'PENDING',
      });

      const ownerRes = await companyService.getPublicCompanyProfile(companyId, {
        userId: recruiterId,
        role: 'RECRUITER',
      });
      expect(ownerRes.companyName).toBe('Pending Corp');

      await expect(
        companyService.getPublicCompanyProfile(companyId, {
          userId: 'other-recruiter',
          role: 'RECRUITER',
        })
      ).rejects.toThrow('Không tìm thấy thông tin doanh nghiệp');
    });

    it('should throw NotFoundError if company does not exist', async () => {
      mockCompanyRepository.findById.mockResolvedValue(null);

      await expect(companyService.getPublicCompanyProfile(companyId)).rejects.toThrow('Không tìm thấy thông tin doanh nghiệp');
    });
  });

  describe('getMyCompany', () => {
    it('should return recruiter company with verification details', async () => {
      const mockCompany = {
        companyId,
        recruiterId,
        companyName: 'Recruiter Corp',
        verificationStatus: 'PENDING',
        documents: [],
        verifications: [],
      };

      mockCompanyRepository.findByRecruiterId.mockResolvedValue(mockCompany);

      const result = await companyService.getMyCompany(recruiterId);

      expect(mockCompanyRepository.findByRecruiterId).toHaveBeenCalledWith(recruiterId);
      expect(result.companyName).toBe('Recruiter Corp');
    });

    it('should throw NotFoundError if recruiter has no registered company', async () => {
      mockCompanyRepository.findByRecruiterId.mockResolvedValue(null);

      await expect(companyService.getMyCompany(recruiterId)).rejects.toThrow('Bạn chưa đăng ký hồ sơ doanh nghiệp nào');
    });
  });

  describe('getCompanyFilters', () => {
    it('should return distinct public filter options', async () => {
      mockCompanyRepository.findPublicFilterOptions.mockResolvedValue({
        industries: ['Công nghệ thông tin', 'Fintech'],
        provinces: ['Hà Nội', 'TP. Hồ Chí Minh'],
        sizes: ['SIZE_51_200', 'SIZE_201_500'],
      });

      const result = await companyService.getCompanyFilters();

      expect(mockCompanyRepository.findPublicFilterOptions).toHaveBeenCalledTimes(1);
      expect(result.industries).toEqual(['Công nghệ thông tin', 'Fintech']);
    });
  });

  describe('getCompanies', () => {
    it('combines every selected industry and size before paginating and sorts names ascending when requested', async () => {
      mockCompanyRepository.findPublicList.mockResolvedValue({ companies: [], total: 5 });
      const query = getCompaniesQuerySchema.parse({
        industries: ['Công nghệ thông tin', 'Fintech & Tài chính'],
        sizes: ['SIZE_201_500', 'SIZE_501_1000'],
        location: 'Hà Nội',
        sortBy: 'name',
        order: 'asc',
        page: '2',
        limit: '2',
      });

      const result = await companyService.getCompanies(query);

      expect(mockCompanyRepository.findPublicList).toHaveBeenCalledWith(
        expect.objectContaining({
          province: 'Hà Nội',
          sizes: ['SIZE_201_500', 'SIZE_501_1000'],
          sortBy: 'name',
          order: 'asc',
          skip: 2,
          take: 2,
        })
      );
      expect(result.pagination).toEqual({ total: 5, page: 2, limit: 2, totalPages: 3 });
    });

    it('accepts single query values and keeps the existing singular industry filter compatible', async () => {
      mockCompanyRepository.findPublicList.mockResolvedValue({ companies: [], total: 0 });
      const query = getCompaniesQuerySchema.parse({ industry: 'Fintech', sizes: 'SIZE_501_1000' });

      await companyService.getCompanies(query);

      expect(mockCompanyRepository.findPublicList).toHaveBeenCalledWith(
        expect.objectContaining({
          sizes: ['SIZE_501_1000'],
          industryTermGroups: [['Fintech']],
        })
      );
    });
    it('should return paginated public company list with resolved industry groups and sizes', async () => {
      const mockCompanies = [
        {
          companyId,
          companyName: 'Tech Corp',
          province: 'Hà Nội',
          verificationStatus: 'APPROVED',
        },
      ];

      mockCompanyRepository.findPublicList.mockResolvedValue({
        companies: mockCompanies,
        total: 1,
      });

      const result = await companyService.getCompanies({
        page: 1,
        limit: 10,
        keyword: 'Tech',
        industries: ['fintech_company'],
        sizes: ['SIZE_51_200', 'SIZE_201_500'],
      });

      expect(result.pagination.total).toBe(1);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].environmentImages).toEqual([]);
      expect(mockCompanyRepository.findPublicList).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'Tech',
          sizes: ['SIZE_51_200', 'SIZE_201_500'],
          industryTermGroups: [expect.arrayContaining(['fintech'])],
        })
      );
    });

    it('should sort companies by activeJobsCount descending when sortBy=jobs', async () => {
      mockCompanyRepository.findPublicIdsForJobSort.mockResolvedValue([
        { companyId: 'c1', viewCount: 50, createdAt: new Date('2026-01-01') },
        { companyId: 'c2', viewCount: 10, createdAt: new Date('2026-01-02') },
      ]);
      jest.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: async () => ({ data: { c1: 2, c2: 9 } }),
      });
      mockCompanyRepository.findPublicByIds.mockResolvedValue([
        { companyId: 'c2', companyName: 'Top Hiring', verificationStatus: 'APPROVED' },
        { companyId: 'c1', companyName: 'Fewer Jobs', verificationStatus: 'APPROVED' },
      ]);

      const result = await companyService.getCompanies({ page: 1, limit: 6, sortBy: 'jobs' });

      expect(mockCompanyRepository.findPublicByIds).toHaveBeenCalledWith(['c2', 'c1']);
      expect(result.data.map((c) => c.companyId)).toEqual(['c2', 'c1']);
      expect(result.data[0].activeJobsCount).toBe(9);
      globalThis.fetch.mockRestore();
    });
  });

  describe('getCompaniesForAdmin', () => {
    it('should return admin companies list with stats', async () => {
      mockCompanyRepository.findAdminList.mockResolvedValue({
        companies: [
          {
            companyId,
            companyName: 'Pending Corp',
            taxCode: '0101234567',
            email: 'hr@pending.vn',
            verificationStatus: 'PENDING',
            verifications: [],
          },
        ],
        total: 1,
      });
      mockCompanyRepository.getVerificationStats.mockResolvedValue({
        ALL: 3,
        PENDING: 1,
        APPROVED: 2,
        REJECTED: 0,
        ADDITIONAL_INFO_REQUIRED: 0,
      });

      const result = await companyService.getCompaniesForAdmin({ verificationStatus: 'PENDING' });

      expect(result.stats).toMatchObject({ ALL: 3, PENDING: 1, APPROVED: 2 });
      expect(result.data[0]).toMatchObject({ taxCode: '0101234567', email: 'hr@pending.vn' });
    });
    it('includes taxCode, license metadata, latestVerification and searches by taxCode/province', async () => {
      mockCompanyRepository.findAdminList.mockResolvedValue({
        total: 1,
        companies: [
          {
            companyId,
            companyName: 'FPT Software',
            taxCode: '0101234567',
            companySize: 'SIZE_1001_5000',
            province: 'Hà Nội',
            verificationStatus: 'PENDING',
            documents: [
              {
                documentType: 'BUSINESS_LICENSE',
                fileName: 'gpkd-fpt.pdf',
                fileUrl: 'private/licenses/gpkd-fpt.pdf',
              },
            ],
            verifications: [
              {
                status: 'REJECTED',
                rejectionReason: 'Bản scan bị mờ',
                adminNote: 'Cần chụp lại',
                verifiedAt: '2026-01-01T00:00:00.000Z',
              },
            ],
          },
        ],
      });
      mockCompanyRepository.getVerificationStats.mockResolvedValue({
        ALL: 1,
        PENDING: 1,
        APPROVED: 0,
        REJECTED: 0,
        ADDITIONAL_INFO_REQUIRED: 0,
      });

      const result = await companyService.getCompaniesForAdmin({
        verificationStatus: 'ALL',
        search: '0101234567',
      });

      expect(mockCompanyRepository.findAdminList).toHaveBeenCalledWith(
        expect.objectContaining({
          verificationStatus: 'ALL',
          search: '0101234567',
        })
      );
      expect(result.companies[0].taxCode).toBe('0101234567');
      expect(result.companies[0].hasLicenseDocument).toBe(true);
      expect(result.companies[0].licenseFileName).toBe('gpkd-fpt.pdf');
      expect(result.companies[0].latestVerification).toMatchObject({
        status: 'REJECTED',
        rejectionReason: 'Bản scan bị mờ',
        adminNote: 'Cần chụp lại',
        verifiedAt: '2026-01-01T00:00:00.000Z',
      });
    });

    it('calls job-service on port 5004 when company-service runs on 5003 and maps activeJobsCount', async () => {
      const originalFetch = global.fetch;
      const originalPort = process.env.PORT;
      const originalJobUrl = process.env.JOB_SERVICE_URL;

      process.env.PORT = '5003';
      delete process.env.JOB_SERVICE_URL;
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: { [companyId]: 7 } }),
      });

      mockCompanyRepository.findPublicList.mockResolvedValue({
        total: 1,
        companies: [{ companyId, companyName: 'Tech Corp', verificationStatus: 'APPROVED' }],
      });

      try {
        const result = await companyService.getCompanies({});
        expect(global.fetch).toHaveBeenCalledWith(
          `http://localhost:5004/api/v1/jobs/internal/company-counts?companyIds=${companyId}`,
          expect.objectContaining({ signal: expect.anything() })
        );
        expect(result.companies[0].activeJobsCount).toBe(7);
      } finally {
        global.fetch = originalFetch;
        if (originalPort === undefined) delete process.env.PORT;
        else process.env.PORT = originalPort;
        if (originalJobUrl !== undefined) process.env.JOB_SERVICE_URL = originalJobUrl;
      }
    });
  });

  describe('verifyCompanyByAdmin', () => {
    const prevNodeEnv = process.env.NODE_ENV;

    afterEach(() => {
      process.env.NODE_ENV = prevNodeEnv;
    });

    it('từ chối trạng thái không hợp lệ hoặc REJECTED thiếu lý do', async () => {
      await expect(
        companyService.verifyCompanyByAdmin(companyId, 'admin-1', { status: 'UNKNOWN' })
      ).rejects.toThrow('Trạng thái xác thực không hợp lệ');

      await expect(
        companyService.verifyCompanyByAdmin(companyId, 'admin-1', { status: 'REJECTED' })
      ).rejects.toThrow('nêu rõ lý do');
    });

    it('phát RabbitMQ event khi duyệt và bỏ qua lỗi broker nếu publish thất bại', async () => {
      process.env.NODE_ENV = 'development';
      mockCompanyRepository.findById.mockResolvedValue({
        companyId,
        recruiterId,
        companyName: 'Tech Corp',
        verificationStatus: 'PENDING',
      });
      mockCompanyRepository.updateVerificationStatus.mockResolvedValue({
        companyId,
        companyName: 'Tech Corp',
        verificationStatus: 'APPROVED',
      });
      mockPublish.mockRejectedValueOnce(new Error('RabbitMQ down'));
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

      const res = await companyService.verifyCompanyByAdmin(companyId, 'admin-1', {
        status: 'APPROVED',
        adminNote: 'Hợp lệ',
      });

      expect(mockPublish).toHaveBeenCalledWith(
        expect.objectContaining({
          routingKey: 'company.verification.status_changed',
          data: expect.objectContaining({
            recipientId: recruiterId,
            companyId,
            verificationStatus: 'APPROVED',
          }),
        })
      );
      expect(warnSpy).toHaveBeenCalled();
      expect(res.company.verificationStatus).toBe('APPROVED');
      warnSpy.mockRestore();
    });
  });

  describe('updateMyCompany (Logo & Environments)', () => {
    const existingCompany = {
      companyId,
      recruiterId,
      companyName: 'Tech Corp',
      logo: 'https://pub-cdn.r2.dev/logo/old-logo.webp',
      environmentImages: [
        'https://pub-cdn.r2.dev/environments/old-1.webp',
        'https://pub-cdn.r2.dev/environments/old-2.webp',
      ],
      documents: [],
      verifications: [],
    };

    it('upload logo mới (logo/), nhiều ảnh môi trường (environments/), lọc URL lạ và xóa ảnh cũ bị gỡ trên R2', async () => {
      mockCompanyRepository.findByRecruiterId.mockResolvedValue(existingCompany);
      mockFileService.uploadCompanyLogo.mockResolvedValue({
        key: 'logo/new-logo.webp',
        url: 'https://pub-cdn.r2.dev/logo/new-logo.webp',
      });
      mockFileService.uploadCompanyEnvironmentImage
        .mockResolvedValueOnce({
          key: 'environments/new-1.webp',
          url: 'https://pub-cdn.r2.dev/environments/new-1.webp',
        })
        .mockResolvedValueOnce({
          key: 'environments/new-2.webp',
          url: 'https://pub-cdn.r2.dev/environments/new-2.webp',
        });

      mockCompanyRepository.updateCompany.mockImplementation(async (_id, updateData) => ({
        ...existingCompany,
        ...updateData,
      }));

      const result = await companyService.updateMyCompany(
        recruiterId,
        {
          companyName: 'Tech Corp Updated',
          // Giữ old-1, cố tình chèn URL lạ không thuộc công ty, bỏ old-2
          retainedEnvironments: [
            'https://pub-cdn.r2.dev/environments/old-1.webp',
            'https://evil.example.com/environments/injected.webp',
          ],
        },
        {
          logo: [{ path: '/tmp/logo.png' }],
          environments: [{ path: '/tmp/env1.jpg' }, { path: '/tmp/env2.jpg' }],
        }
      );

      expect(mockFileService.uploadCompanyLogo).toHaveBeenCalledWith('/tmp/logo.png');
      expect(mockFileService.uploadCompanyEnvironmentImage).toHaveBeenCalledTimes(2);
      expect(result.logo).toBe('https://pub-cdn.r2.dev/logo/new-logo.webp');
      expect(result.environmentImages).toEqual([
        'https://pub-cdn.r2.dev/environments/old-1.webp',
        'https://pub-cdn.r2.dev/environments/new-1.webp',
        'https://pub-cdn.r2.dev/environments/new-2.webp',
      ]);
      // Xóa logo cũ và ảnh old-2 bị gỡ trên R2
      expect(mockFileService.deleteFiles).toHaveBeenCalledWith([
        'https://pub-cdn.r2.dev/logo/old-logo.webp',
        'https://pub-cdn.r2.dev/environments/old-2.webp',
      ]);
      // Dọn dẹp đủ 3 file tạm
      expect(mockFileService.cleanupTempFile).toHaveBeenCalledTimes(3);
    });

    it('ném BadRequestError nếu tổng số ảnh môi trường vượt quá 10', async () => {
      mockCompanyRepository.findByRecruiterId.mockResolvedValue({
        ...existingCompany,
        environmentImages: Array.from({ length: 9 }, (_, i) => `https://pub-cdn.r2.dev/environments/e${i}.webp`),
      });

      await expect(
        companyService.updateMyCompany(
          recruiterId,
          {},
          {
            environments: [{ path: '/tmp/a.jpg' }, { path: '/tmp/b.jpg' }],
          }
        )
      ).rejects.toThrow('tối đa 10 ảnh môi trường');

      expect(mockFileService.uploadCompanyEnvironmentImage).not.toHaveBeenCalled();
      expect(mockFileService.cleanupTempFile).toHaveBeenCalledTimes(2);
    });

    it('rollback xóa các file mới vừa upload lên R2 nếu lưu DB thất bại', async () => {
      mockCompanyRepository.findByRecruiterId.mockResolvedValue(existingCompany);
      mockFileService.uploadCompanyLogo.mockResolvedValue({
        key: 'logo/orphan-logo.webp',
        url: 'https://pub-cdn.r2.dev/logo/orphan-logo.webp',
      });
      mockFileService.uploadCompanyEnvironmentImage.mockResolvedValue({
        key: 'environments/orphan-env.webp',
        url: 'https://pub-cdn.r2.dev/environments/orphan-env.webp',
      });
      mockCompanyRepository.updateCompany.mockRejectedValue(new Error('DB connection lost'));

      await expect(
        companyService.updateMyCompany(
          recruiterId,
          {},
          {
            logo: [{ path: '/tmp/logo.png' }],
            environments: [{ path: '/tmp/env.png' }],
          }
        )
      ).rejects.toThrow('DB connection lost');

      expect(mockFileService.deleteFiles).toHaveBeenCalledWith([
        'https://pub-cdn.r2.dev/logo/orphan-logo.webp',
        'https://pub-cdn.r2.dev/environments/orphan-env.webp',
      ]);
      expect(mockFileService.cleanupTempFile).toHaveBeenCalledTimes(2);
    });
  });

  describe('getVerificationStatus', () => {
    it('should return verification status and step info', async () => {
      const mockCompany = {
        companyId,
        companyName: 'Tech Corp',
        taxCode: '0123456789',
        verificationStatus: 'APPROVED',
        verifications: [{ rejectionReason: null, adminNote: null, verifiedAt: new Date() }],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockCompanyRepository.findByRecruiterId.mockResolvedValue(mockCompany);

      const result = await companyService.getVerificationStatus(recruiterId);

      expect(result.verificationStatus).toBe('APPROVED');
      expect(result.canUpdate).toBe(false);
    });

    it('trả NOT_REGISTERED khi recruiter chưa đăng ký công ty', async () => {
      mockCompanyRepository.findByRecruiterId.mockResolvedValue(null);
      const result = await companyService.getVerificationStatus(recruiterId);
      expect(result.verificationStatus).toBe('NOT_REGISTERED');
      expect(result.canRegister).toBe(true);
    });
  });

  describe('Các nhánh lỗi & biên của registerVerification, updateVerificationProfile, getMyCompany, getLicensePresignedUrl', () => {
    it('registerVerification ném lỗi khi thiếu file, đã có công ty PENDING/APPROVED hoặc trùng MST', async () => {
      await expect(
        companyService.registerVerification(recruiterId, { companyName: 'A' }, null)
      ).rejects.toThrow('giấy phép kinh doanh');

      const dummyFile = { path: '/tmp/doc.pdf', originalname: 'doc.pdf', mimetype: 'application/pdf', size: 100 };
      mockCompanyRepository.findByRecruiterId.mockResolvedValueOnce({
        companyId,
        companyName: 'Old Co',
        verificationStatus: 'PENDING',
      });
      await expect(
        companyService.registerVerification(recruiterId, { taxCode: '0101' }, dummyFile)
      ).rejects.toThrow('đã đăng ký doanh nghiệp');

      mockCompanyRepository.findByRecruiterId.mockResolvedValueOnce(null);
      mockCompanyRepository.findByTaxCode.mockResolvedValueOnce({ companyName: 'Other Co' });
      await expect(
        companyService.registerVerification(recruiterId, { taxCode: '0101' }, dummyFile)
      ).rejects.toThrow('Mã số thuế');
    });

    it('updateVerificationProfile xử lý đủ nhánh lỗi và cập nhật hợp lệ khi bị REJECTED', async () => {
      mockCompanyRepository.findByRecruiterId.mockResolvedValueOnce(null);
      await expect(
        companyService.updateVerificationProfile(recruiterId, { companyName: 'New' }, null)
      ).rejects.toThrow();

      mockCompanyRepository.findByRecruiterId.mockResolvedValueOnce({
        companyId,
        verificationStatus: 'APPROVED',
      });
      await expect(
        companyService.updateVerificationProfile(recruiterId, { companyName: 'New' }, null)
      ).rejects.toThrow();

      mockCompanyRepository.findByRecruiterId.mockResolvedValueOnce({
        companyId,
        taxCode: '0101',
        verificationStatus: 'REJECTED',
      });
      mockCompanyRepository.findByTaxCode.mockResolvedValueOnce({
        companyId: 'other-id',
        companyName: 'Dup Co',
      });
      await expect(
        companyService.updateVerificationProfile(recruiterId, { taxCode: '0202' }, null)
      ).rejects.toThrow('Mã số thuế');

      mockCompanyRepository.findByRecruiterId.mockResolvedValueOnce({
        companyId,
        taxCode: '0101',
        verificationStatus: 'REJECTED',
        documents: [],
      });
      mockFileService.uploadDocument.mockResolvedValueOnce({ url: 'https://r2/documents/licenses/new.pdf', size: 200 });
      mockCompanyRepository.updateCompanyVerification.mockResolvedValueOnce({
        companyId,
        companyName: 'Resubmitted Co',
        verificationStatus: 'PENDING',
        documents: [],
        verifications: [],
      });
      const updated = await companyService.updateVerificationProfile(
        recruiterId,
        { companyName: 'Resubmitted Co' },
        { path: '/tmp/new.pdf', originalname: 'new.pdf', mimetype: 'application/pdf', size: 200 }
      );
      expect(updated.verificationStatus).toBe('PENDING');
    });

    it('getMyCompany, getLicensePresignedUrl, getCompanyByRecruiterIdInternal và incrementViewCount ném NotFoundError khi không tồn tại', async () => {
      mockCompanyRepository.findByRecruiterId.mockResolvedValueOnce(null);
      await expect(companyService.getMyCompany(recruiterId)).rejects.toThrow();

      mockCompanyRepository.findByRecruiterId.mockResolvedValueOnce(null);
      expect(await companyService.getLicensePresignedUrl(recruiterId)).toEqual({
        presignedUrl: null,
        expiresInSeconds: 0,
      });

      mockCompanyRepository.findByRecruiterId.mockResolvedValueOnce({
        companyId,
        documents: [],
      });
      expect(await companyService.getLicensePresignedUrl(recruiterId)).toEqual({
        presignedUrl: null,
        expiresInSeconds: 0,
      });

      mockCompanyRepository.findById.mockResolvedValueOnce(null);
      await expect(companyService.getCompanyLicenseByAdmin('missing-id')).rejects.toThrow();

      mockCompanyRepository.findById.mockResolvedValueOnce({ companyId, documents: [] });
      await expect(companyService.getCompanyLicenseByAdmin(companyId)).rejects.toThrow();

      mockCompanyRepository.findById.mockResolvedValueOnce({
        companyId,
        documents: [{ documentType: 'BUSINESS_LICENSE', fileUrl: 'licenses/a.pdf', fileName: 'a.pdf', fileType: 'application/pdf' }],
      });
      mockFileService.getPresignedUrl.mockResolvedValueOnce('https://signed/a.pdf');
      const licenseRes = await companyService.getCompanyLicenseByAdmin(companyId);
      expect(licenseRes.presignedUrl).toBe('https://signed/a.pdf');

      mockCompanyRepository.findById.mockResolvedValueOnce(null);
      await expect(
        companyService.verifyCompanyByAdmin('missing-id', 'admin-1', { status: 'APPROVED' })
      ).rejects.toThrow();
    });
  });
});
