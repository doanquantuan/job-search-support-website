import prisma from '../config/prisma.js';

class AwardRepository {
    async create(awardData) {
        return await prisma.award.create({ data: awardData });
    }

    async findById(awardId, userId) {
        const rawAward = await prisma.award.findUnique({
            where: { awardId, userId },
        });
        return rawAward;
    }

    async findAllByUserId(userId) {
        const rawAwards = await prisma.award.findMany({
            where: { userId },
        });
        return rawAwards;
    }

    async update(awardId, userId, awardData) {
        return await prisma.award.update({
            where: { awardId, userId },
            data: awardData,
        });
    }

    async delete(awardId, userId) {
        return await prisma.award.delete({
            where: { awardId, userId },
        });
    }
}

export default new AwardRepository();
