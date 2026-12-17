import { rmSync } from 'node:fs';
import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

const prisma = {
  company: { findFirst: jest.fn(), findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn(), create: jest.fn(), update: jest.fn() },
  companyDocument: { create: jest.fn() },
  companyVerification: { create: jest.fn() },
  companyFollower: { upsert: jest.fn(), deleteMany: jest.fn(), findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn() },
  $transaction: jest.fn(),
};
const fileService = { cleanupTempFile: jest.fn(), uploadDocument: jest.fn(), getPresignedUrl: jest.fn() };
jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: prisma }));
jest.unstable_mockModule('../../src/services/file.service.js', () => ({ default: fileService }));

const { default: app } = await import('../../src/app.js');
const basePath = '/api/v1/companies';
const companyId = 'company-1';
const recruiterId = 'recruiter-1';
const applicantId = 'candidate-1';
const adminId = 'admin-1';
const roleToken = (id, role) => jwt.sign({ id, role }, process.env.JWT_ACCESS_SECRET);
const recruiter = () => roleToken(recruiterId, 'RECRUITER');
const candidate = () => roleToken(applicantId, 'JOB_SEEKER');
const admin = () => roleToken(adminId, 'ADMIN');
const details = {
  companyName: 'Example Company', taxCode: '0109999001', industry: 'Technology',
  email: 'company@example.com', phone: '0123456789', province: 'Ha Noi', address: '123 Example Street',
};
const license = { documentType: 'BUSINESS_LICENSE', fileName: 'license.pdf', fileUrl: 'licenses/test.pdf', fileType: 'application/pdf' };
const company = {
  ...details, companyId, recruiterId, verificationStatus: 'PENDING', documents: [license], verifications: [],
};

beforeEach(() => {
  jest.resetAllMocks();
  prisma.$transaction.mockImplementation((callback) => callback(prisma));
  fileService.cleanupTempFile.mockImplementation((filePath) => rmSync(filePath, { force: true }));
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('registers a company with a private license and initial verification record', async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  prisma.company.findFirst.mockResolvedValue(null);
  prisma.company.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(company);
  prisma.company.create.mockResolvedValue(company);
  fileService.uploadDocument.mockResolvedValue({ url: license.fileUrl });

  const submission = request(app).post(`${basePath}/verification`).auth(recruiter(), { type: 'bearer' });
  for (const [name, value] of Object.entries(details)) submission.field(name, value);
  const response = await submission.attach('businessLicense', Buffer.from('%PDF-1.4\n'), license.fileName);

  expect(response.status).toBe(201);
  expect(response.body.data).toMatchObject({ companyId, verificationStatus: 'PENDING', latestDocument: license });
  expect(prisma.company.create).toHaveBeenCalledWith({ data: expect.objectContaining({ ...details, recruiterId }) });
  expect(prisma.companyDocument.create).toHaveBeenCalledWith({ data: expect.objectContaining({ ...license, companyId }) });
  expect(prisma.companyVerification.create).toHaveBeenCalledWith({ data: { companyId, status: 'PENDING' } });
  expect(fileService.cleanupTempFile).toHaveBeenCalledTimes(1);
});

test('reports the latest rejection and returns the verification to pending after resubmission', async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  prisma.company.findFirst.mockResolvedValue({
    ...company, verificationStatus: 'REJECTED', verifications: [{ rejectionReason: 'Unclear license' }],
  });
  prisma.company.update.mockResolvedValue({ ...company, companyName: 'Updated Company' });

  const status = await request(app).get(`${basePath}/verification/status`).auth(recruiter(), { type: 'bearer' });
  expect(status.status).toBe(200);
  expect(status.body.data).toMatchObject({ verificationStatus: 'REJECTED', rejectionReason: 'Unclear license', canUpdate: true });

  const submitted = await request(app).put(`${basePath}/verification`)
    .auth(recruiter(), { type: 'bearer' }).send({ companyName: 'Updated Company' });

  expect(submitted.status).toBe(200);
  expect(submitted.body.data).toMatchObject({ companyName: 'Updated Company', verificationStatus: 'PENDING' });
  expect(prisma.companyVerification.create).toHaveBeenCalledWith({ data: { companyId, status: 'PENDING' } });
  expect(prisma.company.update).toHaveBeenCalledWith(expect.objectContaining({
    where: { companyId }, data: { companyName: 'Updated Company', verificationStatus: 'PENDING' },
  }));
});

test('distinguishes an unregistered recruiter from a pending application', async () => {
  prisma.company.findFirst.mockResolvedValue(null);

  const response = await request(app).get(`${basePath}/verification/status`).auth(recruiter(), { type: 'bearer' });

  expect(response.status).toBe(200);
  expect(response.body.data).toMatchObject({ verificationStatus: 'NOT_REGISTERED', canRegister: true, canUpdate: false });
});

