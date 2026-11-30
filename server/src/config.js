import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;
const isProd = env.NODE_ENV === 'production';

if (isProd && (!env.JWT_SECRET || !env.ADMIN_EMAIL || !env.ADMIN_PASSWORD)) {
  throw new Error('JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD must be set in production');
}

export const config = {
  root,
  isProd,
  isTest: env.NODE_ENV === 'test',
  port: Number(env.PORT || 4000),

  // Postgres connection string (Supabase in production). Empty = embedded PGlite for local dev.
  databaseUrl: env.DATABASE_URL || '',
  // Folder for the embedded database. Empty string = in-memory (used by tests).
  pgliteDir: env.PGLITE_DIR ?? path.join(root, '.data', 'pglite'),

  jwtSecret: env.JWT_SECRET || 'dev-only-secret-do-not-use-in-production',

  // Supabase Storage. If not set, uploads are saved to server/uploads.
  supabaseUrl: (env.SUPABASE_URL || '').replace(/\/$/, ''),
  supabaseKey: env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseBucket: env.SUPABASE_BUCKET || 'invitation-media',
  uploadsDir: path.join(root, 'uploads'),

  clientDist: path.resolve(root, '..', 'client', 'dist'),

  adminName: env.ADMIN_NAME || 'Site Admin',
  adminEmail: (env.ADMIN_EMAIL || 'admin@example.com').toLowerCase(),
  adminPassword: env.ADMIN_PASSWORD || 'Admin@12345',
  seedDemo: env.SEED_DEMO !== 'false',
};
