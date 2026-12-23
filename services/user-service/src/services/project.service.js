import projectRepository from '../repositories/project.repository.js';
import profileRepository from '../repositories/profile.repository.js';
import { NotFoundError } from '#shared/utils/errors.util.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class ProjectService {
    async getProjectById(projectId, userId) {
        if (!projectId || !UUID_REGEX.test(projectId)) {
            throw new NotFoundError('Dự án không tồn tại');
        }
        const project = await projectRepository.findById(projectId, userId);
        if (!project) {
            throw new NotFoundError('Dự án không tồn tại');
        }
        return project;
    }

    async getAllProjects(userId) {
        const profile = await profileRepository.findByUserId(userId);
        if (!profile) {
            throw new NotFoundError('Profile không tồn tại');
        }
        return projectRepository.findAllByUserId(userId);
    }

    async addProject(userId, data) {
        const profile = await profileRepository.findByUserId(userId);
        if (!profile) {
            throw new NotFoundError('Profile không tồn tại');
        }

        return projectRepository.create({ ...data, userId });
    }

    async updateProject(projectId, userId, data) {
        try {
            return await projectRepository.update(projectId, userId, data);
        } catch (error) {
            if (error.code === 'P2025') {
                throw new NotFoundError('Dự án không tồn tại');
            }
            throw error;
        }
    }

    async deleteProject(projectId, userId) {
        try {
            return await projectRepository.delete(projectId, userId);
        } catch (error) {
            if (error.code === 'P2025') {
                throw new NotFoundError('Dự án không tồn tại');
            }
            throw error;
        }
    }
}

export default new ProjectService();
