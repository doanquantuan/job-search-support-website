import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

const sections = [
  ['educations', 'education', { institution: ' College ', major: ' Science ', startDate: '2020-01-01' }, 'institution', 'College'],
  ['experiences', 'experience', { companyName: ' Employer ', position: ' Engineer ', startDate: '2020-01-01' }, 'companyName', 'Employer'],
  ['projects', 'project', { projectName: ' Portfolio ', position: ' Developer ', startDate: '2020-01-01' }, 'projectName', 'Portfolio'],
  ['certificates', 'certificate', { certificateName: ' Certificate ', issuer: ' Issuer ', issueDate: '2020-01-01' }, 'certificateName', 'Certificate'],
  ['awards', 'award', { awardName: ' Award ', issuer: ' Issuer ', issueDate: '2020-01-01' }, 'awardName', 'Award'],
];
const prisma = Object.fromEntries(sections.map(([, model]) => [model, {
  findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn(),
}]));
const findByUserId = jest.fn();
jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: prisma }));
jest.unstable_mockModule('../../src/repositories/profile.repository.js', () => ({
  default: { findByUserId },
}));

const { default: app } = await import('../../src/app.js');
const userId = '11111111-1111-1111-1111-111111111111';
const otherUser = '22222222-2222-2222-2222-222222222222';
const entryId = '33333333-3333-3333-3333-333333333333';
const basePath = '/api/v1/job-seekers/me/profile';
const tokenFor = (id = userId) => jwt.sign({ id, role: 'JOB_SEEKER' }, process.env.JWT_ACCESS_SECRET);

beforeEach(() => {
  jest.resetAllMocks();
});

test.each(sections)('lists and changes the authenticated candidate’s %s', async (section, modelName, body, labelField, label) => {
  const model = prisma[modelName];
  const idField = `${modelName}Id`;
  const where = { [idField]: entryId, userId };
  const saved = { ...where, [labelField]: label };
  const expectedData = expect.objectContaining({ [labelField]: label });
  const path = `${basePath}/${section}`;
  const token = tokenFor();
  const api = request(app);
  findByUserId.mockResolvedValue({ userId });
  model.findMany.mockResolvedValue([saved]);
  model.findUnique.mockResolvedValue(saved);
  model.create.mockResolvedValue(saved);
  model.update.mockResolvedValue(saved);
  model.delete.mockResolvedValue(saved);

  const list = await api.get(path).auth(token, { type: 'bearer' }).expect(200);
  const entry = await api.get(`${path}/${entryId}`).auth(token, { type: 'bearer' }).expect(200);
  await api.post(path).auth(token, { type: 'bearer' }).send({ ...body, userId: otherUser }).expect(200);
  await api.put(`${path}/${entryId}`).auth(token, { type: 'bearer' }).send({ ...body, userId: otherUser }).expect(200);
  await api.delete(`${path}/${entryId}`).auth(token, { type: 'bearer' }).expect(200);

  expect(list.body.data).toEqual([saved]);
  expect(entry.body.data).toEqual(saved);
  expect(model.findMany).toHaveBeenCalledWith({ where: { userId } });
  expect(model.findUnique).toHaveBeenCalledWith({ where });
  expect(model.create).toHaveBeenCalledWith({ data: expect.objectContaining({ userId, [labelField]: label }) });
  expect(model.update).toHaveBeenCalledWith({ where, data: expectedData });
  expect(model.update.mock.calls[0][0].data).not.toHaveProperty('userId');
  expect(model.delete).toHaveBeenCalledWith({ where });
});

test('returns 404 for entries belonging to a different candidate', async () => {
  const path = `${basePath}/educations/${entryId}`;
  const token = tokenFor(otherUser);
  const where = { educationId: entryId, userId: otherUser };
  const notFound = Object.assign(new Error('No matching row'), { code: 'P2025' });
  prisma.education.findUnique.mockResolvedValue(null);
  prisma.education.update.mockRejectedValue(notFound);
  prisma.education.delete.mockRejectedValue(notFound);

  await request(app).get(path).auth(token, { type: 'bearer' }).expect(404);
  await request(app).put(path).auth(token, { type: 'bearer' })
    .send({ institution: 'College', major: 'Science', startDate: '2020-01-01' }).expect(404);
  await request(app).delete(path).auth(token, { type: 'bearer' }).expect(404);

  expect(prisma.education.findUnique).toHaveBeenCalledWith({ where });
  expect(prisma.education.update).toHaveBeenCalledWith(expect.objectContaining({ where }));
  expect(prisma.education.delete).toHaveBeenCalledWith({ where });
});

test.each([
  { institution: '', major: 'Science', startDate: '2020-01-01' },
  { institution: 'College', major: 'Science', startDate: '2020-02-30' },
  { institution: 'College', major: 'Science', startDate: '2020-01-01', endDate: '2019-12-30' },
  { institution: 'College', major: 'Science', startDate: '2020-01-01', description: 1 },
])('rejects invalid education data without writing it', async (body) => {
  await request(app).post(`${basePath}/educations`).auth(tokenFor(), { type: 'bearer' }).send(body).expect(400);
  expect(prisma.education.create).not.toHaveBeenCalled();
});
