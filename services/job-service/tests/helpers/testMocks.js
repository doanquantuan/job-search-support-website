import jwt from 'jsonwebtoken';

export const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'dev_jwt_access_secret_key_123456789';
process.env.JWT_ACCESS_SECRET = JWT_SECRET;

export const TEST_IDS = {
  USER_ID: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
  RECRUITER_ID: '99999999-9999-4999-8999-999999999991',
  ADMIN_ID: '99999999-9999-4999-8999-999999999999',
  COMPANY_ID: '88888888-8888-4888-8888-888888888881',
  JOB_ID: '11111111-1111-4111-8111-111111111111',
  REPORT_ID: '22222222-2222-4222-8222-222222222222',
  OCC_ID: '33333333-3333-4333-8333-333333333333',
};

export function signTestToken(id, role, options = undefined, secret = JWT_SECRET) {
  return jwt.sign({ id, userId: id, role }, secret, options);
}

export function createTestTokens() {
  return {
    seekerToken: signTestToken(TEST_IDS.USER_ID, 'JOB_SEEKER'),
    recruiterToken: signTestToken(TEST_IDS.RECRUITER_ID, 'RECRUITER'),
    adminToken: signTestToken(TEST_IDS.ADMIN_ID, 'ADMIN'),
  };
}

export function mockRedisAndBullMQ(jestInstance) {
  class MockRedis {
    on() {}
    get() {}
    set() {}
    del() {}
    quit() {}
  }

  jestInstance.unstable_mockModule('ioredis', () => ({ Redis: MockRedis, default: MockRedis }));
  jestInstance.unstable_mockModule('bullmq', () => ({
    Queue: class { add() {} close() {} },
    Worker: class { on() {} close() {} },
  }));
}

export function createJobPostRepoMock(jestInstance) {
  return {
    create: jestInstance.fn(),
    findById: jestInstance.fn(),
    findMany: jestInstance.fn(),
    update: jestInstance.fn(),
    updateStatus: jestInstance.fn(),
    delete: jestInstance.fn(),
  };
}

export function createSavedJobRepoMock(jestInstance) {
  return {
    findByUserAndJob: jestInstance.fn(),
    create: jestInstance.fn(),
    delete: jestInstance.fn(),
    findByUserId: jestInstance.fn(),
    findSavedJobIdsByUser: jestInstance.fn(),
    countByJobId: jestInstance.fn(),
  };
}

export function createOccupationRepoMock(jestInstance) {
  return {
    findAll: jestInstance.fn(),
    findById: jestInstance.fn(),
    findByName: jestInstance.fn(),
    create: jestInstance.fn(),
    update: jestInstance.fn(),
    delete: jestInstance.fn(),
  };
}

export function createReportPrismaMock(jestInstance) {
  const mockTx = {
    jobReport: {
      create: jestInstance.fn(),
      update: jestInstance.fn(),
    },
    jobReportSummary: {
      upsert: jestInstance.fn(),
      updateMany: jestInstance.fn(),
    },
    jobPost: {
      update: jestInstance.fn(),
    },
  };

  const mockPrisma = {
    $transaction: jestInstance.fn(async (cb) => cb(mockTx)),
    jobReport: {
      count: jestInstance.fn(),
      findUnique: jestInstance.fn(),
      findMany: jestInstance.fn(),
      delete: jestInstance.fn(),
    },
  };

  return { mockTx, mockPrisma };
}

export function createJobPublisherMock(jestInstance) {
  return {
    publishJobCreated: jestInstance.fn().mockResolvedValue(true),
    publishJobUpdated: jestInstance.fn().mockResolvedValue(true),
    publishJobDeleted: jestInstance.fn().mockResolvedValue(true),
    publishJobStatusChanged: jestInstance.fn().mockResolvedValue(true),
    publishJobReportAlert: jestInstance.fn().mockResolvedValue(true),
    publishJobAutoHidden: jestInstance.fn().mockResolvedValue(true),
    matchAndNotifyCandidates: jestInstance.fn().mockResolvedValue(true),
    notifyCompanyFollowers: jestInstance.fn().mockResolvedValue(true),
  };
}

export function createSavedJobServiceMock(jestInstance) {
  return {
    saveJob: jestInstance.fn(),
    unsaveJob: jestInstance.fn(),
    getSavedJobs: jestInstance.fn(),
    checkIsJobSaved: jestInstance.fn(),
    checkBatchSaved: jestInstance.fn(),
    getSavedCountByJob: jestInstance.fn(),
  };
}

export function createJobReportServiceMock(jestInstance) {
  return {
    createReport: jestInstance.fn(),
    getReports: jestInstance.fn(),
    getMyReports: jestInstance.fn(),
    getReportById: jestInstance.fn(),
    updateReportStatus: jestInstance.fn(),
    deleteReport: jestInstance.fn(),
  };
}
