import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const mockCareerPreferenceRepository = {
  findByUserId: jest.fn(),
  create: jest.fn(),
  updateByUserId: jest.fn(),
};

const mockProfileRepository = {
  findByUserId: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/careerPreference.repository.js', () => ({
  default: mockCareerPreferenceRepository,
}));

jest.unstable_mockModule('../../src/repositories/profile.repository.js', () => ({
  default: mockProfileRepository,
}));

const { default: careerPreferenceService } = await import('../../src/services/careerPreference.service.js');
const { BadRequestError, NotFoundError } = await import('#shared/utils/errors.util.js');

describe('CareerPreferenceService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('CP-01: getCareerPreference trả về dữ liệu hoặc ném NotFoundError khi thiếu profile', async () => {
    mockProfileRepository.findByUserId.mockResolvedValueOnce(null);
    await expect(careerPreferenceService.getCareerPreference('u1')).rejects.toThrow(NotFoundError);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockCareerPreferenceRepository.findByUserId.mockResolvedValueOnce({ desiredTitle: 'Backend' });
    const res = await careerPreferenceService.getCareerPreference('u1');
    expect(res.desiredTitle).toBe('Backend');
  });

  test('CP-02: createCareerPreference báo lỗi nếu đã tồn tại hoặc tạo mới thành công', async () => {
    mockProfileRepository.findByUserId.mockResolvedValue({ id: 'p1' });
    mockCareerPreferenceRepository.findByUserId.mockResolvedValueOnce({ id: 'cp1' });

    await expect(careerPreferenceService.createCareerPreference('u1', { desiredTitle: 'Dev' }))
      .rejects.toThrow(BadRequestError);

    mockCareerPreferenceRepository.findByUserId.mockResolvedValueOnce(null);
    mockCareerPreferenceRepository.create.mockResolvedValueOnce({ id: 'cp2', desiredTitle: 'Dev' });
    const created = await careerPreferenceService.createCareerPreference('u1', { desiredTitle: 'Dev' });
    expect(created.id).toBe('cp2');
  });

  test('CP-03: updateCareerPreference cập nhật khi profile tồn tại', async () => {
    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockCareerPreferenceRepository.updateByUserId.mockResolvedValueOnce({ desiredTitle: 'Fullstack' });

    const updated = await careerPreferenceService.updateCareerPreference('u1', { desiredTitle: 'Fullstack' });
    expect(updated.desiredTitle).toBe('Fullstack');
  });
});
