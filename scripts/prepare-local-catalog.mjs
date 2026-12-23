import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { companies, jobs, logoUpdates } from './local-catalog-data.mjs';

const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
const assets = new URL('../frontend/public/', import.meta.url);
const companyNames = new Map(companies.map((company) => [company.companyId, company.companyName]));

async function loadService(name) {
  const require = createRequire(new URL(`../services/${name}-service/package.json`, import.meta.url));
  const { parse } = require('dotenv');
  const envFile = new URL(`../services/${name}-service/.env`, import.meta.url);
  const env = parse(readFileSync(envFile));
  const databaseUrl = new URL(env.DATABASE_URL);
  if (!loopbackHosts.has(databaseUrl.hostname) || env.NODE_ENV === 'production') {
    throw new Error(`Dữ liệu giới thiệu chỉ dùng cho cơ sở dữ liệu local (${name}).`);
  }
  const previousDatabaseUrl = process.env.DATABASE_URL;
  process.env.DATABASE_URL = databaseUrl.href;
  let client;
  try {
    ({ default: client } = await import(`../services/${name}-service/src/config/prisma.js`));
  } finally {
    if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDatabaseUrl;
  }
  return { client, env };
}

function checkAssets() {
  for (const company of companies) {
    for (const path of [company.logo, ...company.environmentImages]) {
      readFileSync(new URL(path.slice(1), assets));
    }
  }
  for (const [, , nextLogo] of logoUpdates) {
    readFileSync(new URL(`companies/logos/${nextLogo}`, assets));
  }
}

function jobData(entry, now) {
  const company = companies[entry.company];
  const [experienceMin, experienceMax] = entry.experience;
  const [salaryMin, salaryMax] = entry.salary?.map((millions) => millions * 1_000_000) || [];
  return {
    companyId: company.companyId,
    userId: company.recruiterId,
    title: entry.title,
    province: entry.province,
    address: entry.province === company.province ? company.address : entry.province,
    description: `${entry.description}\n\nTin minh họa trên Jobloria. Xem website doanh nghiệp để biết cơ hội tuyển dụng hiện tại.`,
    requirements: `Có kiến thức thực hành về ${entry.skills.join(', ')}. Có thể giải thích cách xử lý vấn đề trong một dự án đã tham gia.`,
    benefits: 'Trao đổi điều kiện làm việc và quyền lợi khi phỏng vấn.',
    workingHours: 'Thứ Hai đến Thứ Sáu',
    salaryType: entry.salary ? 'RANGE' : 'NEGOTIABLE',
    salaryMin: salaryMin ?? null,
    salaryMax: salaryMax ?? null,
    experienceMin,
    experienceMax,
    jobLevel: entry.level,
    educationLevel: 'NO_REQUIREMENT',
    vacancies: entry.level === 'INTERN' ? 2 : 1,
    workMode: entry.mode,
    employmentType: entry.type || 'FULL_TIME',
    skills: entry.skills,
    status: 'PUBLISHED',
    publishedAt: now,
    deadline: new Date(now.getTime() + 35 * 86_400_000),
  };
}

async function prepareCompanies(db) {
  for (const company of companies) {
    await db.company.upsert({
      where: { companyId: company.companyId },
      create: {
        ...company,
        // These reserved records exist only in the local presentation catalog.
        taxCode: `LOCAL-${company.companyId.slice(-4)}`,
        email: '',
        phone: '',
        verificationStatus: 'APPROVED',
      },
      update: { logo: company.logo, environmentImages: company.environmentImages },
    });
  }
  for (const [companyId, previous, next] of logoUpdates) {
    await db.company.updateMany({
      where: { companyId, logo: `/companies/logos/${previous}` },
      data: { logo: `/companies/logos/${next}` },
    });
  }
}

