import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pool } from '../lib/db.js';

const MIGRATIONS_DIR = join(import.meta.dirname, 'migrations');

// REMEMBER: a file in this ledger never runs again; change the schema with a new numbered file.
await pool.query(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    version    text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);
const { rows } = await pool.query('SELECT version FROM schema_migrations');
const applied = new Set(rows.map((row) => row.version));

// Zero-padded names sort correctly as plain strings: 001, 002, ... 010.
const files = (await readdir(MIGRATIONS_DIR)).filter((name) => name.endsWith('.sql')).sort();
const pending = files.filter((name) => !applied.has(name));

for (const file of pending) {
  const sql = await readFile(join(MIGRATIONS_DIR, file), 'utf8');
  const client = await pool.connect();
  try {
    // The migration and its ledger row commit together, or neither does.
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
    await client.query('COMMIT');
    console.log(`applied ${file}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(`FAILED ${file}: ${err.message}`);
    process.exitCode = 1;
    break; // later migrations may depend on this one
  } finally {
    client.release();
  }
}
if (pending.length === 0) console.log(`up to date: ${applied.size} migration(s) already applied`);
await pool.end();
