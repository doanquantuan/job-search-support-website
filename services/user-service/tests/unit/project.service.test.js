import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const mockProjectRepository = {
  findById: jest.fn(),
  findAllByUserId: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockProfileRepository = {
  findByUserId: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/project.repository.js', () => ({
  default: mockProjectRepository,
}));

jest.unstable_mockModule('../../src/repositories/profile.repository.js', () => ({
  default: mockProfileRepository,
}));

const { default: projectService } = await import('../../src/services/project.service.js');
const { NotFoundError } = await import('#shared/utils/errors.util.js');

const VALID_UUID = '55555555-5555-5555-5555-555555555555';

describe('ProjectService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('PRJ-01: getProjectById trả về dự án hoặc ném NotFoundError', async () => {
    await expect(projectService.getProjectById('bad-id')).rejects.toThrow(NotFoundError);

    mockProjectRepository.findById.mockResolvedValueOnce({ id: VALID_UUID, name: 'JobPortal' });
    const res = await projectService.getProjectById(VALID_UUID);
    expect(res.name).toBe('JobPortal');
  });

  test('PRJ-02: getAllProjects & addProject kiểm tra profile tồn tại', async () => {
    mockProfileRepository.findByUserId.mockResolvedValueOnce(null);
    await expect(projectService.getAllProjects('u1')).rejects.toThrow(NotFoundError);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockProjectRepository.findAllByUserId.mockResolvedValueOnce([{ id: VALID_UUID }]);
    expect(await projectService.getAllProjects('u1')).toHaveLength(1);

    mockProfileRepository.findByUserId.mockResolvedValueOnce({ id: 'p1' });
    mockProjectRepository.create.mockResolvedValueOnce({ id: VALID_UUID, name: 'App' });
    const created = await projectService.addProject('u1', { name: 'App' });
    expect(created.name).toBe('App');
  });

  test('PRJ-03: updateProject & deleteProject cập nhật/xóa khi tồn tại', async () => {
    mockProjectRepository.findById.mockResolvedValue({ id: VALID_UUID });
    mockProjectRepository.update.mockResolvedValue({ id: VALID_UUID, name: 'Updated' });
    mockProjectRepository.delete.mockResolvedValue({ id: VALID_UUID });

    expect((await projectService.updateProject(VALID_UUID, { name: 'Updated' })).name).toBe('Updated');
    expect((await projectService.deleteProject(VALID_UUID)).id).toBe(VALID_UUID);
  });
});
