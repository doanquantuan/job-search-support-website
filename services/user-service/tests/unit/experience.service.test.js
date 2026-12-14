import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const mockExperienceRepository = {
  findById: jest.fn(),
  findAllByUserId: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockProfileRepository = {
  findByUserId: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/experience.repository.js', () => ({
  default: mockExperienceRepository,
}));

jest.unstable_mockModule('../../src/repositories/profile.repository.js', () => ({
  default: mockProfileRepository,
}));

const { default: experienceService } = await import('../../src/services/experience.service.js');
const { NotFoundError } = await import('#shared/utils/errors.util.js');

const VALID_UUID = '22222222-2222-2222-2222-222222222222';

describe('ExperienceService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('EXP-01: getExperience trả về kinh nghiệm khi UUID hợp lệ hoặc ném NotFoundError', async () => {
    await expect(experienceService.getExperience('bad-id')).rejects.toThrow(NotFoundError);

    mockExperienceRepository.findById.mockResolvedValueOnce({ id: VALID_UUID, company: 'ABC' });
    const exp = await experienceService.getExperience(VALID_UUID);
    expect(exp.company).toBe('ABC');
  });

  test('EXP-02: getAllExperiences & addExperience kiểm tra profile tồn tại', async () => {
    mockProfileRepository.findByUserId.mockResolvedValueOnce(null);
    await expect(experienceService.getAllExperiences('u1')).rejects.toThrow(NotFoundError);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockExperienceRepository.findAllByUserId.mockResolvedValueOnce([{ id: VALID_UUID }]);
    const list = await experienceService.getAllExperiences('u1');
    expect(list).toHaveLength(1);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockExperienceRepository.create.mockResolvedValueOnce({ id: VALID_UUID, company: 'XYZ' });
    const created = await experienceService.addExperience('u1', { company: 'XYZ' });
    expect(created.company).toBe('XYZ');
  });

  test('EXP-03: updateExperience & deleteExperience cập nhật/xóa khi tồn tại', async () => {
    mockExperienceRepository.findById.mockResolvedValue({ id: VALID_UUID });
    mockExperienceRepository.update.mockResolvedValue({ id: VALID_UUID, company: 'Updated' });
    mockExperienceRepository.delete.mockResolvedValue({ id: VALID_UUID });

    const updated = await experienceService.updateExperience(VALID_UUID, { company: 'Updated' });
    expect(updated.company).toBe('Updated');

    const deleted = await experienceService.deleteExperience(VALID_UUID);
    expect(deleted.id).toBe(VALID_UUID);
  });
});
