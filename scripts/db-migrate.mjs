// Applies db/schema.sql to the database in DATABASE_URL.
// The schema is idempotent (CREATE ... IF NOT EXISTS), so this is safe to run
// any number of times. Run it with:
//
//   pnpm db:migrate
//
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error('DATABASE_URL is missing. Add it to .env or export it in your shell.')
  process.exit(1)
}

const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db', 'schema.sql')
const sql = await readFile(schemaPath, 'utf8')

const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } })

try {
  await client.connect()
  await client.query(sql)
  console.log('✓ Database schema is up to date (db/schema.sql applied).')
} catch (error) {
  console.error('✗ Database migration failed:', error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await client.end().catch(() => {})
}
