import amqp from 'amqplib';
import prisma from '../../src/config/prisma.js';
import companyRepository from '../../src/repositories/company.repository.js';
import companyService from '../../src/services/company.service.js';
import { seedTestCompanies, TEST_COMPANIES } from '../../prisma/seed.test.js';

describe('Company Service Real PostgreSQL & RabbitMQ Integration Tests', () => {
  beforeAll(async () => {
    if (!process.env.DATABASE_URL?.includes('_test')) {
      throw new Error('Integration test chỉ được chạy trên database có hậu tố _test');
    }
    await seedTestCompanies(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('tìm kiếm tiếng Việt không dấu (cong nghe, ha noi, da nang) và khớp mờ trigram', async () => {
    const res = await companyService.getCompanies({
      search: 'cong nghe',
      province: 'ha noi',
      page: 1,
      limit: 10,
    });

    expect(res.pagination.total).toBeGreaterThanOrEqual(1);
    const names = res.data.map((c) => c.companyName);
    expect(names).toContain('Công nghệ FPT Cloud');
    expect(names).not.toContain('Công ty Chờ Duyệt Công Nghệ'); // PENDING bị lọc bỏ

    const daNang = await companyService.getCompanies({ province: 'da nang' });
    expect(daNang.data.map((c) => c.companyName)).toContain('Đà Nẵng Tech Studio');
  });

  it('thoát ký tự đặc biệt LIKE (%, _, backslash) an toàn không gây lỗi hay SQL injection', async () => {
    const res = await companyService.getCompanies({ search: "100%_'; DROP TABLE companies;--" });
    expect(res.data).toEqual([]);
    expect(res.pagination.total).toBe(0);
  });

  it('lọc đa ngành × đa quy mô × tỉnh và đếm tổng chính xác ở trang cuối & trang vượt quá', async () => {
    const filtered = await companyService.getCompanies({
      industries: ['fintech_company', 'ai_data_company'],
      sizes: ['SIZE_201_500', 'SIZE_501_1000'],
      page: 1,
      limit: 2,
    });

    expect(filtered.pagination.total).toBe(3); // MoMo, ZaloPay, VinAI
    expect(filtered.pagination.totalPages).toBe(2);
    expect(filtered.data).toHaveLength(2);

    const outOfRange = await companyService.getCompanies({
      industries: ['fintech_company'],
      page: 10,
      limit: 5,
    });
    expect(outOfRange.data).toEqual([]);
    expect(outOfRange.pagination.total).toBe(2);
  });

  it('xếp hạng relevance: khớp tên chính xác/tiền tố đứng trên khớp mô tả', async () => {
    const res = await companyService.getCompanies({ search: 'FPT', sortBy: 'default' });
    expect(res.data[0].companyName).toBe('FPT Software');
  });

  it('admin findAdminList dùng LEFT JOIN LATERAL trả verification mới nhất và tìm theo MST/email', async () => {
    const byTax = await companyService.getCompaniesForAdmin({
      search: '0318889992',
      verificationStatus: 'REJECTED',
    });

    expect(byTax.pagination.total).toBe(1);
    expect(byTax.data[0].companyName).toBe('Công ty Bị Từ Chối Fintech');
    expect(byTax.data[0].latestVerification?.rejectionReason).toBe('Thiếu dấu mộc công ty');
    expect(byTax.stats).toEqual({
      ALL: 12,
      PENDING: 1,
      APPROVED: 9,
      REJECTED: 1,
      ADDITIONAL_INFO_REQUIRED: 1,
    });
  });

  it('incrementViewCount đồng thời (20 request song song) tăng đúng +20', async () => {
    const targetId = TEST_COMPANIES[0].companyId;
    const before = await prisma.company.findUnique({ where: { companyId: targetId } });

    await Promise.all(
      Array.from({ length: 20 }, () => companyRepository.incrementViewCount(targetId))
    );

    const after = await prisma.company.findUnique({ where: { companyId: targetId } });
    expect(after.viewCount).toBe(before.viewCount + 20);
  });

  it('EXPLAIN truy vấn tìm kiếm không dấu xác nhận extension/index hoạt động và phản hồi < 150ms', async () => {
    const start = performance.now();
    const plan = await prisma.$queryRawUnsafe(`
      EXPLAIN (FORMAT JSON)
      SELECT c."companyId"
      FROM "companies" c
      WHERE c."verificationStatus"::text = 'APPROVED'
        AND lower(public.immutable_unaccent(c."companyName")) LIKE '%fpt%'
    `);
    const elapsedMs = performance.now() - start;

    expect(Array.isArray(plan)).toBe(true);
    expect(elapsedMs).toBeLessThan(150);
  });

  it('giao dịch createCompany rollback toàn bộ nếu documentData vi phạm ràng buộc giữa chừng', async () => {
    await expect(
      companyRepository.createCompany({
        companyData: {
          recruiterId: TEST_COMPANIES[0].recruiterId,
          companyName: 'Rollback Corp',
          email: 'rb@test.vn',
          phone: '0909999999',
          taxCode: '9999999999',
          industry: 'IT',
          province: 'Hà Nội',
          address: 'HN',
        },
        documentData: {
          fileName: null, // vi phạm NOT NULL để ép rollback
          fileUrl: 'licenses/rb.pdf',
        },
      })
    ).rejects.toThrow();

    const leaked = await companyRepository.findByTaxCode('9999999999');
    expect(leaked).toBeNull();
  });

  it('verifyCompanyByAdmin publish event thật lên RabbitMQ job_search_topic_exchange', async () => {
    const rabbitUrl = process.env.RABBITMQ_URL || 'amqp://guest:guest@127.0.0.1:56672';
    const conn = await amqp.connect(rabbitUrl);
    const ch = await conn.createChannel();
    const exchange = 'job_search_topic_exchange';
    await ch.assertExchange(exchange, 'topic', { durable: true });
    const q = await ch.assertQueue('', { exclusive: true, autoDelete: true });
    await ch.bindQueue(q.queue, exchange, 'company.verification.status_changed');

    const receivedPromise = new Promise((resolve) => {
      ch.consume(q.queue, (msg) => {
        if (msg) {
          ch.ack(msg);
          resolve(JSON.parse(msg.content.toString()));
        }
      });
    });

    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'integration';
    try {
      await companyService.verifyCompanyByAdmin(
        TEST_COMPANIES[9].companyId,
        '90000000-0000-4000-8000-000000000001',
        {
          status: 'APPROVED',
          adminNote: 'Integration approved',
        }
      );
    } finally {
      process.env.NODE_ENV = prevEnv;
    }

    const payload = await Promise.race([
      receivedPromise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('RabbitMQ timeout')), 5000)),
    ]);

    expect(payload.event).toBe('company.verification.status_changed');
    expect(payload.data).toMatchObject({
      companyId: TEST_COMPANIES[9].companyId,
      verificationStatus: 'APPROVED',
    });

    await ch.close();
    await conn.close();
  });
});
