import experienceService from '../services/experience.service.js';
import { successResponse } from '#shared/utils/response.util.js';

class ExperienceController {
    async getExperience(req, res, next) {
        try {
            const { experienceId } = req.params;
            const { userId } = req.user;
            const experience = await experienceService.getExperience(experienceId, userId);
            return successResponse(res, 'Lấy thông tin kinh nghiệm thành công', experience);
        } catch (error) {
            next(error);
        }
    }

    async getAllExperiences(req, res, next) {
        try {
            const { userId } = req.user;
            const experiences = await experienceService.getAllExperiences(userId);
            return successResponse(res, 'Lấy danh sách kinh nghiệm thành công', experiences);
        } catch (error) {
            next(error);
        }
    }

    async addExperience(req, res, next) {
        try {
            const { id: userId } = req.user;
            const data = req.body;
            const newExperience = await experienceService.addExperience(userId, data);
            return successResponse(res, 'Thêm thông tin kinh nghiệm thành công', newExperience);
        } catch (error) {
            next(error);
        }
    }

    async updateExperience(req, res, next) {
        try {
            const { experienceId } = req.params;
            const { userId } = req.user;
            const data = req.body;
            const updatedExperience = await experienceService.updateExperience(experienceId, userId, data);
            return successResponse(res, 'Cập nhật thông tin kinh nghiệm thành công', updatedExperience);
        } catch (error) {
            next(error);
        }
    }

    async deleteExperience(req, res, next) {
        try {
            const { experienceId } = req.params;
            const { userId } = req.user;
            await experienceService.deleteExperience(experienceId, userId);
            return successResponse(res, 'Xóa thông tin kinh nghiệm thành công');
        } catch (error) {
            next(error);
        }
    }
}

export default new ExperienceController();
