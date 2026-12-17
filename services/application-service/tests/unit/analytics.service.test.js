import assert from 'node:assert/strict';
import test from 'node:test';
import { AnalyticsService } from '../../src/services/analytics.service.js';

function makeAnalyticsService() {
  const database = { jobPost: { findMany() {} }, application: { count() {}, findMany() {}, groupBy() {} } };
  const companies = { getCompanyIdByRecruiter() {} };
  const jobs = { getJobViewsAnalytics() {} };
  const analyticsService = new AnalyticsService({ database, companies, jobs });
  return { analyticsService, database, companies, jobs };
}

const recruiterId = 'recruiter-1';
const companyId = 'company-1';
const dates = {
  now: new Date(2026, 11, 17, 12),
  current: new Date(2026, 11, 16, 10),
  previous: new Date(2026, 11, 10, 10),
};

for (const [timeRange, bucketCount] of [['7d', 7], ['30d', 4], ['quarter', 3], ['year', 4]]) {
  test(`supplies ${bucketCount} empty analytics buckets for ${timeRange} when the recruiter has no jobs`, async (t) => {
    const { analyticsService, database, companies, jobs } = makeAnalyticsService();
    t.mock.timers.enable({ apis: ['Date'], now: dates.now });
    const findJobs = t.mock.method(database.jobPost, 'findMany', async () => []);
    t.mock.method(companies, 'getCompanyIdByRecruiter', async () => null);
    const getViews = t.mock.method(jobs, 'getJobViewsAnalytics', async () => {
      assert.fail('No view lookup is necessary without jobs');
    });

    const result = await analyticsService.getRecruiterAnalytics(recruiterId, { timeRange });

    assert.deepEqual(findJobs.mock.calls[0].arguments[0].where, { recruiterId });
    assert.equal(getViews.mock.callCount(), 0);
    assert.equal(result.chart.length, bucketCount);
    assert.ok(result.chart.every((bucket) => bucket.apps === 0 && bucket.views === 0));
    assert.ok(result.funnel.every((stage) => stage.count === 0 && stage.pct === 0));
    assert.deepEqual(result.jobPerformances, []);
    assert.equal(result.kpis.conversionRate, '0.0%');
  });
}

test('aggregates company-scoped recruitment data and compares matching periods', async (t) => {
  const { analyticsService, database, companies, jobs } = makeAnalyticsService();
  t.mock.timers.enable({ apis: ['Date'], now: dates.now });
  t.mock.method(companies, 'getCompanyIdByRecruiter', async () => companyId);
  const jobId = 'job-1';
  const findJobs = t.mock.method(database.jobPost, 'findMany', async () => [{
    jobId, title: 'Engineer', status: 'PUBLISHED', createdAt: dates.previous,
  }]);
  const appScope = { jobId: { in: [jobId] } };
  const currentApps = [{ applicationId: 'a1', jobId, appliedAt: dates.current }];
  const allApps = ['APPLIED', 'VIEWED', 'REVIEWING', 'INTERVIEW', 'HIRED'].map((status) => ({
    applicationStatus: status, appliedAt: dates.current, statusHistories: [],
  }));
  allApps.push({ applicationStatus: 'HIRED', appliedAt: dates.previous, statusHistories: [] });

  const countApps = t.mock.method(database.application, 'count', async ({ where }) => {
    assert.deepEqual(where.jobId, appScope.jobId);
    return where.appliedAt.lte.getTime() === dates.now.getTime() ? 2 : 1;
  });
  t.mock.method(database.application, 'findMany', async ({ where }) => {
    assert.deepEqual(where.jobId, appScope.jobId);
    return where.appliedAt ? currentApps : allApps;
  });
  t.mock.method(database.application, 'groupBy', async ({ where }) => {
    assert.deepEqual(where, appScope);
    return [{ jobId, _count: { applicationId: 6 } }];
  });
  const readViews = t.mock.method(jobs, 'getJobViewsAnalytics', async () => ({
    totalCurrentViews: 20, totalPrevViews: 20, viewsGrowth: '+0%',
    chartViews: Array.from({ length: 6 }, (_item, index) => ({ views: index === 5 ? 4 : 0 })),
    viewsPerJob: { [jobId]: 20 },
    jobMetaPerJob: { [jobId]: { industry: 'Software', status: 'PUBLISHED' } },
  }));

  const result = await analyticsService.getRecruiterAnalytics(recruiterId, { jobId });

  assert.deepEqual(findJobs.mock.calls[0].arguments[0].where, { OR: [{ companyId }, { recruiterId }], jobId });
  assert.deepEqual(readViews.mock.calls[0].arguments, [recruiterId, '7d']);
  const [current, previous] = countApps.mock.calls.map(({ arguments: args }) => args[0].where.appliedAt);
  assert.equal(current.lte.getTime(), dates.now.getTime());
  assert.equal(previous.lte.getTime() + 1, current.gte.getTime());
  assert.equal(result.kpis.applications, 2);
  assert.equal(result.kpis.applicationsGrowth, '+100%');
  assert.equal(result.kpis.conversionRate, '10.0%');
  assert.equal(result.kpis.conversionGrowth, '+5.0%');
  assert.equal(result.kpis.hired, 1);
  assert.equal(result.chart[5].apps, 1);
  assert.equal(result.chart[5].views, 4);
  assert.deepEqual(result.funnel.map(({ count }) => count), [1, 1, 1, 1, 2]);
  assert.equal(result.jobPerformances[0].industry, 'Software');
  assert.equal(result.jobPerformances[0].convRate, 30);
});

test('returns application metrics when job-view analytics is unavailable', async (t) => {
  const { analyticsService, database, companies, jobs } = makeAnalyticsService();
  t.mock.method(console, 'warn', () => {});
  const findCompany = t.mock.method(companies, 'getCompanyIdByRecruiter', async () => null);
  const findJobs = t.mock.method(database.jobPost, 'findMany', async () => [{ jobId: 'job-1', title: 'Engineer', status: 'PUBLISHED' }]);
  t.mock.method(database.application, 'count', async () => 0);
  t.mock.method(database.application, 'findMany', async () => []);
  t.mock.method(database.application, 'groupBy', async () => []);
  t.mock.method(jobs, 'getJobViewsAnalytics', async () => { throw new Error('Job service unavailable'); });

  const result = await analyticsService.getRecruiterAnalytics(recruiterId, { isAdmin: true });

  assert.deepEqual(findJobs.mock.calls[0].arguments[0].where, {});
  assert.equal(findCompany.mock.callCount(), 0);
  assert.equal(result.kpis.views, 0);
  assert.equal(result.kpis.conversionRate, '0.0%');
  assert.deepEqual(result.jobPerformances.map(({ id, apps }) => ({ id, apps })), [{ id: 'job-1', apps: 0 }]);
});
