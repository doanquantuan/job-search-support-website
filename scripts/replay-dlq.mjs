import 'dotenv/config';
import amqp from 'amqplib';

const KNOWN_QUEUES = [
  'notification_service_queue',
  'user_service_auth_events',
  'application_job_sync_queue',
  'recommend_job_events_queue',
  'job_service_requests_queue',
  'company_service_job_requests_queue',
];

function parseArgs(argv) {
  const args = {
    list: false,
    dryRun: false,
    queue: null,
    limit: 100,
    url: process.env.RABBITMQ_URL || 'amqp://guest:guest@127.0.0.1:5672',
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--list') {
      args.list = true;
    } else if (token === '--dry-run') {
      args.dryRun = true;
    } else if (token === '--queue' && argv[i + 1]) {
      args.queue = argv[++i];
    } else if (token === '--limit' && argv[i + 1]) {
      const parsed = Number.parseInt(argv[++i], 10);
      if (Number.isFinite(parsed) && parsed > 0) args.limit = parsed;
    } else if (token === '--url' && argv[i + 1]) {
      args.url = argv[++i];
    }
  }
  return args;
}

function sendConfirmed(channel, queue, content, options) {
  return new Promise((resolve, reject) => {
    channel.sendToQueue(queue, content, options, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function listDlqs(connection, queueFilter) {
  const targets = queueFilter ? [queueFilter] : KNOWN_QUEUES;
  console.log('Kiểm tra số lượng message trong các Dead Letter Queue:');
  for (const baseQueue of targets) {
    const dlqName = baseQueue.endsWith('.dlq') ? baseQueue : `${baseQueue}.dlq`;
    const ch = await connection.createChannel();
    try {
      const info = await ch.checkQueue(dlqName);
      console.log(`- ${dlqName}: ${info.messageCount} message(s)`);
    } catch {
      console.log(`- ${dlqName}: (chưa tồn tại)`);
    } finally {
      await ch.close().catch(() => {});
    }
  }
}

async function replayDlq(connection, { queue, limit, dryRun }) {
  const mainQueue = queue.endsWith('.dlq') ? queue.slice(0, -4) : queue;
  const dlqName = `${mainQueue}.dlq`;
  const channel = await connection.createConfirmChannel();

  let replayed = 0;
  try {
    await channel.checkQueue(dlqName);

    while (replayed < limit) {
      const msg = await channel.get(dlqName, { noAck: false });
      if (!msg) break;

      const rawHeaders = { ...(msg.properties?.headers || {}) };
      delete rawHeaders['x-death'];
      delete rawHeaders['x-first-death-exchange'];
      delete rawHeaders['x-first-death-queue'];
      delete rawHeaders['x-first-death-reason'];

      const originalRoutingKey = rawHeaders['x-original-routing-key'] || msg.fields?.routingKey || mainQueue;
      const replayedHeaders = {
        ...rawHeaders,
        'x-retry-count': 0,
        'x-original-routing-key': originalRoutingKey,
        'x-replayed-at': new Date().toISOString(),
        'x-replayed-from': dlqName,
      };

      if (dryRun) {
        console.log(
          `[DRY-RUN] #${replayed + 1} routingKey=${originalRoutingKey} error=${rawHeaders['x-error-message'] || 'N/A'}`
        );
        channel.nack(msg, false, true);
        replayed += 1;
        break;
      }

      await sendConfirmed(channel, mainQueue, msg.content, {
        persistent: true,
        contentType: msg.properties?.contentType || 'application/json',
        headers: replayedHeaders,
      });
      channel.ack(msg);
      replayed += 1;
    }

    console.log(
      dryRun
        ? `[DLQ Replay] Đã xem trước ${replayed} message từ ${dlqName}.`
        : `[DLQ Replay] Đã đẩy lại ${replayed} message từ ${dlqName} về ${mainQueue}.`
    );
  } finally {
    await channel.close().catch(() => {});
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.list && !args.queue) {
    console.log(
      'Cách dùng:\n' +
        '  node scripts/replay-dlq.mjs --list [--queue <name>]\n' +
        '  node scripts/replay-dlq.mjs --queue <main_queue_name> [--limit 50] [--dry-run]'
    );
    process.exit(1);
  }

  const connection = await amqp.connect(args.url);
  try {
    if (args.list) {
      await listDlqs(connection, args.queue);
    } else {
      await replayDlq(connection, args);
    }
  } finally {
    await connection.close().catch(() => {});
  }
}

main().catch((err) => {
  console.error('[DLQ Replay] Lỗi:', err.message);
  process.exit(1);
});