test('requires the admin role and a reason before recording a rejection', async () => {
  prisma.company.findUnique.mockResolvedValue(company);
  prisma.company.update.mockResolvedValue({ ...company, verificationStatus: 'REJECTED' });
  const path = `${basePath}/${companyId}/verification`;

  await request(app).patch(path).auth(recruiter(), { type: 'bearer' }).send({ status: 'REJECTED' }).expect(403);
  await request(app).patch(path).auth(admin(), { type: 'bearer' }).send({ status: 'REJECTED' }).expect(400);
  expect(prisma.companyVerification.create).not.toHaveBeenCalled();

  const response = await request(app).patch(path).auth(admin(), { type: 'bearer' })
    .send({ status: 'REJECTED', rejectionReason: ' Unclear license ' });

  expect(response.status).toBe(200);
  expect(response.body.data.verificationStatus).toBe('REJECTED');
  expect(prisma.companyVerification.create).toHaveBeenCalledWith({
    data: expect.objectContaining({ companyId, status: 'REJECTED', rejectionReason: 'Unclear license', verifiedBy: adminId }),
  });
});

test('only exposes a signed license URL to the company recruiter or an admin', async () => {
  prisma.company.findFirst.mockResolvedValue(company);
  prisma.company.findUnique.mockResolvedValue(company);
  const signedUrl = 'https://storage.example.com/signed-license';
  fileService.getPresignedUrl.mockResolvedValue(signedUrl);

  await request(app).get(`${basePath}/${companyId}/license-url`).auth(candidate(), { type: 'bearer' }).expect(403);
  const ownLicense = await request(app).get(`${basePath}/my-company/license-url`).auth(recruiter(), { type: 'bearer' });
  const adminLicense = await request(app).get(`${basePath}/${companyId}/license-url`).auth(admin(), { type: 'bearer' });

  for (const response of [ownLicense, adminLicense]) {
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ presignedUrl: signedUrl, expiresInSeconds: 600 });
  }
  expect(fileService.getPresignedUrl.mock.calls).toEqual([[license.fileUrl, 600], [license.fileUrl, 600]]);
});

test('looks up a public company list with search, pagination and job counts', async () => {
  prisma.company.findMany.mockResolvedValue([{ ...company, verificationStatus: 'APPROVED' }]);
  prisma.company.count.mockResolvedValue(7);
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ data: { [companyId]: 3 } }) });

  const response = await request(app).get(basePath).query({ page: 2, limit: 5, search: 'example', sortBy: 'name' });

  expect(response.status).toBe(200);
  expect(response.body.data.pagination).toEqual({ total: 7, page: 2, limit: 5, totalPages: 2 });
  expect(response.body.data.companies[0]).toMatchObject({ companyId, activeJobsCount: 3 });
  expect(prisma.company.findMany).toHaveBeenCalledWith(expect.objectContaining({
    skip: 5, take: 5, orderBy: { companyName: 'desc' },
    where: expect.objectContaining({ verificationStatus: 'APPROVED' }),
  }));
});

test('rejects malformed pagination before querying companies', async () => {
  const response = await request(app).get(basePath).query({ page: 'invalid' });

  expect(response.status).toBe(400);
  expect(response.body.status).toBe('error');
  expect(prisma.company.findMany).not.toHaveBeenCalled();
});

test('records a company view and returns a not-found error for missing companies', async () => {
  prisma.company.update.mockResolvedValueOnce({ companyId, viewCount: 4 })
    .mockRejectedValueOnce(Object.assign(new Error('Company missing'), { code: 'P2025' }));

  const updated = await request(app).post(`${basePath}/${companyId}/view`);
  const missing = await request(app).post(`${basePath}/unknown-company/view`);

  expect(updated.status).toBe(200);
  expect(updated.body.data).toEqual({ companyId, viewCount: 4 });
  expect(missing.status).toBe(404);
  expect(prisma.company.update).toHaveBeenCalledWith(expect.objectContaining({
    where: { companyId }, data: { viewCount: { increment: 1 } },
  }));
});

test('follows, lists and unfollows a company through the candidate API', async () => {
  prisma.company.findUnique.mockResolvedValue(company);
  const followedAt = new Date('2026-01-01T00:00:00Z');
  const follow = { companyId, userId: applicantId, followedAt };
  prisma.companyFollower.upsert.mockResolvedValue(follow);
  prisma.companyFollower.findUnique.mockResolvedValue(follow);
  prisma.companyFollower.findMany.mockResolvedValue([{ ...follow, company }]);
  prisma.companyFollower.count.mockResolvedValue(1);
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ data: { [companyId]: 2 } }) });

  const agent = request(app);
  const userToken = candidate();
  const companyPath = `${basePath}/${companyId}`;
  const created = await agent.post(`${companyPath}/follow`).auth(userToken, { type: 'bearer' });
  const status = await agent.get(`${companyPath}/follow-status`).auth(userToken, { type: 'bearer' });
  const list = await agent.get(`${basePath}/following/me`).auth(userToken, { type: 'bearer' });
  const removed = await agent.delete(`${companyPath}/follow`).auth(userToken, { type: 'bearer' });

  expect(created.status).toBe(201);
  expect(status.body.data).toEqual({ isFollowing: true });
  expect(list.body.data.items).toEqual([expect.objectContaining({ companyId, activeJobsCount: 2 })]);
  expect(removed.body.data).toMatchObject({ companyId, isFollowing: false });
  const key = { companyId, userId: applicantId };
  expect(prisma.companyFollower.upsert).toHaveBeenCalledWith({ where: { companyId_userId: key }, update: {}, create: key });
  expect(prisma.companyFollower.deleteMany).toHaveBeenCalledWith({ where: key });
});
