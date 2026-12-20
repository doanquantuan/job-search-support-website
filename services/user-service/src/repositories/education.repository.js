import prisma from '../config/prisma.js';

class EducationRepository {

    async create(educationData) {
        return await prisma.education.create({ data: educationData });
    }

    async findById(educationId, userId) {
        const rawEducation = await prisma.education.findUnique({
            where: { educationId, userId },
        });
        return rawEducation;
    }

    async findAllByUserId(userId) {
        const rawEducations = await prisma.education.findMany({
            where: { userId },
        });
        return rawEducations;
    }

    async update(educationId, userId, educationData) {
        return await prisma.education.update({
            where: { educationId, userId },
            data: educationData,
        });
    }

    async delete(educationId, userId) {
        return await prisma.education.delete({
            where: { educationId, userId },
        });
    }
}

export default new EducationRepository();
