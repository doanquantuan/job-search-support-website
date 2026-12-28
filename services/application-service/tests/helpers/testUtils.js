import crypto from 'node:crypto';
import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import config from '../../src/config/env.config.js';

if (!process.env.JWT_ACCESS_SECRET) {
  process.env.JWT_ACCESS_SECRET = config.JWT.ACCESS_SECRET || 'test_application_jwt_secret_32chars';
}
if (!process.env.INTERNAL_SERVICE_KEY) {
  process.env.INTERNAL_SERVICE_KEY = 'test_application_internal_service_key';
}

export const TEST_IDS = {
  SEEKER_ID: '11111111-1111-4111-8111-111111111111',
  OTHER_SEEKER_ID: '22222222-2222-4222-8222-222222222222',
  RECRUITER_ID: '33333333-3333-4333-8333-333333333333',
  OTHER_RECRUITER_ID: '44444444-4444-4444-8444-444444444444',
  ADMIN_ID: '55555555-5555-4555-8555-555555555555',
  COMPANY_ID: '66666666-6666-4666-8666-666666666666',
  OTHER_COMPANY_ID: '77777777-7777-4777-8777-777777777777',
  JOB_ID: '88888888-8888-4888-8888-888888888881',
  JOB_ID_2: '88888888-8888-4888-8888-888888888882',
  CV_ID: '99999999-9999-4999-8999-999999999999',
  APP_ID: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
  APP_ID_2: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
  HIST_ID: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
};

export function getJwtSecret() {
  return process.env.JWT_ACCESS_SECRET || config.JWT.ACCESS_SECRET;
}

export function getInternalServiceKey() {
  return process.env.INTERNAL_SERVICE_KEY;
}

export function signTestToken(
  userId,
  role = 'JOB_SEEKER',
  options = {},
  secret = getJwtSecret(),
  extra = {}
) {
  return jwt.sign(
    {
      id: userId,
      userId,
      email: extra.email || `${role.toLowerCase()}@example.com`,
      role,
      ...extra,
    },
    secret,
    options
  );
}

export function createTestTokens() {
  return {
    seekerToken: signTestToken(TEST_IDS.SEEKER_ID, 'JOB_SEEKER', {}, getJwtSecret(), {
      email: 'seeker@example.com',
    }),
    otherSeekerToken: signTestToken(TEST_IDS.OTHER_SEEKER_ID, 'JOB_SEEKER', {}, getJwtSecret(), {
      email: 'other.seeker@example.com',
    }),
    recruiterToken: signTestToken(TEST_IDS.RECRUITER_ID, 'RECRUITER', {}, getJwtSecret(), {
      email: 'recruiter@company.com',
    }),
    otherRecruiterToken: signTestToken(TEST_IDS.OTHER_RECRUITER_ID, 'RECRUITER', {}, getJwtSecret(), {
      email: 'other.recruiter@company.com',
    }),
    adminToken: signTestToken(TEST_IDS.ADMIN_ID, 'ADMIN', {}, getJwtSecret(), {
      email: 'admin@jobloria.vn',
    }),
  };
}

export function createMockCandidate(overrides = {}) {
  const now = new Date('2026-12-20T08:00:00.000Z');
  return {
    id: TEST_IDS.SEEKER_ID,
    email: 'seeker@example.com',
    fullName: 'Nguyễn Minh Quân',
    avatar: 'https://cdn.example.com/avatar.png',
    phone: '0901234567',
    role: 'JOB_SEEKER',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function createMockJobPost(overrides = {}) {
  const now = new Date('2026-12-18T08:00:00.000Z');
  return {
    jobId: TEST_IDS.JOB_ID,
    companyId: TEST_IDS.COMPANY_ID,
    recruiterId: TEST_IDS.RECRUITER_ID,
    title: 'Senior Backend Node.js Developer',
    status: 'PUBLISHED',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function createMockHistory(overrides = {}) {
  return {
    historyId: crypto.randomUUID(),
    applicationId: TEST_IDS.APP_ID,
    applicationStatus: 'APPLIED',
    changedAt: new Date('2026-12-20T09:00:00.000Z'),
    changedBy: TEST_IDS.SEEKER_ID,
    note: 'Ứng viên nộp hồ sơ ứng tuyển',
    internalNote: null,
    ...overrides,
  };
}

export function createMockApplication(overrides = {}) {
  const candidate = overrides.candidate || createMockCandidate();
  const jobPost = overrides.jobPost === undefined ? createMockJobPost() : overrides.jobPost;
  const now = new Date('2026-12-20T09:00:00.000Z');

  return {
    applicationId: TEST_IDS.APP_ID,
    jobSeekerId: candidate.id,
    jobId: jobPost?.jobId || TEST_IDS.JOB_ID,
    cvId: TEST_IDS.CV_ID,
    cvUrl: 'https://r2.example.com/cv-backend.pdf',
    cvTitle: 'CV Senior Backend Developer',
    coverLetter: 'Tôi có 5 năm kinh nghiệm xây dựng microservices với Node.js.',
    applicationStatus: 'APPLIED',
    appliedAt: now,
    updatedAt: now,
    lastRemindedAt: null,
    reminderCount: 0,
    jobPost,
    jobSeeker: {
      userId: candidate.id,
      createdAt: candidate.createdAt,
      updatedAt: candidate.updatedAt,
      user: candidate,
    },
    statusHistories: [createMockHistory()],
    ...overrides,
  };
}

export function createMockReqResNext(reqOverrides = {}) {
  const req = {
    user: { id: TEST_IDS.SEEKER_ID, userId: TEST_IDS.SEEKER_ID, role: 'JOB_SEEKER' },
    params: {},
    query: {},
    body: {},
    headers: {},
    ...reqOverrides,
  };

  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };

  const next = jest.fn();

  return { req, res, next };
}
