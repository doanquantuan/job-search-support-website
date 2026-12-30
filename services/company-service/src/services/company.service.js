import companyRepository from '../repositories/company.repository.js';
import companyEvents from '../events/company.events.js';
import { ConflictError, BadRequestError, NotFoundError } from '#shared/utils/errors.util.js';
import { publish } from '#shared/rabbitmq/publisher.js';
import fileService from './file.service.js';
import { resolveIndustryTerms } from '../constants/industryGroups.js';
import {
  fetchCompanyJobCountsMap,
  fetchSingleCompanyJobCount,
} from '../utils/jobCounts.util.js';

const NOTIFICATION_EXCHANGE = process.env.NOTIFICATION_EXCHANGE || 'job_search_topic_exchange';

const publishNotificationEvent = async (routingKey, data) => {
  if (process.env.NODE_ENV === 'test') {
    return;
  }
  try {
    await publish({
      exchange: NOTIFICATION_EXCHANGE,
      routingKey,
      data,
    });
    console.log(`[company-service] Đã phát sự kiện thông báo [${routingKey}] cho recipientId=${data.recipientId}`);
  } catch (error) {
    console.warn(`[company-service] Bỏ qua lỗi phát RabbitMQ event (${routingKey}):`, error.message);
  }
};

class CompanyService {
  // Helper format dữ liệu company trả về
  _formatCompanyResponse(company) {
    if (!company) return null;

    const latestVerification = company.verifications && company.verifications.length > 0
      ? company.verifications[0]
      : null;

    const latestLicense = company.documents && company.documents.length > 0
      ? company.documents.find((d) => d.documentType === 'BUSINESS_LICENSE') || company.documents[0]
      : null;

    return {
      companyId: company.companyId,
      recruiterId: company.recruiterId,
      companyName: company.companyName,
      taxCode: company.taxCode,
      companySize: company.companySize,
      industry: company.industry,
      description: company.description,
      logo: company.logo,
      environmentImages: Array.isArray(company.environmentImages) ? company.environmentImages : [],
      website: company.website,
      email: company.email,
      phone: company.phone,
      province: company.province,
      address: company.address,
      workingDays: company.workingDays ?? null,
      foundedYear: company.foundedYear || null,
      founded: company.foundedYear ? String(company.foundedYear) : null,
      verificationStatus: company.verificationStatus,
      viewCount: company.viewCount ?? 0,
      documents: company.documents || [],
      latestDocument: latestLicense || null,
      verificationHistory: company.verifications || [],
      latestVerification: latestVerification || null,
      createdAt: company.createdAt,
      updatedAt: company.updatedAt,
    };
  }

  // Đăng ký xác thực doanh nghiệp
  async registerVerification(recruiterId, data, file) {
    if (!file) {
      throw new BadRequestError('Vui lòng tải lên tệp giấy phép kinh doanh hợp lệ (PDF, JPG, PNG, WEBP)');
    }

    try {
      // 1. Kiểm tra Recruiter đã đăng ký công ty chưa
      const existingCompany = await companyRepository.findByRecruiterId(recruiterId);
      if (existingCompany) {
        if (['PENDING', 'APPROVED'].includes(existingCompany.verificationStatus)) {
          throw new ConflictError(
            `Bạn đã đăng ký doanh nghiệp '${existingCompany.companyName}' và hồ sơ đang ở trạng thái ${existingCompany.verificationStatus}. Không thể tạo thêm doanh nghiệp mới.`
          );
        }
      }

      // 2. Kiểm tra taxCode không trùng
      const existingTax = await companyRepository.findByTaxCode(data.taxCode);
      if (existingTax) {
        throw new ConflictError(`Mã số thuế '${data.taxCode}' đã được đăng ký bởi doanh nghiệp '${existingTax.companyName}'.`);
      }

      // 3. Upload tài liệu giấy phép lên R2
      const uploadResult = await fileService.uploadDocument({
        filePath: file.path,
        originalname: file.originalname,
        mimetype: file.mimetype,
        subfolder: 'licenses',
      });

      const companyData = {
        recruiterId,
        companyName: data.companyName,
        taxCode: data.taxCode,
        companySize: data.companySize,
        industry: data.industry,
        description: data.description || null,
        website: data.website || null,
        email: data.email,
        phone: data.phone,
        province: data.province,
        address: data.address,
        verificationStatus: 'PENDING',
      };

      const documentData = {
        fileName: file.originalname,
        fileUrl: uploadResult.url,
        fileType: file.mimetype,
        fileSize: uploadResult.size || file.size,
        documentType: 'BUSINESS_LICENSE',
      };

      // 4. Lưu vào cơ sở dữ liệu
      const newCompany = await companyRepository.createCompany({ companyData, documentData });

      companyEvents.emit('verification.submitted', {
        companyId: newCompany.companyId,
        recruiterId,
        companyName: newCompany.companyName,
        taxCode: newCompany.taxCode,
        submittedAt: newCompany.createdAt,
      });

      return this._formatCompanyResponse(newCompany);
    } finally {
      // Xóa file tạm
      if (file?.path) {
        fileService.cleanupTempFile(file.path);
      }
    }
  }

