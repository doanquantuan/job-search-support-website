import { authenticate, authorize } from '#shared/middlewares/auth.middleware.js';
import { successResponse } from '#shared/utils/response.util.js';
import prisma from '../../config/prisma.js';
import { profileEntryService } from '../../services/profile-entry.service.js';
import {
  validateAward, validateAwardIdParam,
  validateCertificate, validateCertificateIdParam,
  validateEducation, validateEducationIdParam,
  validateExperience, validateExperienceIdParam,
  validateProject, validateProjectIdParam,
} from '../../middlewares/validate.middleware.js';

const profileSections = [
  ['educations', 'education', 'Học vấn', validateEducation, validateEducationIdParam],
  ['experiences', 'experience', 'Kinh nghiệm', validateExperience, validateExperienceIdParam],
  ['projects', 'project', 'Dự án', validateProject, validateProjectIdParam],
  ['certificates', 'certificate', 'Chứng chỉ', validateCertificate, validateCertificateIdParam],
  ['awards', 'award', 'Giải thưởng', validateAward, validateAwardIdParam],
];

export function mountProfileEntryRoutes(router) {
  const seeker = [authenticate, authorize('JOB_SEEKER')];
  for (const [section, modelName, entityName, validateBody, validateId] of profileSections) {
    const idField = `${modelName}Id`;
    const service = profileEntryService(prisma[modelName], idField, entityName);
    const collection = `/me/profile/${section}`;
    const item = `${collection}/:${idField}`;
    const label = entityName.toLowerCase();

    router.get(collection, ...seeker, async (req, res) => {
      const records = await service.list(req.user.id);
      return successResponse(res, `Lấy danh sách ${label} thành công`, records);
    });
    router.get(item, ...seeker, validateId, async (req, res) => {
      const record = await service.get(req.user.id, req.params[idField]);
      return successResponse(res, `Lấy thông tin ${label} thành công`, record);
    });
    router.post(collection, ...seeker, validateBody, async (req, res) => {
      const record = await service.create(req.user.id, req.body);
      return successResponse(res, `Thêm thông tin ${label} thành công`, record);
    });
    router.put(item, ...seeker, validateId, validateBody, async (req, res) => {
      const record = await service.update(req.user.id, req.params[idField], req.body);
      return successResponse(res, `Cập nhật thông tin ${label} thành công`, record);
    });
    router.delete(item, ...seeker, validateId, async (req, res) => {
      await service.remove(req.user.id, req.params[idField]);
      return successResponse(res, `Xóa thông tin ${label} thành công`);
    });
  }
}
