import http from 'node:http';
import amqp from 'amqplib';
import jwt from 'jsonwebtoken';
import { io as Client } from 'socket.io-client';
import prisma from '../../src/config/prisma.js';
import config from '../../src/config/env.config.js';
import app from '../../src/app.js';
import { initSocketServer } from '../../src/sockets/socket.server.js';
import {
  startNotificationConsumer,
  stopNotificationConsumer,
} from '../../src/queues/notification.consumer.js';

describe('Notification Service Real PostgreSQL, RabbitMQ & Socket.IO Integration Tests', () => {
  let server;
  let ioServer;
  let port;
  const recruiterId = '30000000-0000-4000-8000-000000000001';
  const adminId = '30000000-0000-4000-8000-000000000099';
  const seekerId = '30000000-0000-4000-8000-000000000002';

  beforeAll(async () => {
    if (!process.env.DATABASE_URL?.includes('_test')) {
      throw new Error('Integration test chỉ được chạy trên database có hậu tố _test');
    }

    await prisma.$executeRawUnsafe('TRUNCATE TABLE "notifications" RESTART IDENTITY CASCADE');

    // Dọn sạch message tồn đọng trong queue trước khi khởi chạy consumer test
    const initConn = await amqp.connect(config.RABBITMQ.URL);
    const initCh = await initConn.createChannel();
    await initCh.assertExchange(config.RABBITMQ.DLX_EXCHANGE, 'topic', { durable: true });
    await initCh.assertQueue(config.RABBITMQ.MAIN_QUEUE, {
      durable: true,
      arguments: { 'x-dead-letter-exchange': config.RABBITMQ.DLX_EXCHANGE },
    }).catch(() => {});
    await initCh.purgeQueue(config.RABBITMQ.MAIN_QUEUE).catch(() => {});
    await initCh.close();
    await initConn.close();

    server = http.createServer(app);
    ioServer = initSocketServer(server);
    await new Promise((resolve) => server.listen(0, resolve));
    port = server.address().port;

    await startNotificationConsumer();
  });

  afterAll(async () => {
    await stopNotificationConsumer();
    ioServer?.close();
    await new Promise((resolve) => server?.close(resolve));
    await prisma.$disconnect();
  });

  const publishRawEvent = async (routingKey, payload) => {
    const conn = await amqp.connect(config.RABBITMQ.URL);
    const ch = await conn.createChannel();
    await ch.assertExchange(config.RABBITMQ.EXCHANGE, 'topic', { durable: true });
    ch.publish(config.RABBITMQ.EXCHANGE, routingKey, Buffer.from(JSON.stringify(payload)), {
      persistent: true,
      contentType: 'application/json',
    });
    await ch.close();
    await conn.close();
  };

  const waitForRecord = async (eventId, userId, timeoutMs = 6000) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const record = await prisma.notification.findUnique({
        where: { eventId_userId: { eventId, userId } },
      });
      if (record) return record;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error(`Hết thời gian chờ bản ghi notification ${eventId}`);
  };

  it('nhận company.verification.status_changed từ RabbitMQ, lưu PostgreSQL, chống trùng và phát Socket.IO realtime', async () => {
    const token = jwt.sign(
      { id: recruiterId, role: 'RECRUITER' },
      config.JWT.ACCESS_SECRET,
      { expiresIn: '1h' }
    );
    const socket = Client(`http://127.0.0.1:${port}`, {
      auth: { token: `Bearer ${token}` },
      transports: ['websocket'],
    });

    await new Promise((resolve, reject) => {
      socket.on('connect', resolve);
      socket.on('connect_error', reject);
    });

    const socketEventPromise = new Promise((resolve) => {
      socket.once('notification:new', resolve);
    });

    const eventId = `int-verify-${Date.now()}`;
    const eventPayload = {
      event: 'company.verification.status_changed',
      data: {
        eventId,
        recipientId: recruiterId,
        companyId: '20000000-0000-4000-8000-000000000001',
        companyName: 'FPT Software',
        verificationStatus: 'APPROVED',
      },
    };

    // Gửi 2 lần liên tiếp cùng eventId + recipientId để kiểm chứng idempotency thật trên DB
    await publishRawEvent('company.verification.status_changed', eventPayload);
    await publishRawEvent('company.verification.status_changed', eventPayload);

    const [saved, realtimeDto] = await Promise.all([
      waitForRecord(eventId, recruiterId),
      socketEventPromise,
    ]);

    expect(saved.type).toBe('COMPANY');
    expect(saved.targetUrl).toBe('/recruiter/verification');
    expect(realtimeDto.title).toContain('phê duyệt');

    const count = await prisma.notification.count({
      where: { eventId, userId: recruiterId },
    });
    expect(count).toBe(1);

    socket.disconnect();
  });

  it('message thiếu recipientId bị đẩy sang DLQ (job_search_dlx) và không làm nghẽn hàng đợi', async () => {
    const conn = await amqp.connect(config.RABBITMQ.URL);
    const ch = await conn.createChannel();
    await ch.assertExchange(config.RABBITMQ.DLX_EXCHANGE, 'topic', { durable: true });
    const dlq = await ch.assertQueue('test_dlq_inspector', { exclusive: true, autoDelete: true });
    await ch.bindQueue(dlq.queue, config.RABBITMQ.DLX_EXCHANGE, '#');

    const dlqPromise = new Promise((resolve) => {
      ch.consume(dlq.queue, (msg) => {
        if (msg) {
          ch.ack(msg);
          resolve(JSON.parse(msg.content.toString()));
        }
      });
    });

    await publishRawEvent('auth.password_changed', {
      eventId: 'bad-missing-recipient',
      data: {},
    });

    const dlqPayload = await Promise.race([
      dlqPromise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('DLQ timeout')), 5000)),
    ]);
    expect(dlqPayload.eventId).toBe('bad-missing-recipient');

    await ch.close();
    await conn.close();
  });

  it('phát ADMIN_GROUP tới admin:room và company.job_posted tới follower', async () => {
    const adminToken = jwt.sign(
      { id: adminId, role: 'ADMIN' },
      config.JWT.ACCESS_SECRET,
      { expiresIn: '1h' }
    );
    const adminSocket = Client(`http://127.0.0.1:${port}`, {
      auth: { token: `Bearer ${adminToken}` },
      transports: ['websocket'],
    });
    await new Promise((resolve) => adminSocket.on('connect', resolve));

    const adminNotifPromise = new Promise((resolve) => {
      adminSocket.once('notification:new', resolve);
    });

    const alertEventId = `int-alert-${Date.now()}`;
    await publishRawEvent('job.report_alert', {
      eventId: alertEventId,
      data: { jobId: 'job-x', jobTitle: 'Tin vi phạm' },
    });

    const adminDto = await adminNotifPromise;
    expect(adminDto.type).toBe('SECURITY');
    adminSocket.disconnect();

    const jobEventId = `int-job-${Date.now()}`;
    await publishRawEvent('company.job_posted', {
      eventId: jobEventId,
      recipientId: seekerId,
      data: {
        jobId: 'job-new-1',
        jobTitle: 'Backend Go',
        companyName: 'VNG Corporation',
      },
    });

    const jobSaved = await waitForRecord(jobEventId, seekerId);
    expect(jobSaved.type).toBe('JOB');
    expect(jobSaved.targetUrl).toBe('/jobs/job-new-1');
  });
});