  // Xem trạng thái xác thực doanh nghiệp
  async getVerificationStatus(recruiterId) {
    const company = await companyRepository.findByRecruiterId(recruiterId);
    if (!company) {
      return {
        companyId: null,
        companyName: null,
        taxCode: null,
        verificationStatus: 'NOT_REGISTERED',
        rejectionReason: null,
        adminNote: null,
        verifiedAt: null,
        submittedAt: null,
        updatedAt: null,
        canUpdate: false,
        canRegister: true,
      };
    }

    const latestVerification = company.verifications && company.verifications.length > 0
      ? company.verifications[0]
      : null;

    return {
      companyId: company.companyId,
      companyName: company.companyName,
      taxCode: company.taxCode,
      verificationStatus: company.verificationStatus,
      rejectionReason: latestVerification?.rejectionReason || null,
      adminNote: latestVerification?.adminNote || null,
      verifiedAt: latestVerification?.verifiedAt || null,
      submittedAt: company.createdAt,
      updatedAt: company.updatedAt,
      canUpdate: ['REJECTED', 'ADDITIONAL_INFO_REQUIRED'].includes(company.verificationStatus),
      canRegister: false,
    };
  }

  // Cập nhật hồ sơ xác thực doanh nghiệp
  async updateVerificationProfile(recruiterId, data, file) {
    const company = await companyRepository.findByRecruiterId(recruiterId);
    if (!company) {
      throw new NotFoundError('Bạn chưa đăng ký hồ sơ doanh nghiệp nào. Vui lòng đăng ký xác thực trước.');
    }

    if (!['REJECTED', 'ADDITIONAL_INFO_REQUIRED'].includes(company.verificationStatus)) {
      throw new BadRequestError(
        `Không thể cập nhật hồ sơ khi trạng thái là '${company.verificationStatus}'. Chỉ cho phép khi hồ sơ bị từ chối (REJECTED) hoặc yêu cầu bổ sung (ADDITIONAL_INFO_REQUIRED).`
      );
    }

    if (data.taxCode && data.taxCode !== company.taxCode) {
      const existingTax = await companyRepository.findByTaxCode(data.taxCode);
      if (existingTax) {
        throw new ConflictError(`Mã số thuế '${data.taxCode}' đã được đăng ký bởi doanh nghiệp '${existingTax.companyName}'.`);
      }
    }

    try {
      const companyUpdateData = {};
      if (data.companyName !== undefined) companyUpdateData.companyName = data.companyName;
      if (data.taxCode !== undefined) companyUpdateData.taxCode = data.taxCode;
      if (data.companySize !== undefined) companyUpdateData.companySize = data.companySize;
      if (data.industry !== undefined) companyUpdateData.industry = data.industry;
      if (data.description !== undefined) companyUpdateData.description = data.description || null;
      if (data.website !== undefined) companyUpdateData.website = data.website || null;
      if (data.email !== undefined) companyUpdateData.email = data.email;
      if (data.phone !== undefined) companyUpdateData.phone = data.phone;
      if (data.province !== undefined) companyUpdateData.province = data.province;
      if (data.address !== undefined) companyUpdateData.address = data.address;

      const rawFounded = data.foundedYear !== undefined ? data.foundedYear : data.founded;
      if (rawFounded !== undefined) {
        if (rawFounded === null || rawFounded === '') {
          companyUpdateData.foundedYear = null;
        } else {
          const parsed = parseInt(rawFounded, 10);
          companyUpdateData.foundedYear = isNaN(parsed) ? null : parsed;
        }
      }

      let documentData = null;
      if (file) {
        const uploadResult = await fileService.uploadDocument({
          filePath: file.path,
          originalname: file.originalname,
          mimetype: file.mimetype,
          subfolder: 'licenses',
        });

        documentData = {
          fileName: file.originalname,
          fileUrl: uploadResult.url,
          fileType: file.mimetype,
          fileSize: uploadResult.size || file.size,
          documentType: 'BUSINESS_LICENSE',
        };
      }

      const updatedCompany = await companyRepository.updateCompanyVerification({
        companyId: company.companyId,
        companyData: companyUpdateData,
        documentData,
      });

      companyEvents.emit('verification.submitted', {
        companyId: updatedCompany.companyId,
        recruiterId,
        companyName: updatedCompany.companyName,
        taxCode: updatedCompany.taxCode,
        submittedAt: updatedCompany.updatedAt,
        isResubmission: true,
      });

      return this._formatCompanyResponse(updatedCompany);
    } finally {
      if (file?.path) {
        fileService.cleanupTempFile(file.path);
      }
    }
  }

