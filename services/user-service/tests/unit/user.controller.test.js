import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const mockUserService = {
  getProfile: jest.fn(),
};

const mockFileService = {
  extractKey: jest.fn((k) => k),
};

const mockS3Send = jest.fn();

const mockSuccessResponse = jest.fn((res, message, data, status = 200) =>
  res.status(status).json({ success: true, message, data })
);

jest.unstable_mockModule('../../src/services/user.service.js', () => ({
  default: mockUserService,
}));

jest.unstable_mockModule('../../src/services/file.service.js', () => ({
  default: mockFileService,
}));

jest.unstable_mockModule('../../src/config/r2.config.js', () => ({
  s3Client: { send: mockS3Send },
  bucketName: 'test-bucket',
}));

jest.unstable_mockModule('#shared/utils/response.util.js', () => ({
  successResponse: mockSuccessResponse,
}));

const { default: userController } = await import('../../src/controllers/user.controller.js');

function createMockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    setHeader: jest.fn().mockReturnThis(),
  };
}

describe('UserController Unit Tests', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { user: { userId: 'u1', role: 'JOB_SEEKER' }, params: {} };
    res = createMockRes();
    next = jest.fn();
  });

  test('UCTRL-01: getProfile trả về successResponse khi thành công', async () => {
    mockUserService.getProfile.mockResolvedValue({ role: 'JOB_SEEKER', id: 'p1' });

    await userController.getProfile(req, res, next);

    expect(mockUserService.getProfile).toHaveBeenCalledWith({ userId: 'u1', role: 'JOB_SEEKER' });
    expect(mockSuccessResponse).toHaveBeenCalledWith(
      res,
      'Lấy thông tin profile thành công',
      { role: 'JOB_SEEKER', id: 'p1' }
    );
  });

  test('UCTRL-02: getProfile chuyển lỗi sang next(error) khi service throw', async () => {
    const err = new Error('Not found');
    mockUserService.getProfile.mockRejectedValue(err);

    await userController.getProfile(req, res, next);
    expect(next).toHaveBeenCalledWith(err);
  });

  test('UCTRL-03: getAvatarFile trả 404 khi thiếu key', async () => {
    req.params = {};
    await userController.getAvatarFile(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.send).toHaveBeenCalledWith('File key is missing');
  });

  test('UCTRL-04: getAvatarFile set headers và pipe stream khi R2 trả về file', async () => {
    req.params = { key: 'avatars/a.png' };
    const mockPipe = jest.fn();
    mockS3Send.mockResolvedValue({
      ContentType: 'image/png',
      ContentLength: 1024,
      Body: { pipe: mockPipe },
    });

    await userController.getAvatarFile(req, res);

    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'image/png');
    expect(mockPipe).toHaveBeenCalledWith(res);
  });
});
