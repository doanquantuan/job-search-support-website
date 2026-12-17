import assert from 'node:assert/strict';
import test from 'node:test';
import { ApplicationRepository } from '../../src/repositories/application.repository.js';

const applicationId = 'application-1';
const jobId = 'job-1';
const jobSeekerId = 'seeker-1';
const recruiterId = 'recruiter-1';
const companyId = 'company-1';

test('creates an application, job snapshot and initial status history in one transaction', async (t) => {
  const application = { applicationId, jobId, jobSeekerId, applicationStatus: 'APPLIED' };
  const upsertJob = t.mock.fn();
  const createApplication = t.mock.fn(() => application);
  const createHistory = t.mock.fn();
  const transaction = t.mock.fn(async (run) => run({
    jobPost: { upsert: upsertJob },
    application: { create: createApplication },
    applicationStatusHistory: { create: createHistory },
  }));
  const repository = new ApplicationRepository({ $transaction: transaction });

  const result = await repository.createApplication({
    jobSeekerId, jobId, recruiterId, companyId, jobTitle: 'Engineer', cvTitle: 'Example CV',
  });

  assert.equal(result, application);
  assert.equal(transaction.mock.callCount(), 1);
  assert.deepEqual(upsertJob.mock.calls[0].arguments[0], {
    where: { jobId }, update: { title: 'Engineer', recruiterId, companyId },
    create: { jobId, title: 'Engineer', recruiterId, companyId },
  });
  const [creation] = createApplication.mock.calls[0].arguments;
  assert.equal(creation.data.applicationStatus, 'APPLIED');
  assert.equal(creation.data.cvTitle, 'Example CV');
  const [history] = createHistory.mock.calls[0].arguments;
  assert.equal(history.data.applicationStatus, 'APPLIED');
  assert.equal(history.data.changedBy, jobSeekerId);
  assert.equal(history.data.applicationId, applicationId);
});

test('upserts candidate data before creating dependent records', async (t) => {
  const upsertUser = t.mock.fn();
  const upsertJobSeeker = t.mock.fn(() => ({ userId: jobSeekerId }));
  const repository = new ApplicationRepository({
    $transaction: async (run) => run({ user: { upsert: upsertUser }, jobSeeker: { upsert: upsertJobSeeker } }),
  });

  assert.deepEqual(await repository.ensureJobSeekerExists(jobSeekerId), { userId: jobSeekerId });
  assert.deepEqual(upsertUser.mock.calls[0].arguments[0].where, { id: jobSeekerId });
  assert.deepEqual(upsertJobSeeker.mock.calls[0].arguments[0].where, { userId: jobSeekerId });
});

test('applies job, company, role and state filters to listing and count consistently', async (t) => {
  const list = t.mock.fn(async () => [{ applicationId }]);
  const count = t.mock.fn(async () => 16);
  const repository = new ApplicationRepository({ application: { findMany: list, count } });
  const filter = { page: 2, limit: 5, status: 'viewed', jobId };

  const result = await repository.findApplicationsByRecruiter(recruiterId, filter, companyId);
  await repository.findApplicationsByRecruiter(recruiterId, { status: 'ALL' }, null, true);
  await repository.findApplicationsByJobId(jobId, { status: 'applied' });
  await repository.findApplicationsByJobSeeker(jobSeekerId, { status: 'HIRED' });

  const expectedScopes = [
    { jobPost: { OR: [{ companyId }, { recruiterId }] }, applicationStatus: 'VIEWED', jobId },
    {},
    { jobId, applicationStatus: 'APPLIED' },
    { jobSeekerId, applicationStatus: 'HIRED' },
  ];
  assert.deepEqual(list.mock.calls.map((call) => call.arguments[0].where), expectedScopes);
  assert.deepEqual(count.mock.calls.map((call) => call.arguments[0].where), expectedScopes);
  assert.equal(list.mock.calls[0].arguments[0].skip, 5);
  assert.equal(list.mock.calls[0].arguments[0].take, 5);
  assert.equal(result.pagination.totalPages, 4);
  assert.deepEqual(result.data, [{ applicationId }]);
});

test('persists the withdrawal together with its status history', async (t) => {
  const update = t.mock.fn();
  const createHistory = t.mock.fn();
  const findUnique = t.mock.fn(async () => ({ applicationId, applicationStatus: 'WITHDRAWN' }));
  const transaction = t.mock.fn(async (run) => run({
    application: { update, findUnique },
    applicationStatusHistory: { create: createHistory },
  }));
  const repository = new ApplicationRepository({ $transaction: transaction });

  const result = await repository.withdrawApplication(applicationId, jobSeekerId, 'Withdrew');

  assert.equal(result.applicationStatus, 'WITHDRAWN');
  assert.equal(transaction.mock.callCount(), 1);
  assert.deepEqual(update.mock.calls[0].arguments[0], {
    where: { applicationId }, data: { applicationStatus: 'WITHDRAWN' },
  });
  assert.deepEqual(createHistory.mock.calls[0].arguments[0].data, {
    applicationId, applicationStatus: 'WITHDRAWN', changedBy: jobSeekerId, note: 'Withdrew',
  });
});

test('looks up detail with related job, candidate and state history', async (t) => {
  const findUnique = t.mock.fn(async () => ({ applicationId }));
  const repository = new ApplicationRepository({ application: { findUnique } });

  assert.deepEqual(await repository.findApplicationById(applicationId), { applicationId });
  assert.deepEqual(findUnique.mock.calls[0].arguments[0], {
    where: { applicationId },
    include: { jobPost: true, jobSeeker: { include: { user: true } }, statusHistories: { orderBy: { changedAt: 'desc' } } },
  });
});

test('increments the reminder count and records when it was sent', async (t) => {
  const now = new Date('2026-12-17T12:00:00Z');
  t.mock.timers.enable({ apis: ['Date'], now });
  const update = t.mock.fn(async () => ({ applicationId, reminderCount: 1 }));
  const repository = new ApplicationRepository({ application: { update } });

  assert.deepEqual(await repository.updateApplicationReminder(applicationId), { applicationId, reminderCount: 1 });
  assert.deepEqual(update.mock.calls[0].arguments[0].data, {
    lastRemindedAt: now, reminderCount: { increment: 1 },
  });
});
