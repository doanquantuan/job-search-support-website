import educationRepository from '../repositories/education.repository.js';
import profileRepository from '../repositories/profile.repository.js';
import { NotFoundError } from '#shared/utils/errors.util.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class EducationService {
    async getEducationById(educationId, userId) {
        if (!educationId || !UUID_REGEX.test(educationId)) {
            throw new NotFoundError('Học vấn không tồn tại');
        }
        const education = await educationRepository.findById(educationId, userId);
        if (!education) {
            throw new NotFoundError('Học vấn không tồn tại');
        }
        return education;
    }

    async getAllEducations(userId) {
        const profile = await profileRepository.findByUserId(userId);
        if (!profile) {
            throw new NotFoundError('Profile không tồn tại');
        }
        return educationRepository.findAllByUserId(userId);
    }

    async addEducation(userId, data) {
        const profile = await profileRepository.findByUserId(userId);
        if (!profile) {
            throw new NotFoundError('Profile không tồn tại');
        }

        return educationRepository.create({ ...data, userId });
    }

    async updateEducation(educationId, userId, data) {
        try {
            return await educationRepository.update(educationId, userId, data);
        } catch (error) {
            if (error.code === 'P2025') {
                throw new NotFoundError('Học vấn không tồn tại');
            }
            throw error;
        }
    }

    async deleteEducation(educationId, userId) {
        try {
            return await educationRepository.delete(educationId, userId);
        } catch (error) {
            if (error.code === 'P2025') {
                throw new NotFoundError('Học vấn không tồn tại');
            }
            throw error;
        }
    }
}

export default new EducationService();
