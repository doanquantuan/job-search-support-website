import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const mockAwardRepository = {
  findById: jest.fn(),
  findAllByUserId: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockProfileRepository = {
  findByUserId: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/award.repository.js', () => ({
  default: mockAwardRepository,
}));

jest.unstable_mockModule('../../src/repositories/profile.repository.js', () => ({
  default: mockProfileRepository,
}));

const { default: awardService } = await import('../../src/services/award.service.js');
const { NotFoundError } = await import('#shared/utils/errors.util.js');

const VALID_UUID = '33333333-3333-3333-3333-333333333333';

describe('AwardService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('AWD-01: getAwardById trả về giải thưởng hoặc ném NotFoundError', async () => {
    await expect(awardService.getAwardById('bad-id')).rejects.toThrow(NotFoundError);

    mockAwardRepository.findById.mockResolvedValueOnce({ id: VALID_UUID, title: 'Hackathon' });
    const res = await awardService.getAwardById(VALID_UUID);
    expect(res.title).toBe('Hackathon');
  });

  test('AWD-02: getAllAwards & addAward kiểm tra profile tồn tại', async () => {
    mockProfileRepository.findByUserId.mockResolvedValueOnce(null);
    await expect(awardService.getAllAwards('u1')).rejects.toThrow(NotFoundError);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockAwardRepository.findAllByUserId.mockResolvedValueOnce([{ id: VALID_UUID }]);
    expect(await awardService.getAllAwards('u1')).toHaveLength(1);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockAwardRepository.create.mockResolvedValueOnce({ id: VALID_UUID, title: 'Best' });
    const created = await awardService.addAward('u1', { title: 'Best' });
    expect(created.title).toBe('Best');
  });

  test('AWD-03: updateAward & deleteAward cập nhật/xóa khi tồn tại', async () => {
    mockAwardRepository.findById.mockResolvedValue({ id: VALID_UUID });
    mockAwardRepository.update.mockResolvedValue({ id: VALID_UUID, title: 'Updated' });
    mockAwardRepository.delete.mockResolvedValue({ id: VALID_UUID });

    expect((await awardService.updateAward(VALID_UUID, { title: 'Updated' })).title).toBe('Updated');
    expect((await awardService.deleteAward(VALID_UUID)).id).toBe(VALID_UUID);
  });
});
