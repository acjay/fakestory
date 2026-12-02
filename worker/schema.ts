/**
 * The comments database's tables, created on first use, so a new database
 * (production's, or a preview's) needs no setup step. Each statement is
 * safe to run again; a change to a table goes in a new statement, never by
 * editing one that's already run somewhere.
 *
 * Times are milliseconds since 1970, as integers.
 */

import type { Database } from './env.ts';

const STATEMENTS = [
  // People who've confirmed their email. Their email is never shown; their name is, with their comments.
  `CREATE TABLE IF NOT EXISTS commenters (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    banned_at INTEGER
  )`,

  // Sign-in links sent, by the hash of their token: each works once, for a short while.
  `CREATE TABLE IF NOT EXISTS sign_in_links (
    token_hash TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    return_to TEXT NOT NULL,
    ip_hash TEXT,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    used_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS sign_in_links_by_email ON sign_in_links (email, created_at)`,
  `CREATE INDEX IF NOT EXISTS sign_in_links_by_ip ON sign_in_links (ip_hash, created_at)`,

  // Signed-in browsers, by the hash of the token in their cookie.
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    commenter_id INTEGER NOT NULL REFERENCES commenters (id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_by_commenter ON sessions (commenter_id)`,
];

const ready = new WeakSet<Database>();

/** Make sure the tables exist, once per database per Worker instance. */
export async function ensureSchema(db: Database): Promise<void> {
  if (ready.has(db)) {
    return;
  }
  await db.batch(STATEMENTS.map((sql) => db.prepare(sql)));
  ready.add(db);
}
