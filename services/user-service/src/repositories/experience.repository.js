import prisma from '../config/prisma.js';

class ExperienceRepository {

    async create(experienceData) {
        return await prisma.experience.create({ data: experienceData });
    }

    async findById(experienceId, userId) {
        const rawExperience = await prisma.experience.findUnique({
            where: { experienceId, userId },
        });
        return rawExperience;
    }

    async findAllByUserId(userId) {
        const rawExperiences = await prisma.experience.findMany({
            where: { userId },
        });
        return rawExperiences;
    }

    async update(experienceId, userId, experienceData) {
        return await prisma.experience.update({
            where: { experienceId, userId },
            data: experienceData,
        });
    }

    async delete(experienceId, userId) {
        return await prisma.experience.delete({
            where: { experienceId, userId },
        });
    }
}

export default new ExperienceRepository();