  // Xem thông tin nội bộ (Recruiter)
  async getMyCompany(recruiterId) {
    const company = await companyRepository.findByRecruiterId(recruiterId);
    if (!company) {
      throw new NotFoundError('Bạn chưa đăng ký hồ sơ doanh nghiệp nào');
    }

    return this._formatCompanyResponse(company);
  }

  _formatPublicCompany(c, activeJobsCount = 0) {
    if (!c) return null;
    const environmentImages = Array.isArray(c.environmentImages) ? c.environmentImages : [];
    return {
      id: c.companyId,
      companyId: c.companyId,
      name: c.companyName,
      companyName: c.companyName,
      logo: c.logo || null,
      environmentImages,
      coverImage: environmentImages.length > 0 ? environmentImages[0] : null,
      industry: c.industry,
      size: c.companySize,
      companySize: c.companySize,
      description: c.description,
      website: c.website,
      province: c.province,
      location: c.province,
      address: c.address,
      foundedYear: c.foundedYear || null,
      founded: c.foundedYear ? String(c.foundedYear) : null,
      verificationStatus: c.verificationStatus,
      viewCount: c.viewCount ?? 0,
      activeJobsCount,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    };
  }

  _formatAdminCompany(c, activeJobsCount = 0) {
    if (!c) return null;
    const environmentImages = Array.isArray(c.environmentImages) ? c.environmentImages : [];
    const latestLicense =
      Array.isArray(c.documents) && c.documents.length > 0
        ? c.documents.find((d) => d.documentType === 'BUSINESS_LICENSE') || c.documents[0]
        : null;
    const latestVerification =
      Array.isArray(c.verifications) && c.verifications.length > 0 ? c.verifications[0] : null;

    return {
      id: c.companyId,
      companyId: c.companyId,
      recruiterId: c.recruiterId,
      name: c.companyName,
      companyName: c.companyName,
      logo: c.logo || null,
      environmentImages,
      industry: c.industry,
      size: c.companySize,
      companySize: c.companySize,
      description: c.description,
      website: c.website,
      email: c.email,
      phone: c.phone,
      taxCode: c.taxCode,
      province: c.province,
      location: c.province,
      address: c.address,
      foundedYear: c.foundedYear || null,
      founded: c.foundedYear ? String(c.foundedYear) : null,
      verificationStatus: c.verificationStatus,
      hasLicenseDocument: Boolean(latestLicense?.fileUrl),
      licenseFileName: latestLicense?.fileName || null,
      viewCount: c.viewCount ?? 0,
      activeJobsCount,
      latestVerification: latestVerification
        ? {
            verificationId: latestVerification.verificationId,
            status: latestVerification.status,
            rejectionReason: latestVerification.rejectionReason || null,
            adminNote: latestVerification.adminNote || null,
            verifiedBy: latestVerification.verifiedBy || null,
            verifiedAt: latestVerification.verifiedAt || null,
            createdAt: latestVerification.createdAt || null,
          }
        : null,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    };
  }

