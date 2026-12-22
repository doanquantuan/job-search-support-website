import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from '../services/company-service/node_modules/pg/lib/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(rootDir, 'services/company-service/.env'), quiet: true });

const targetDbs = ['job_search_company_test', 'job_search_notification_test'];
const baseUrl = process.env.DATABASE_URL;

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
