import profileRepository from '../repositories/profile.repository.js';
import { NotFoundError } from '#shared/utils/errors.util.js';

export function profileEntryService(model, idField, entityName) {
  const requireProfile = async (userId) => {
    if (!(await profileRepository.findByUserId(userId))) {
      throw new NotFoundError('Profile không tồn tại');
    }
  };
  const entryNotFound = () => new NotFoundError(`${entityName} không tồn tại`);
  const ownedEntry = (userId, entryId) => ({ [idField]: entryId, userId });

  const mutate = async (operation) => {
    try {
      return await operation();
    } catch (error) {
      if (error.code === 'P2025') throw entryNotFound();
      throw error;
    }
  };

  return {
    async list(userId) {
      await requireProfile(userId);
      return model.findMany({ where: { userId } });
    },
    async get(userId, entryId) {
      const entry = await model.findUnique({ where: ownedEntry(userId, entryId) });
      if (!entry) throw entryNotFound();
      return entry;
    },
    async create(userId, data) {
      await requireProfile(userId);
      return model.create({ data: { ...data, userId } });
    },
    update(userId, entryId, data) {
      return mutate(() => model.update({ where: ownedEntry(userId, entryId), data }));
    },
    remove(userId, entryId) {
      return mutate(() => model.delete({ where: ownedEntry(userId, entryId) }));
    },
  };
}
