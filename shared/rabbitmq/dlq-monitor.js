export const DEFAULT_DLQ_QUEUES = [
  'notification_service_queue.dlq',
  'user_service_auth_events.dlq',
  'application_job_sync_queue.dlq',
  'recommend_job_events_queue.dlq',
  'job_service_requests_queue.dlq',
  'company_service_job_requests_queue.dlq',
];

export function evaluateDlqStatus(queues, threshold = 0) {
  const normalized = queues.map((q) => ({
    name: q.name,
    messages: Number(q.messages || 0),
    consumers: Number(q.consumers || 0),
  }));
  const alerts = normalized.filter((q) => q.messages > threshold);
  const totalMessages = normalized.reduce((sum, q) => sum + q.messages, 0);
  return {
    checkedAt: new Date().toISOString(),
    threshold,
    healthy: alerts.length === 0,
    totalMessages,
    queues: normalized,
    alerts,
  };
}

export function formatPrometheusMetrics(report) {
  const lines = [
    '# HELP jobloria_rabbitmq_dlq_messages Current number of messages in RabbitMQ Dead Letter Queues',
    '# TYPE jobloria_rabbitmq_dlq_messages gauge',
  ];
  for (const q of report.queues) {
    const safeName = String(q.name).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    lines.push(`jobloria_rabbitmq_dlq_messages{queue="${safeName}"} ${q.messages}`);
  }
  lines.push(`jobloria_rabbitmq_dlq_alerting ${report.healthy ? 0 : 1}`);
  return `${lines.join('\n')}\n`;
}

export async function sendAlertWebhook(webhookUrl, report) {
  if (!webhookUrl || report.healthy) return false;
  const summary = report.alerts.map((a) => `${a.name}=${a.messages}`).join(', ');
  const text = `[Jobloria Alert] RabbitMQ DLQ có ${report.totalMessages} message lỗi (${summary}) lúc ${report.checkedAt}`;
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, content: text, report }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new Error(`Alert webhook trả về HTTP ${response.status}`);
  }
  return true;
}

export default {
  DEFAULT_DLQ_QUEUES,
  evaluateDlqStatus,
  formatPrometheusMetrics,
  sendAlertWebhook,
};
