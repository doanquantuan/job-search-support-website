#!/usr/bin/env bash
set -Eeuo pipefail
source "$(dirname "$0")/release-common.sh"
release=${1:?Set the release directory}

for db in "${databases[@]}"; do
  if ! compose "$release" run --rm --no-deps -T "$db-service" node --input-type=module - <<'NODE'
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

const prismaUrl = new URL(process.env.DATABASE_URL);
const schema = prismaUrl.searchParams.get('schema') || 'public';
const sqlIdent = '"' + schema.replaceAll('"', '""') + '"';
prismaUrl.searchParams.delete('schema');
const client = new pg.Client({ connectionString: prismaUrl.toString(), connectionTimeoutMillis: 5000, query_timeout: 5000 });

try {
  await client.connect();
  const { rows: tables } = await client.query(
    'SELECT tablename FROM pg_tables WHERE schemaname = $1', [schema]
  );
  if (tables.length) {
    if (!tables.some(row => row.tablename === '_prisma_migrations')) {
      console.error('Existing database has no Prisma migration ledger.');
      process.exitCode = 1;
    } else {
      const { rows: ledger } = await client.query(
        `SELECT migration_name, finished_at FROM ${sqlIdent}."_prisma_migrations" WHERE rolled_back_at IS NULL`
      );
      if (ledger.some(row => !row.finished_at)) {
        console.error('A previous Prisma migration is unfinished.');
        process.exitCode = 1;
      }
      const applied = new Set(ledger.filter(row => row.finished_at).map(row => row.migration_name));
      const directory = 'prisma/migrations';
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        if (!entry.isDirectory() || applied.has(entry.name)) continue;
        const sql = await readFile(`${directory}/${entry.name}/migration.sql`, 'utf8');
        if (/\b(?:DROP|TRUNCATE|DELETE|RENAME)\b|\bALTER\s+COLUMN\b|\bUPDATE\b\s+[\w"\.]+\s+SET\b/i.test(sql.replace(/\/\*[\s\S]*?\*\/|--[^\n]*/g, ''))) {
          console.error('Pending migration requires operator review:', entry.name);
          process.exitCode = 1;
        }
      }
    }
  }
} catch {
  console.error('Unable to verify PostgreSQL migration safety.');
  process.exitCode = 1;
} finally {
  await client.end();
}
NODE
  then
    echo "Migration preflight failed for $db" >&2
    exit 1
  fi
done
