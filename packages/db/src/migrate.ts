// pnpm migrate   -> run the SQL files of packages/db/migrations that have not run yet
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeDb, pool } from './index';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../migrations');
const client = await pool().connect();
try {
  await client.query('create table if not exists schema_migrations (name text primary key, at timestamptz not null default now())');
  const done = new Set((await client.query<{ name: string }>('select name from schema_migrations')).rows.map((r) => r.name));
  for (const f of (await fs.readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    await client.query('begin');
    await client.query(await fs.readFile(path.join(dir, f), 'utf8'));
    await client.query('insert into schema_migrations (name) values ($1)', [f]);
    await client.query('commit');
    console.log('migrated', f);
  }
  console.log('migrations are up to date');
} finally {
  client.release();
  await closeDb();
}
