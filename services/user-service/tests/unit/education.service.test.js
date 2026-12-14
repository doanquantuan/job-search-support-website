import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const mockEducationRepository = {
  findById: jest.fn(),
  findAllByUserId: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockProfileRepository = {
  findByUserId: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/education.repository.js', () => ({
  default: mockEducationRepository,
}));

jest.unstable_mockModule('../../src/repositories/profile.repository.js', () => ({
  default: mockProfileRepository,
}));

const { default: educationService } = await import('../../src/services/education.service.js');
const { NotFoundError } = await import('#shared/utils/errors.util.js');

const VALID_UUID = '11111111-1111-1111-1111-111111111111';

describe('EducationService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('EDU-01: getEducationById trả về học vấn khi UUID hợp lệ hoặc ném NotFoundError', async () => {
    await expect(educationService.getEducationById('invalid-id')).rejects.toThrow(NotFoundError);

    mockEducationRepository.findById.mockResolvedValueOnce({ id: VALID_UUID, school: 'HCMUT' });
    const edu = await educationService.getEducationById(VALID_UUID);
    expect(edu.school).toBe('HCMUT');
  });

  test('EDU-02: getAllEducations & addEducation kiểm tra profile tồn tại', async () => {
    mockProfileRepository.findByUserId.mockResolvedValueOnce(null);
    await expect(educationService.getAllEducations('u1')).rejects.toThrow(NotFoundError);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockEducationRepository.findAllByUserId.mockResolvedValueOnce([{ id: VALID_UUID }]);
    const list = await educationService.getAllEducations('u1');
    expect(list).toHaveLength(1);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockEducationRepository.create.mockResolvedValueOnce({ id: VALID_UUID, school: 'UIT' });
    const created = await educationService.addEducation('u1', { school: 'UIT' });
    expect(created.school).toBe('UIT');
  });

  test('EDU-03: updateEducation & deleteEducation cập nhật/xóa khi tồn tại', async () => {
    mockEducationRepository.findById.mockResolvedValue({ id: VALID_UUID });
    mockEducationRepository.update.mockResolvedValue({ id: VALID_UUID, school: 'Updated' });
    mockEducationRepository.delete.mockResolvedValue({ id: VALID_UUID });

    const updated = await educationService.updateEducation(VALID_UUID, { school: 'Updated' });
    expect(updated.school).toBe('Updated');

    const deleted = await educationService.deleteEducation(VALID_UUID);
    expect(deleted.id).toBe(VALID_UUID);
  });
});
