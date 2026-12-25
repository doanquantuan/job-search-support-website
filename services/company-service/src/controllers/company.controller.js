import companyService from '../services/company.service.js';
import { successResponse } from '#shared/utils/response.util.js';

class CompanyController {
  async registerVerification(req, res, next) {
    try {
      const recruiterId = req.user.userId || req.user.id;
      const data = req.validatedBody;
      const file = req.file;

      const result = await companyService.registerVerification(recruiterId, data, file);

      return successResponse(
        res,
        'Đăng ký xác thực thành công. Hồ sơ đang ở trạng thái chờ kiểm duyệt (PENDING).',
        result,
        201
      );
    } catch (error) {
      next(error);
    }
  }

  async getVerificationStatus(req, res, next) {
    try {
      const recruiterId = req.user.userId || req.user.id;
      const result = await companyService.getVerificationStatus(recruiterId);

      return successResponse(res, 'Lấy trạng thái xác thực thành công.', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async updateVerificationProfile(req, res, next) {
    try {
      const recruiterId = req.user.userId || req.user.id;
      const data = req.validatedBody;
      const file = req.file;

      const result = await companyService.updateVerificationProfile(recruiterId, data, file);

      return successResponse(
        res,
        'Cập nhật hồ sơ xác thực thành công. Hồ sơ đã được nộp lại và đang ở trạng thái chờ kiểm duyệt (PENDING).',
        result,
        200
      );
    } catch (error) {
      next(error);
    }
  }

  async getMyCompany(req, res, next) {
    try {
      const recruiterId = req.user.userId || req.user.id;
      const result = await companyService.getMyCompany(recruiterId);

      return successResponse(res, 'Lấy thông tin doanh nghiệp thành công.', result, 200);
    } catch (error) {
      next(error);
    }
  }

  // Internal endpoint dành cho các microservice khác (job-service, application-service)
  async getCompanyByRecruiterIdInternal(req, res, next) {
    try {
      const { recruiterId } = req.params;
      const company = await companyService.getMyCompany(recruiterId);

      if (!company) {
        return successResponse(res, 'Không tìm thấy công ty của nhà tuyển dụng', null, 200);
      }

      return successResponse(res, 'Lấy thông tin công ty thành công', {
        companyId: company.companyId,
        companyName: company.companyName,
        logo: company.logo,
        verificationStatus: company.verificationStatus,
      }, 200);
    } catch (error) {
      next(error);
    }
  }

  async getCompanyFilters(_req, res, next) {
    try {
      const filters = await companyService.getCompanyFilters();
      return successResponse(res, 'Lấy bộ lọc doanh nghiệp thành công.', filters);
    } catch (error) {
      next(error);
    }
  }

  async getCompanies(req, res, next) {
    try {
      const query = req.validatedQuery || req.query;
      const result = await companyService.getCompanies(query);

      return successResponse(res, 'Lấy danh sách doanh nghiệp thành công.', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async getCompaniesForAdmin(req, res, next) {
    try {
      const query = req.validatedQuery || req.query;
      const result = await companyService.getCompaniesForAdmin(query);

      return successResponse(res, 'Lấy danh sách doanh nghiệp quản trị thành công.', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async suggestCompanies(req, res, next) {
    try {
      const { q, limit } = req.validatedQuery || req.query;
      const suggestions = await companyService.suggestCompanies(q, limit);

      return successResponse(res, 'Gợi ý doanh nghiệp thành công.', suggestions, 200);
    } catch (error) {
      next(error);
    }
  }

  async getPublicCompanyProfile(req, res, next) {
    try {
      const { id } = req.params;
      const result = await companyService.getPublicCompanyProfile(id, req.user || null);

      return successResponse(res, 'Lấy hồ sơ doanh nghiệp thành công.', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async recordCompanyView(req, res, next) {
    try {
      const { id } = req.params;
      const result = await companyService.recordCompanyView(id);

      return successResponse(res, 'Ghi nhận lượt xem doanh nghiệp thành công.', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async updateMyCompany(req, res, next) {
    try {
      const recruiterId = req.user.userId || req.user.id;
      const data = req.validatedBody;
      const files = req.files || (req.file ? { logo: [req.file] } : {});

      const result = await companyService.updateMyCompany(recruiterId, data, files);

      return successResponse(res, 'Cập nhật thông tin doanh nghiệp thành công.', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async getLicensePresignedUrl(req, res, next) {
    try {
      const recruiterId = req.user.userId || req.user.id;
      const result = await companyService.getLicensePresignedUrl(recruiterId);

      return successResponse(
        res,
        'Lấy đường dẫn xem giấy phép kinh doanh thành công. Đường dẫn có hiệu lực trong 10 phút.',
        result,
        200
      );
    } catch (error) {
      next(error);
    }
  }

  // Admin thẩm duyệt doanh nghiệp
  async verifyCompanyByAdmin(req, res, next) {
    try {
      const { id } = req.params;
      const adminId = req.user?.id || req.user?.userId;
      const { status, rejectionReason, adminNote } = req.body;

      const result = await companyService.verifyCompanyByAdmin(id, adminId, {
        status,
        rejectionReason,
        adminNote,
      });

      return successResponse(res, result.message, result.company, 200);
    } catch (error) {
      next(error);
    }
  }

  // Admin lấy link xem GPKD
  async getCompanyLicenseByAdmin(req, res, next) {
    try {
      const { id } = req.params;
      const result = await companyService.getCompanyLicenseByAdmin(id);

      return successResponse(
        res,
        'Lấy đường dẫn xem giấy phép kinh doanh thành công.',
        result,
        200
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new CompanyController();
export { CompanyController };
