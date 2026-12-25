import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const result = {};
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const useLocal = args.includes('--local');
const serviceName = args.find((arg) => !arg.startsWith('-'));

if (!serviceName) {
  console.error('Cách dùng: node scripts/run-integration-tests.mjs <company-service|notification-service> [--local]');
  process.exit(1);
}

const defaultDbByService = {
  'company-service': 'postgresql://test:test@127.0.0.1:55432/job_search_company_test?schema=public',
  'notification-service': 'postgresql://test:test@127.0.0.1:55432/job_search_notification_test?schema=public',
  'job-service': 'postgresql://test:test@127.0.0.1:55432/job_search_job_test?schema=public',
};

const testDbNameByService = {
  'company-service': 'job_search_company_test',
  'notification-service': 'job_search_notification_test',
  'job-service': 'job_search_job_test',
};

const serviceDir = path.join(rootDir, 'services', serviceName);
let databaseUrl = process.env.DATABASE_URL;
let rabbitUrl = process.env.RABBITMQ_URL;

if (useLocal) {
  const serviceEnvPath = path.join(serviceDir, '.env');
  const rootEnvPath = path.join(rootDir, '.env');
  const parsedServiceEnv = parseEnvFile(serviceEnvPath);
  const parsedRootEnv = parseEnvFile(rootEnvPath);

  if (!databaseUrl && parsedServiceEnv.DATABASE_URL && testDbNameByService[serviceName]) {
    const localUrl = new URL(parsedServiceEnv.DATABASE_URL);
    localUrl.pathname = `/${testDbNameByService[serviceName]}`;
    databaseUrl = localUrl.toString();
  }
  if (!rabbitUrl) {
    rabbitUrl = parsedServiceEnv.RABBITMQ_URL || parsedRootEnv.RABBITMQ_URL;
    if (!rabbitUrl && parsedRootEnv.RABBITMQ_USER && parsedRootEnv.RABBITMQ_PASS) {
      rabbitUrl = `amqp://${parsedRootEnv.RABBITMQ_USER}:${parsedRootEnv.RABBITMQ_PASS}@127.0.0.1:5672`;
    }
  }
}

if (!databaseUrl) {
  databaseUrl = defaultDbByService[serviceName];
}

if (!databaseUrl) {
  console.error(`Không có cấu hình DATABASE_URL mặc định cho ${serviceName}`);
  process.exit(1);
}

// Chốt chặn bảo vệ: từ chối chạy nếu DATABASE_URL không trỏ tới DB kiểm thử (_test)
let dbName = '';
try {
  dbName = new URL(databaseUrl).pathname.replace(/^\//, '');
} catch {
  console.error(`DATABASE_URL không hợp lệ: ${databaseUrl}`);
  process.exit(1);
}

if (!dbName.endsWith('_test')) {
  console.error(
    `[SAFETY GUARD] Từ chối chạy integration test vì database "${dbName}" không có hậu tố "_test".`
  );
  process.exit(1);
}

const env = {
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: databaseUrl,
  DATABASE_URL_TEST: databaseUrl,
  RABBITMQ_URL: rabbitUrl || 'amqp://guest:guest@127.0.0.1:56672',
  RABBITMQ_EXCHANGE: process.env.RABBITMQ_EXCHANGE || 'job_search_topic_exchange_test',
  RABBITMQ_DLX_EXCHANGE: process.env.RABBITMQ_DLX_EXCHANGE || 'job_search_dlx_test',
  RABBITMQ_MAIN_QUEUE: process.env.RABBITMQ_MAIN_QUEUE || 'notification_service_queue_test',
  RABBITMQ_DLQ_QUEUE: process.env.RABBITMQ_DLQ_QUEUE || 'notification_service_dlq_test',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'test_jwt_access_secret_32_chars_min',
  INTERNAL_SERVICE_KEY: process.env.INTERNAL_SERVICE_KEY || 'test_internal_service_key_32_chars',
};

console.log(`[Integration] Deploying migrations cho ${serviceName} (${dbName})...`);
execSync('npm run db:deploy', { cwd: serviceDir, env, stdio: 'inherit' });

console.log(`[Integration] Chạy Jest real-integration tests cho ${serviceName}...`);
execSync('npm run test:integration:real', { cwd: serviceDir, env, stdio: 'inherit' });
