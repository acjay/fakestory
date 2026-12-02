/**
 * What the Worker is given by Cloudflare (see wrangler.jsonc): the built
 * site's files, the comments database, a binding to send email, and the
 * settings and secrets set in the dashboard. Typed here by hand, for just
 * what the Worker uses, rather than with all of Cloudflare's types.
 */

/** The built site (dist/), served for everything but /api/. */
export type Assets = { fetch: (request: Request) => Promise<Response> };

/** A D1 database (Cloudflare's SQLite), as much of it as the Worker uses. */
export type Database = {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<unknown[]>;
};

export type Statement = {
  bind(...values: (string | number | null)[]): Statement;
  first<Row = Record<string, unknown>>(): Promise<Row | null>;
  all<Row = Record<string, unknown>>(): Promise<{ results: Row[] }>;
  run(): Promise<{ meta: { changes: number } }>;
};

/** An address to send from or to, with a display name. */
export type EmailAddress = { name: string; email: string };

/** Cloudflare's Email Service binding: sends a message, returning its ID. */
export type EmailSender = {
  send(message: {
    from: string | EmailAddress;
    to: string | EmailAddress;
    subject: string;
    text?: string;
    html?: string;
    replyTo?: string | EmailAddress;
  }): Promise<{ messageId: string }>;
};

export type Env = {
  ASSETS: Assets;
  DB: Database;
  EMAIL: EmailSender;

  /** Who sign-in emails come from, e.g. "comments@fakestory.music" (a var in wrangler.jsonc). */
  EMAIL_FROM: string;

  /** Turnstile's secret key, for checking the sign-in form isn't a bot (a secret, set in the dashboard). */
  TURNSTILE_SECRET: string;
};
