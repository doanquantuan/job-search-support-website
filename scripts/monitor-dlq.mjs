import 'dotenv/config';
import amqp from 'amqplib';
import {
  DEFAULT_DLQ_QUEUES,
  evaluateDlqStatus,
  formatPrometheusMetrics,
  sendAlertWebhook,
} from '../shared/rabbitmq/dlq-monitor.js';

async function fetchViaManagementApi(managementUrl, user, pass) {
  const endpoint = `${managementUrl.replace(/\/+$/, '')}/api/queues`;
  const auth = Buffer.from(`${user}:${pass}`).toString('base64');
  const res = await fetch(endpoint, {
    headers: { Authorization: `Basic ${auth}` },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    throw new Error(`RabbitMQ Management API returned HTTP ${res.status}`);
  }
  const allQueues = await res.json();
  return allQueues
    .filter((q) => typeof q.name === 'string' && q.name.endsWith('.dlq'))
    .map((q) => ({ name: q.name, messages: q.messages || 0, consumers: q.consumers || 0 }));
}

async function fetchViaAmqp(rabbitUrl, queueNames) {
  const conn = await amqp.connect(rabbitUrl);
  const results = [];
  try {
    for (const name of queueNames) {
      const ch = await conn.createChannel();
      try {
        const info = await ch.checkQueue(name);
        results.push({ name, messages: info.messageCount, consumers: info.consumerCount });
      } catch {
        results.push({ name, messages: 0, consumers: 0 });
      } finally {
        await ch.close().catch(() => {});
      }
    }
  } finally {
    await conn.close().catch(() => {});
  }
  return results;
}

function parseArgs(argv) {
  const args = {
    prometheus: false,
    json: false,
    failOnMessages: false,
    threshold: 0,
    rabbitUrl: process.env.RABBITMQ_URL || 'amqp://guest:guest@127.0.0.1:5672',
    managementUrl: process.env.RABBITMQ_MANAGEMENT_URL || '',
    managementUser: process.env.RABBITMQ_USER || 'guest',
    managementPass: process.env.RABBITMQ_PASS || 'guest',
    webhookUrl: process.env.DLQ_ALERT_WEBHOOK_URL || '',
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--prometheus') args.prometheus = true;
    else if (token === '--json') args.json = true;
    else if (token === '--fail-on-messages') args.failOnMessages = true;
    else if (token === '--threshold' && argv[i + 1]) {
      const val = Number.parseInt(argv[++i], 10);
      if (Number.isFinite(val) && val >= 0) args.threshold = val;
    } else if (token === '--webhook' && argv[i + 1]) {
      args.webhookUrl = argv[++i];
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const queues = args.managementUrl
    ? await fetchViaManagementApi(args.managementUrl, args.managementUser, args.managementPass)
    : await fetchViaAmqp(args.rabbitUrl, DEFAULT_DLQ_QUEUES);

  const report = evaluateDlqStatus(queues, args.threshold);

  if (args.prometheus) {
    process.stdout.write(formatPrometheusMetrics(report));
  } else if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`[DLQ Monitor] Trạng thái: ${report.healthy ? 'HEALTHY' : 'ALERT'} (tổng: ${report.totalMessages})`);
    for (const q of report.queues) {
      console.log(`- ${q.name}: ${q.messages} message(s)`);
    }
  }

  if (!report.healthy && args.webhookUrl) {
    await sendAlertWebhook(args.webhookUrl, report);
    console.log('[DLQ Monitor] Đã gửi cảnh báo qua webhook.');
  }

  if (args.failOnMessages && !report.healthy) {
    process.exit(2);
  }
}

main().catch((err) => {
  console.error('[DLQ Monitor] Lỗi:', err.message);
  process.exit(1);
});
