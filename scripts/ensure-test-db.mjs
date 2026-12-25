import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from '../services/company-service/node_modules/pg/lib/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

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

const serviceEnv = parseEnvFile(path.join(rootDir, 'services/company-service/.env'));
const targetDbs = ['job_search_company_test', 'job_search_notification_test'];
const baseUrl = process.env.DATABASE_URL || serviceEnv.DATABASE_URL;

if (!baseUrl) {
  console.error('Thiếu DATABASE_URL để tạo database test local.');
  process.exit(1);
}

const adminUrl = new URL(baseUrl);
adminUrl.pathname = '/postgres';

const client = new pg.Client({ connectionString: adminUrl.toString() });
await client.connect();

for (const db of targetDbs) {
  if (!db.endsWith('_test')) {
    throw new Error(`Refusing non-test DB: ${db}`);
  }
  const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [db]);
  if (exists.rowCount === 0) {
    await client.query(`CREATE DATABASE "${db}"`);
    console.log(`Created database: ${db}`);
  } else {
    console.log(`Database already exists: ${db}`);
  }
}

await client.end();
