// Applies db/schema.sql to the database in DATABASE_URL.
//
// Guarantees:
//   * Schema-only. The script refuses to run if the SQL contains any data
//     writes (INSERT/UPDATE/DELETE/TRUNCATE) or destructive DDL
//     (DROP TABLE/COLUMN/SCHEMA/DATABASE). Existing production rows are never
//     touched, so no demo/seed data is inserted and no real data is deleted.
//   * Idempotent. db/schema.sql only uses CREATE ... IF NOT EXISTS and
//     ALTER TABLE ... ADD COLUMN IF NOT EXISTS, so it is safe to run on every
//     deploy.
//   * Atomic. Everything runs in one transaction behind an advisory lock, so
//     concurrent deploys cannot collide and a failure leaves the schema as it
//     was.
//
// Local usage:
//   pnpm db:migrate
//
// Vercel usage:
//   Runs automatically from the `vercel-build` script on every deployment.
//
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

/**
 * Minimal .env loader so `node scripts/db-migrate.mjs` works without flags.
 * Real environment variables always win.
 */
async function loadEnvFile() {
  if (process.env.DATABASE_URL) return
  try {
    const raw = await readFile(path.join(rootDir, '.env'), 'utf8')
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (!match) continue
      const [, key, value] = match
      if (process.env[key] !== undefined) continue
      process.env[key] = value.replace(/^(['"])(.*)\1$/, '$2')
    }
  } catch {
    // No .env file; rely on the real environment.
  }
}

/** Removes SQL comments so the safety check cannot trip on documentation. */
function stripComments(sql) {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ')
}

const DESTRUCTIVE_PATTERNS = [
  [/\bdrop\s+table\b/i, 'DROP TABLE'],
  [/\bdrop\s+column\b/i, 'DROP COLUMN'],
  [/\bdrop\s+schema\b/i, 'DROP SCHEMA'],
  [/\bdrop\s+database\b/i, 'DROP DATABASE'],
  [/\btruncate\b/i, 'TRUNCATE'],
  [/\bdelete\s+from\b/i, 'DELETE FROM'],
  [/\binsert\s+into\b/i, 'INSERT INTO'],
  [/\bupdate\s+[A-Za-z_][\w."]*\s+set\b/i, 'UPDATE ... SET'],
]

async function main() {
  await loadEnvFile()

  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    console.warn(
      '[db:migrate] DATABASE_URL is not set — skipping migration. ' +
        'Set it in your environment (or .env) and run `pnpm db:migrate`.',
    )
    return
  }

  const schemaPath = path.join(rootDir, 'db', 'schema.sql')
  const sql = await readFile(schemaPath, 'utf8')

  const stripped = stripComments(sql)
  const blocked = DESTRUCTIVE_PATTERNS.find(([pattern]) => pattern.test(stripped))
  if (blocked) {
    throw new Error(
      `db/schema.sql contains a forbidden statement (${blocked[1]}). ` +
        'Migrations may only create or extend tables, never write or delete data.',
    )
  }

  const isLocal = /(^|@)(localhost|127\.0\.0\.1|::1)(:|\/|$)/.test(connectionString)
  const client = new pg.Client({
    connectionString,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  })

  try {
    await client.connect()
    await client.query('BEGIN')
    // Serialize concurrent deploys (two pushes at once) on one lock key.
    await client.query('SELECT pg_advisory_xact_lock(8573241)')
    await client.query(sql)
    await client.query('COMMIT')
    console.log('✓ Database schema is up to date (db/schema.sql applied).')
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    await client.end().catch(() => {})
  }
}

main().catch((error) => {
  console.error(
    '✗ Database migration failed:',
    error instanceof Error ? error.message : error,
  )
  process.exitCode = 1
})
