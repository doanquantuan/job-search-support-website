import companyRepository from '../repositories/company.repository.js';
import companyEvents from '../events/company.events.js';
import { ConflictError, BadRequestError, NotFoundError } from '#shared/utils/errors.util.js';
import { publish } from '#shared/rabbitmq/publisher.js';
import fileService from './file.service.js';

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
  _getJobServiceBaseUrl() {
    if (process.env.JOB_SERVICE_URL) {
      return process.env.JOB_SERVICE_URL.replace(/\/+$/, '');
    }
    const currentPort = String(process.env.PORT || '5003');
    return currentPort === '5003' ? 'http://localhost:5004' : 'http://localhost:5003';
  }

  /**
   * Helper format dữ liệu company trả về
   */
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

  async getCompanyFilters() {
    return companyRepository.findPublicFilterOptions();
  }

  // Lấy danh sách công ty hỗ trợ tìm kiếm, lọc và phân trang
  async getCompanies({
    page = 1,
    limit = 10,
    search,
    province,
    location,
    industry,
    industries,
    size,
    sizes,
    companySize,
    verificationStatus,
    sortBy = 'default',
    order = 'desc',
  } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const where = {};

    // Mặc định công khai: chỉ lấy các công ty đã được phê duyệt xác thực (APPROVED)
    // Nếu truyền ALL hoặc status cụ thể thì áp dụng filter tương ứng
    if (verificationStatus && verificationStatus !== 'ALL') {
      where.verificationStatus = verificationStatus;
    } else if (!verificationStatus) {
      where.verificationStatus = 'APPROVED';
    }

    if (search && search.trim()) {
      const query = search.trim();
      where.OR = [
        { companyName: { contains: query, mode: 'insensitive' } },
        { taxCode: { contains: query, mode: 'insensitive' } },
        { province: { contains: query, mode: 'insensitive' } },
        { email: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { industry: { contains: query, mode: 'insensitive' } },
      ];
    }

    // Lọc theo tỉnh / thành phố (province hoặc location)
    const effectiveProvince = province || location;
    if (effectiveProvince && effectiveProvince.trim() && effectiveProvince !== 'all') {
      where.province = { contains: effectiveProvince.trim(), mode: 'insensitive' };
    }

    // Lọc theo ngành nghề
    if (industries?.length) {
      where.industry = { in: industries, mode: 'insensitive' };
    } else if (industry && industry.trim()) {
      where.industry = { contains: industry.trim(), mode: 'insensitive' };
    }

    // Lọc theo quy mô
    const effectiveSize = size || companySize;
    if (sizes?.length) {
      where.companySize = { in: sizes };
    } else if (effectiveSize) {
      where.companySize = effectiveSize;
    }

    // Sắp xếp
    let orderBy = { createdAt: order };
    if (sortBy === 'companyName' || sortBy === 'name') {
      orderBy = { companyName: order };
    } else if (sortBy === 'views') {
      orderBy = { viewCount: 'desc' };
    } else if (sortBy === 'createdAt') {
      orderBy = { createdAt: order };
    }

    const { companies, total } = await companyRepository.findAndCountAll({
      where,
      skip,
      take: limitNum,
      orderBy: [orderBy, { companyId: 'asc' }],
    });

    const totalPages = Math.ceil(total / limitNum) || 1;

    let countsMap = {};
    if (companies.length > 0) {
      try {
        const cIds = companies.map((c) => c.companyId).join(',');
        const jobServiceBaseUrl = this._getJobServiceBaseUrl();
        const countsRes = await fetch(`${jobServiceBaseUrl}/api/v1/jobs/internal/company-counts?companyIds=${cIds}`);
        if (countsRes.ok) {
          const countsJson = await countsRes.json();
          countsMap = countsJson.data || {};
        }
      } catch (_err) {
      }
    }

    const formattedCompanies = companies.map((c) => {
      const latestLicense = Array.isArray(c.documents) && c.documents.length > 0
        ? c.documents.find((d) => d.documentType === 'BUSINESS_LICENSE') || c.documents[0]
        : null;
      const latestVerification = Array.isArray(c.verifications) && c.verifications.length > 0
        ? c.verifications[0]
        : null;

      return {
        id: c.companyId,
        companyId: c.companyId,
        name: c.companyName,
        companyName: c.companyName,
        taxCode: c.taxCode || null,
        logo: c.logo,
        environmentImages: Array.isArray(c.environmentImages) ? c.environmentImages : [],
        coverImage: Array.isArray(c.environmentImages) && c.environmentImages.length > 0 ? c.environmentImages[0] : null,
        industry: c.industry,
        size: c.companySize,
        companySize: c.companySize,
        description: c.description,
        website: c.website,
        email: c.email,
        phone: c.phone,
        province: c.province,
        location: c.province,
        address: c.address,
        foundedYear: c.foundedYear || null,
        founded: c.foundedYear ? String(c.foundedYear) : null,
        verificationStatus: c.verificationStatus,
        hasLicenseDocument: Boolean(latestLicense?.fileUrl),
        licenseFileName: latestLicense?.fileName || null,
        latestVerification: latestVerification
          ? {
              status: latestVerification.status,
              rejectionReason: latestVerification.rejectionReason || null,
              adminNote: latestVerification.adminNote || null,
              verifiedAt: latestVerification.verifiedAt || null,
            }
          : null,
        viewCount: c.viewCount ?? 0,
        activeJobsCount: countsMap[c.companyId] || 0,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      };
    });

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

  // Xem hồ sơ công khai
  async getPublicCompanyProfile(companyId) {
    const company = await companyRepository.findById(companyId);
    if (!company) {
      throw new NotFoundError('Không tìm thấy thông tin doanh nghiệp này.');
    }

    let activeJobsCount = 0;
    try {
      const jobServiceBaseUrl = this._getJobServiceBaseUrl();
      const countRes = await fetch(`${jobServiceBaseUrl}/api/v1/jobs/internal/company/${companyId}/count`);
      if (countRes.ok) {
        const countJson = await countRes.json();
        activeJobsCount = countJson.data?.activeJobsCount || 0;
      }
    } catch (_err) {
    }

    return {
      id: company.companyId,
      companyId: company.companyId,
      name: company.companyName,
      companyName: company.companyName,
      companySize: company.companySize,
      size: company.companySize,
      industry: company.industry,
      description: company.description,
      logo: company.logo,
      environmentImages: Array.isArray(company.environmentImages) ? company.environmentImages : [],
      website: company.website,
      email: company.email,
      phone: company.phone,
      province: company.province,
      location: company.province,
      address: company.address,
      foundedYear: company.foundedYear || null,
      founded: company.foundedYear ? String(company.foundedYear) : null,
      verificationStatus: company.verificationStatus,
      activeJobsCount,
      createdAt: company.createdAt,
      updatedAt: company.updatedAt,
    };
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