  _normalizeQueryFilters({
    search,
    keyword,
    province,
    location,
    industry,
    industries,
    industryGroup,
    size,
    companySize,
    sizes,
  }) {
    const effectiveSearch = (search || keyword || '').trim() || undefined;
    const rawProvince = (province || location || '').trim();
    const effectiveProvince =
      rawProvince && rawProvince.toLowerCase() !== 'all' ? rawProvince : undefined;

    const rawIndustries = [
      ...(Array.isArray(industries) ? industries : []),
      industryGroup,
      industry,
    ].filter(Boolean);
    const industryTermGroups = resolveIndustryTerms(rawIndustries);

    const rawSizes = [...(Array.isArray(sizes) ? sizes : []), size, companySize].filter(Boolean);
    const effectiveSizes = [...new Set(rawSizes)];

    return {
      effectiveSearch,
      effectiveProvince,
      industryTermGroups,
      effectiveSizes,
    };
  }

  async getCompanyFilters() {
    return companyRepository.findPublicFilterOptions();
  }

  // Lấy danh sách công ty công khai (luôn ép APPROVED, hỗ trợ tìm kiếm không dấu, lọc mảng và sắp xếp theo số việc làm)
  async getCompanies({
    page = 1,
    limit = 10,
    search,
    keyword,
    province,
    location,
    industry,
    industries,
    industryGroup,
    size,
    companySize,
    sizes,
    sortBy = 'default',
    order = 'desc',
  } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const { effectiveSearch, effectiveProvince, industryTermGroups, effectiveSizes } =
      this._normalizeQueryFilters({
        search,
        keyword,
        province,
        location,
        industry,
        industries,
        industryGroup,
        size,
        companySize,
        sizes,
      });

    let companies = [];
    let total;
    let countsMap = {};

    if (sortBy === 'jobs') {
      const candidates = await companyRepository.findPublicIdsForJobSort({
        search: effectiveSearch,
        province: effectiveProvince,
        industryTermGroups,
        sizes: effectiveSizes,
      });

      total = candidates.length;
      if (candidates.length > 0) {
        countsMap = await fetchCompanyJobCountsMap(candidates.map((c) => c.companyId));
        const sorted = [...candidates].sort((a, b) => {
          const diff = (countsMap[b.companyId] || 0) - (countsMap[a.companyId] || 0);
          if (diff !== 0) return diff;
          const viewDiff = (b.viewCount || 0) - (a.viewCount || 0);
          if (viewDiff !== 0) return viewDiff;
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });
        const pageIds = sorted.slice(skip, skip + limitNum).map((c) => c.companyId);
        companies = await companyRepository.findPublicByIds(pageIds);
      }
    } else {
      const result = await companyRepository.findPublicList({
        search: effectiveSearch,
        province: effectiveProvince,
        industryTermGroups,
        sizes: effectiveSizes,
        skip,
        take: limitNum,
        sortBy,
        order,
      });
      companies = result.companies;
      total = result.total;

      if (companies.length > 0) {
        countsMap = await fetchCompanyJobCountsMap(companies.map((c) => c.companyId));
      }
    }

    const totalPages = Math.ceil(total / limitNum) || 1;
    const formattedCompanies = companies.map((c) =>
      this._formatPublicCompany(c, countsMap[c.companyId] || 0)
    );

    return {
      companies: formattedCompanies,
      data: formattedCompanies,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
      },
    };
  }

  // Lấy danh sách công ty cho Admin (mọi trạng thái + thống kê theo trạng thái)
  async getCompaniesForAdmin({
    page = 1,
    limit = 10,
    search,
    keyword,
    province,
    location,
    industry,
    industries,
    industryGroup,
    size,
    companySize,
    sizes,
    verificationStatus = 'ALL',
    sortBy = 'createdAt',
    order = 'desc',
  } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const { effectiveSearch, effectiveProvince, industryTermGroups, effectiveSizes } =
      this._normalizeQueryFilters({
        search,
        keyword,
        province,
        location,
        industry,
        industries,
        industryGroup,
        size,
        companySize,
        sizes,
      });

    const [{ companies, total }, stats] = await Promise.all([
      companyRepository.findAdminList({
        verificationStatus: verificationStatus || 'ALL',
        search: effectiveSearch,
        province: effectiveProvince,
        industryTermGroups,
        sizes: effectiveSizes,
        skip,
        take: limitNum,
        sortBy,
        order,
      }),
      companyRepository.getVerificationStats(),
    ]);

    const countsMap =
      companies.length > 0
        ? await fetchCompanyJobCountsMap(companies.map((c) => c.companyId))
        : {};

    const totalPages = Math.ceil(total / limitNum) || 1;
    const formattedCompanies = companies.map((c) =>
      this._formatAdminCompany(c, countsMap[c.companyId] || 0)
    );

    return {
      companies: formattedCompanies,
      data: formattedCompanies,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
      },
      stats,
    };
  }

  // Gợi ý nhanh tên công ty (Autocomplete)
  async suggestCompanies(query, limit = 5) {
    const trimmed = query?.trim();
    if (!trimmed) return [];
    const safeLimit = Math.min(10, Math.max(1, parseInt(limit, 10) || 5));
    return companyRepository.suggestPublicCompanies(trimmed, safeLimit);
  }

  async recordCompanyView(companyId) {
    try {
      return await companyRepository.incrementViewCount(companyId);
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundError('Không tìm thấy hồ sơ doanh nghiệp');
      }
      throw error;
    }
  }

  // Xem hồ sơ công khai (chỉ trả APPROVED cho khách; Admin & Recruiter sở hữu xem được mọi trạng thái)
  async getPublicCompanyProfile(companyId, requester = null) {
    const company = await companyRepository.findById(companyId);
    if (!company) {
      throw new NotFoundError('Không tìm thấy thông tin doanh nghiệp này.');
    }

    if (company.verificationStatus !== 'APPROVED') {
      const requesterId = requester?.userId || requester?.id;
      const isAdmin = requester?.role === 'ADMIN';
      const isOwner = requester?.role === 'RECRUITER' && requesterId === company.recruiterId;
      if (!isAdmin && !isOwner) {
        throw new NotFoundError('Không tìm thấy thông tin doanh nghiệp này.');
      }
    }

    const activeJobsCount = await fetchSingleCompanyJobCount(companyId);
    return this._formatPublicCompany(company, activeJobsCount);
  }

  // Cập nhật thông tin doanh nghiệp (Profile + Logo + Ảnh môi trường)
  async updateMyCompany(recruiterId, data, filesOrSingleFile = {}) {
    const MAX_ENVIRONMENT_IMAGES = 10;
    const company = await companyRepository.findByRecruiterId(recruiterId);
    if (!company) {
      throw new NotFoundError('Bạn chưa đăng ký hồ sơ doanh nghiệp nào.');
    }

    // Hỗ trợ tương thích cả object req.files ({ logo, environments }) lẫn single file
    const logoFile = filesOrSingleFile?.path
      ? filesOrSingleFile
      : filesOrSingleFile?.logo?.[0] || null;
    const environmentFiles = Array.isArray(filesOrSingleFile?.environments)
      ? filesOrSingleFile.environments
      : [];
    const allTempFiles = [logoFile, ...environmentFiles].filter(Boolean);

    const newlyUploadedUrls = [];

    try {
      const companyUpdateData = {};
      if (data.companyName !== undefined) companyUpdateData.companyName = data.companyName;
      if (data.companySize !== undefined) companyUpdateData.companySize = data.companySize;
      if (data.industry !== undefined) companyUpdateData.industry = data.industry;
      if (data.description !== undefined) companyUpdateData.description = data.description || null;
      if (data.website !== undefined) companyUpdateData.website = data.website || null;
      if (data.email !== undefined) companyUpdateData.email = data.email;
      if (data.phone !== undefined) companyUpdateData.phone = data.phone;
      if (data.province !== undefined) companyUpdateData.province = data.province;
      if (data.address !== undefined) companyUpdateData.address = data.address;
      if (data.workingDays !== undefined) companyUpdateData.workingDays = data.workingDays || null;

      const rawFounded = data.foundedYear !== undefined ? data.foundedYear : data.founded;
      if (rawFounded !== undefined) {
        if (rawFounded === null || rawFounded === '') {
          companyUpdateData.foundedYear = null;
        } else {
          const parsed = parseInt(rawFounded, 10);
          companyUpdateData.foundedYear = isNaN(parsed) ? null : parsed;
        }
      }

      const oldLogoUrl = company.logo;
      const currentEnvs = Array.isArray(company.environmentImages) ? company.environmentImages : [];
      const shouldUpdateEnvironments =
        data.retainedEnvironments !== undefined || environmentFiles.length > 0;

      let retainedUrls = currentEnvs;
      let removedEnvUrls = [];

      if (shouldUpdateEnvironments) {
        if (data.retainedEnvironments !== undefined) {
          // Chỉ giữ lại những URL thực sự thuộc danh sách environmentImages hiện có của công ty này (chống chèn URL lạ)
          const requestedList = Array.isArray(data.retainedEnvironments)
            ? data.retainedEnvironments
            : [];
          const ownedSet = new Set(currentEnvs);
          retainedUrls = [...new Set(requestedList.filter((url) => ownedSet.has(url)))];
        }

        if (retainedUrls.length + environmentFiles.length > MAX_ENVIRONMENT_IMAGES) {
          throw new BadRequestError(
            `Mỗi công ty chỉ được lưu tối đa ${MAX_ENVIRONMENT_IMAGES} ảnh môi trường làm việc.`
          );
        }

        removedEnvUrls = currentEnvs.filter((url) => !retainedUrls.includes(url));
      }

      // 1. Xử lý upload Logo mới vào thư mục logo/ trên Public Bucket
      if (logoFile) {
        const uploadedLogo = await fileService.uploadCompanyLogo(logoFile.path);
        newlyUploadedUrls.push(uploadedLogo.url);
        companyUpdateData.logo = uploadedLogo.url;
      }

      // 2. Xử lý upload nhiều ảnh môi trường vào thư mục environments/ trên Public Bucket
      if (shouldUpdateEnvironments) {
        const uploadedEnvUrls = [];
        if (environmentFiles.length > 0) {
          const uploadResults = await Promise.all(
            environmentFiles.map((envFile) =>
              fileService.uploadCompanyEnvironmentImage(envFile.path)
            )
          );
          for (const res of uploadResults) {
            newlyUploadedUrls.push(res.url);
            uploadedEnvUrls.push(res.url);
          }
        }

        companyUpdateData.environmentImages = [...retainedUrls, ...uploadedEnvUrls];
      }

      const updatedCompany = await companyRepository.updateCompany(
        company.companyId,
        companyUpdateData
      );

      // 3. Dọn ảnh cũ / ảnh bị gỡ trên R2 sau khi đã lưu DB thành công
      const filesToDelete = [];
      if (logoFile && oldLogoUrl) {
        filesToDelete.push(oldLogoUrl);
      }
      if (removedEnvUrls.length > 0) {
        filesToDelete.push(...removedEnvUrls);
      }
      if (filesToDelete.length > 0) {
        await fileService.deleteFiles(filesToDelete);
      }

      return this._formatCompanyResponse(updatedCompany);
    } catch (error) {
      // Rollback: xóa các file mới vừa upload lên R2 nếu xảy ra lỗi giữa chừng hoặc lỗi DB
      if (newlyUploadedUrls.length > 0) {
        await fileService.deleteFiles(newlyUploadedUrls);
      }
      throw error;
    } finally {
      // Dọn sạch toàn bộ file tạm trên đĩa
      for (const tempFile of allTempFiles) {
        if (tempFile?.path) {
          fileService.cleanupTempFile(tempFile.path);
        }
      }
    }
  }

  // Lấy Presigned URL xem giấy phép kinh doanh
  async getLicensePresignedUrl(recruiterId) {
    const company = await companyRepository.findByRecruiterId(recruiterId);
    if (!company) {
      return { presignedUrl: null, expiresInSeconds: 0 };
    }

    const licenseDoc = company.documents?.find((d) => d.documentType === 'BUSINESS_LICENSE') || company.documents?.[0];
    if (!licenseDoc || !licenseDoc.fileUrl) {
      return { presignedUrl: null, expiresInSeconds: 0 };
    }

    const presignedUrl = await fileService.getPresignedUrl(licenseDoc.fileUrl, 600);

    return {
      presignedUrl,
      expiresInSeconds: 600,
      fileName: licenseDoc.fileName,
      fileType: licenseDoc.fileType,
    };
  }

  // Admin thẩm duyệt doanh nghiệp (Cấp tick xanh APPROVED hoặc Từ chối REJECTED)
  async verifyCompanyByAdmin(companyId, adminId, { status, rejectionReason, adminNote }) {
    if (!['APPROVED', 'REJECTED', 'ADDITIONAL_INFO_REQUIRED'].includes(status)) {
      throw new BadRequestError('Trạng thái xác thực không hợp lệ (APPROVED, REJECTED, ADDITIONAL_INFO_REQUIRED)');
    }

    if (status === 'REJECTED' && (!rejectionReason || !rejectionReason.trim())) {
      throw new BadRequestError('Vui lòng nêu rõ lý do khi từ chối hồ sơ doanh nghiệp');
    }

    const company = await companyRepository.findById(companyId);
    if (!company) {
      throw new NotFoundError('Không tìm thấy thông tin doanh nghiệp');
    }

    const updated = await companyRepository.updateVerificationStatus(companyId, status, {
      rejectionReason: rejectionReason?.trim(),
      adminNote: adminNote?.trim(),
      verifiedBy: adminId,
    });

    // Phát sự kiện thông báo kết quả xác thực công ty cho Recruiter qua RabbitMQ
    if (company.recruiterId) {
      await publishNotificationEvent('company.verification.status_changed', {
        eventId: `company-verify-${updated.companyId}-${status}-${Date.now()}`,
        recipientId: company.recruiterId,
        companyId: updated.companyId,
        companyName: updated.companyName,
        verificationStatus: status,
        rejectionReason: rejectionReason?.trim() || null,
        adminNote: adminNote?.trim() || null,
        verifiedBy: adminId,
      });
    }

    return {
      message: status === 'APPROVED' ? 'Đã phê duyệt và cấp chứng nhận xác thực cho doanh nghiệp' : 'Đã từ chối hồ sơ doanh nghiệp',
      company: {
        companyId: updated.companyId,
        companyName: updated.companyName,
        verificationStatus: updated.verificationStatus,
      },
    };
  }

  // Admin lấy Presigned URL xem GPKD của bất kỳ công ty nào
  async getCompanyLicenseByAdmin(companyId) {
    const company = await companyRepository.findById(companyId);
    if (!company) {
      throw new NotFoundError('Không tìm thấy thông tin doanh nghiệp.');
    }

    const licenseDoc = company.documents?.find((d) => d.documentType === 'BUSINESS_LICENSE') || company.documents?.[0];
    if (!licenseDoc || !licenseDoc.fileUrl) {
      throw new NotFoundError('Công ty này chưa tải lên tài liệu giấy phép kinh doanh.');
    }

    const presignedUrl = await fileService.getPresignedUrl(licenseDoc.fileUrl, 600);

    return {
      presignedUrl,
      expiresInSeconds: 600,
      fileName: licenseDoc.fileName,
      fileType: licenseDoc.fileType,
    };
  }
}

export default new CompanyService();
export { CompanyService };
