import prisma from '../config/prisma.js';

class ProjectRepository {

    async create(projectData) {
        return await prisma.project.create({ data: projectData });
    }

    async findById(projectId, userId) {
        const rawProject = await prisma.project.findUnique({
            where: { projectId, userId },
        });
        return rawProject;
    }

    async findAllByUserId(userId) {
        const rawProjects = await prisma.project.findMany({
            where: { userId },
        });
        return rawProjects;
    }

    async update(projectId, userId, projectData) {
        return await prisma.project.update({
            where: { projectId, userId },
            data: projectData,
        });
    }

    async delete(projectId, userId) {
        return await prisma.project.delete({
            where: { projectId, userId },
        });
    }
}

export default new ProjectRepository();