async function prepareJobs(db, specializations) {
  const include = { jobPostSpecializations: { include: { specialization: { include: { occupation: true } } } } };
  return db.$transaction(async (tx) => {
    const now = new Date();
    const catalog = [];
    for (const entry of jobs) {
      const jobId = `35000000-0000-4000-8000-${String(entry.id).padStart(12, '0')}`;
      const data = jobData(entry, now);
      catalog.push(await tx.jobPost.upsert({
        where: { jobId },
        create: { jobId, ...data },
        update: data,
      }));
      const specializationId = specializations.get(entry.specialization);
      if (specializationId) {
        await tx.jobPostSpecialization.upsert({
          where: { jobId_specializationId: { jobId, specializationId } },
          create: { jobId, specializationId },
          update: {},
        });
      }
    }

    // Match both the reserved UUID series and the title assigned by the recommendation fixture.
    const prefixed = await tx.jobPost.findMany({
      where: { title: { startsWith: '[Test] ' } },
      select: { jobId: true },
    });
    const archivedIds = prefixed
      .map(({ jobId }) => jobId)
      .filter((jobId) => /^3ef00000-0000-4000-8000-\d{12}$/.test(jobId));
    const archived = await tx.jobPost.updateMany({
      where: { jobId: { in: archivedIds }, status: 'PUBLISHED' },
      data: { status: 'CLOSED' },
    });

    const indexed = await tx.jobPost.findMany({
      where: { jobId: { in: [...catalog.map(({ jobId }) => jobId), ...archivedIds] } },
      include,
    });
    return { indexed, archived: archived.count };
  });
}

async function main() {
  checkAssets();
  const company = await loadService('company');
  const job = await loadService('job');
  try {
    const elasticUrl = new URL(job.env.ELASTICSEARCH_NODE || 'http://localhost:9200');
    const queueUrl = new URL(job.env.RABBITMQ_URL || 'amqp://localhost:5672');
    if (!loopbackHosts.has(elasticUrl.hostname) || !loopbackHosts.has(queueUrl.hostname)) {
      throw new Error('Chỉ đồng bộ Elasticsearch và RabbitMQ local.');
    }
    process.env.ELASTICSEARCH_NODE = elasticUrl.href;
    process.env.ELASTICSEARCH_INDEX = job.env.ELASTICSEARCH_INDEX || 'jobs';
    process.env.RABBITMQ_URL = queueUrl.href;

    const { ensureIndex, bulkIndexJobs } = await import('../services/job-service/src/search/jobIndex.js');
    await ensureIndex();
    const specializationIds = [...new Set(jobs.map(({ specialization }) => specialization))];
    const specializations = new Map(
      (await job.client.specialization.findMany({
        where: {
          specializationId: {
            in: specializationIds.map((code) => `20000000-0000-4000-8000-${String(code).padStart(12, '0')}`),
          },
        },
        select: { specializationId: true },
      })).map(({ specializationId }) => [Number(specializationId.slice(-12)), specializationId]),
    );
    await prepareCompanies(company.client);
    const { indexed, archived } = await prepareJobs(job.client, specializations);
    const result = await bulkIndexJobs(indexed.map((entry) => ({
      job: entry,
      companyInfo: companyNames.has(entry.companyId) ? { companyName: companyNames.get(entry.companyId) } : null,
    })));
    if (result.errors) throw new Error('Đồng bộ tìm kiếm chưa hoàn tất. Có thể chạy lại lệnh.');
    const { publish } = await import('../shared/rabbitmq/publisher.js');
    const { closeRabbitMQ } = await import('../shared/rabbitmq/connection.js');
    try {
      for (const { jobId } of indexed) {
        await publish({ exchange: 'job_exchange', routingKey: 'job.updated', data: { jobId } });
      }
    } finally {
      await closeRabbitMQ();
    }
    console.log(`Đã nạp ${companies.length} doanh nghiệp, ${jobs.length} tin minh họa và đóng ${archived} tin kiểm thử.`);
  } finally {
    await Promise.all([company.client.$disconnect(), job.client.$disconnect()]);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
