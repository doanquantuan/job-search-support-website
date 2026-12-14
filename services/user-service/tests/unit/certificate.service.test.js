import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const mockCertificateRepository = {
  findById: jest.fn(),
  findAllByUserId: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockProfileRepository = {
  findByUserId: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/certificate.repository.js', () => ({
  default: mockCertificateRepository,
}));

jest.unstable_mockModule('../../src/repositories/profile.repository.js', () => ({
  default: mockProfileRepository,
}));

const { default: certificateService } = await import('../../src/services/certificate.service.js');
const { NotFoundError } = await import('#shared/utils/errors.util.js');

const VALID_UUID = '44444444-4444-4444-4444-444444444444';

describe('CertificateService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('CERT-01: getCertificateById trả về chứng chỉ hoặc ném NotFoundError', async () => {
    await expect(certificateService.getCertificateById('bad-id')).rejects.toThrow(NotFoundError);

    mockCertificateRepository.findById.mockResolvedValueOnce({ id: VALID_UUID, name: 'AWS' });
    const res = await certificateService.getCertificateById(VALID_UUID);
    expect(res.name).toBe('AWS');
  });

  test('CERT-02: getAllCertificates & addCertificate kiểm tra profile tồn tại', async () => {
    mockProfileRepository.findByUserId.mockResolvedValueOnce(null);
    await expect(certificateService.getAllCertificates('u1')).rejects.toThrow(NotFoundError);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockCertificateRepository.findAllByUserId.mockResolvedValueOnce([{ id: VALID_UUID }]);
    expect(await certificateService.getAllCertificates('u1')).toHaveLength(1);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockCertificateRepository.create.mockResolvedValueOnce({ id: VALID_UUID, name: 'IELTS' });
    const created = await certificateService.addCertificate('u1', { name: 'IELTS' });
    expect(created.name).toBe('IELTS');
  });

  test('CERT-03: updateCertificate & deleteCertificate cập nhật/xóa khi tồn tại', async () => {
    mockCertificateRepository.findById.mockResolvedValue({ id: VALID_UUID });
    mockCertificateRepository.update.mockResolvedValue({ id: VALID_UUID, name: 'Updated' });
    mockCertificateRepository.delete.mockResolvedValue({ id: VALID_UUID });

    expect((await certificateService.updateCertificate(VALID_UUID, { name: 'Updated' })).name).toBe('Updated');
    expect((await certificateService.deleteCertificate(VALID_UUID)).id).toBe(VALID_UUID);
  });
});
