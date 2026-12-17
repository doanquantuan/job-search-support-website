import profileService from '../services/profile.service.js';
import { successResponse } from '#shared/utils/response.util.js';

class ProfileController {
  async getInfo(req, res, next) {
    try {
      const { id, role } = req.user;
      const profile = await profileService.getInfo({ userId: id, role });
      return successResponse(res, 'Lấy thông tin profile thành công', profile);
    } catch (error) {
      next(error);
    }
  }

  async updateInfo(req, res, next) {
    try {
      const { id, role } = req.user;
      const data = req.body;
      const updatedProfile = await profileService.updateInfo({ userId: id, role, data });
      return successResponse(res, 'Cập nhật thông tin profile thành công', updatedProfile);
    } catch (error) {
      next(error);
    }
  }

  async uploadAvatar(req, res, next) {
    try {
      const { id, role } = req.user;
      const result = await profileService.uploadAvatar({
        userId: id,
        role,
        file: req.file,
      });
      return successResponse(res, 'Tải lên avatar thành công', result);
    } catch (error) {
      next(error);
    }
  }

  async deleteAvatar(req, res, next) {
    try {
      const { id, role } = req.user;
      const result = await profileService.deleteAvatar({
        userId: id,
        role,
      });
      return successResponse(res, 'Xóa avatar thành công', result);
    } catch (error) {
      next(error);
    }
  }

  async updateJobSeekingStatus(req, res, next) {
    try {
      const { id, role } = req.user;
      const { jobSeekingStatus } = req.body;
      const result = await profileService.updateJobSeekingStatus({
        userId: id,
        role,
        jobSeekingStatus,
      });
      return successResponse(res, 'Cập nhật trạng thái tìm việc thành công', result);
    } catch (error) {
      next(error);
    }
  }
}

export default new ProfileController();

