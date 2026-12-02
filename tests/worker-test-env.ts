/**
 * The Worker's bindings, for tests: a D1 database backed by an in-memory
 * SQLite database (Node's built-in node:sqlite), an email binding that
 * keeps what it sends, and a Turnstile that passes or fails on request.
 */

import { DatabaseSync } from 'node:sqlite';

import type { Database, EmailSender, Env, Statement } from '../worker/env.ts';

type Value = string | number | null;

export function testDatabase(): Database {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON');

  const statement = (sql: string, values: Value[] = []): Statement & { runNow: () => { changes: number } } => {
    const prepared = () => sqlite.prepare(sql);
    return {
      bind: (...next) => statement(sql, next),
      first: async <Row>() => (prepared().get(...values) as Row | undefined) ?? null,
      all: async <Row>() => ({ results: prepared().all(...values) as Row[] }),
      run: async () => ({ meta: { changes: Number(prepared().run(...values).changes) } }),
      runNow: () => ({ changes: Number(prepared().run(...values).changes) }),
    };
  };

  return {
    prepare: (sql) => statement(sql),
    batch: async (statements) => {
      sqlite.exec('BEGIN');
      try {
        const results = statements.map((each) => (each as ReturnType<typeof statement>).runNow());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

export type SentEmail = Parameters<EmailSender['send']>[0];

export function testEnv() {
  const sent: SentEmail[] = [];
  const env: Env = {
    ASSETS: { fetch: async () => new Response('asset') },
    DB: testDatabase(),
    EMAIL: {
      send: async (message) => {
        sent.push(message);
        return { messageId: `message-${sent.length}` };
      },
    },
    EMAIL_FROM: 'comments@fakestory.music',
    TURNSTILE_SECRET: 'secret',
  };
  return { env, sent };
}

/** Turnstile's answer: human, or not. */
export const turnstile = (success: boolean): typeof fetch =>
  (async () => new Response(JSON.stringify({ success }))) as typeof fetch;
