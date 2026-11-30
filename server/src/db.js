import fs from 'node:fs';
import pg from 'pg';
import { config } from './config.js';

// One small interface over two drivers:
//  - pg (real Postgres, e.g. Supabase) when DATABASE_URL is set
//  - PGlite (Postgres compiled to WebAssembly, runs inside Node) for zero-setup local development and tests
let impl = null;

export async function initDb() {
  if (impl) return;
  if (config.databaseUrl) {
    const local = /@(localhost|127\.0\.0\.1)/.test(config.databaseUrl);
    const pool = new pg.Pool({
      connectionString: config.databaseUrl,
      ssl: local ? false : { rejectUnauthorized: false },
      max: 5,
    });
    impl = {
      query: (text, params) => pool.query(text, params),
      exec: (sql) => pool.query(sql),
      close: () => pool.end(),
    };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    let db;
    if (config.pgliteDir) {
      fs.mkdirSync(config.pgliteDir, { recursive: true });
      db = new PGlite(config.pgliteDir);
    } else {
      db = new PGlite();
    }
    await db.waitReady;
    impl = {
      query: (text, params) => db.query(text, params),
      exec: (sql) => db.exec(sql),
      close: () => db.close(),
    };
  }
  const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
  await impl.exec(schema);
}

export async function query(text, params = []) {
  const result = await impl.query(text, params);
  return result.rows;
}

export async function one(text, params = []) {
  const rows = await query(text, params);
  return rows[0] || null;
}

export async function closeDb() {
  if (impl) {
    await impl.close();
    impl = null;
  }
}
