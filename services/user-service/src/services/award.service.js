import awardRepository from '../repositories/award.repository.js';
import profileRepository from '../repositories/profile.repository.js';
import { NotFoundError } from '#shared/utils/errors.util.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class AwardService {
    async getAwardById(awardId, userId) {
        if (!awardId || !UUID_REGEX.test(awardId)) {
            throw new NotFoundError('Giải thưởng không tồn tại');
        }
        const award = await awardRepository.findById(awardId, userId);
        if (!award) {
            throw new NotFoundError('Giải thưởng không tồn tại');
        }
        return award;
    }

    async getAllAwards(userId) {
        const profile = await profileRepository.findByUserId(userId);
        if (!profile) {
            throw new NotFoundError('Profile không tồn tại');
        }
        return awardRepository.findAllByUserId(userId);
    }

    async addAward(userId, data) {
        const profile = await profileRepository.findByUserId(userId);
        if (!profile) {
            throw new NotFoundError('Profile không tồn tại');
        }

        return awardRepository.create({ ...data, userId });
    }

    async updateAward(awardId, userId, data) {
        try {
            return await awardRepository.update(awardId, userId, data);
        } catch (error) {
            if (error.code === 'P2025') {
                throw new NotFoundError('Giải thưởng không tồn tại');
            }
            throw error;
        }
    }

    async deleteAward(awardId, userId) {
        try {
            return await awardRepository.delete(awardId, userId);
        } catch (error) {
            if (error.code === 'P2025') {
                throw new NotFoundError('Giải thưởng không tồn tại');
            }
            throw error;
        }
    }
}

export default new AwardService();
