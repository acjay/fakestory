/**
 * Signing in to comment, by email: a commenter gives their name and email,
 * gets a link by email, and opening it confirms the address and signs them
 * in on that browser, for months. No passwords.
 *
 *   POST /api/sign-in           { name, email, returnTo, turnstileToken } → sends the link
 *   GET  /api/sign-in/confirm   ?token=…  → a page with a button to finish signing in
 *   POST /api/sign-in/confirm   token=…   → signs in, then back to the page they came from
 *   GET  /api/me                → who's signed in, if anyone
 *   PATCH /api/me               { name } → change the name shown with their comments
 *   POST /api/sign-out          → signs this browser out
 *   DELETE /api/me              → deletes their account, and signs them out everywhere
 *
 * The link opens a page with a button, rather than signing in straight away,
 * because some email services open links to scan them, which would use the
 * link up before its owner could.
 */

import type { Database, Env } from './env.ts';
import { signInEmail } from './email.ts';
import { cookie, escapeHtml, failure, isSameOrigin, json, jsonBody, page, randomToken, sha256 } from './http.ts';
import { isHuman } from './turnstile.ts';

/** The session cookie: only ever sent to this site, over HTTPS, and unreadable by the page's scripts. */
export const SESSION_COOKIE = '__Host-session';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** How long a sign-in link works, and a session lasts. */
export const LINK_LIFETIME = 20 * MINUTE;
export const SESSION_LIFETIME = 180 * DAY;

/** At most this many links to one address in 15 minutes, and from one IP address in an hour. */
const LINKS_PER_EMAIL = 3;
const LINKS_PER_IP = 10;

export const MAX_NAME_LENGTH = 60;

export type Commenter = { id: number; name: string; email: string };

/** Everything the handlers need beyond the request: the Worker's bindings, the time, and fetch (for Turnstile). */
export type Context = { env: Env; now: number; fetchImpl?: typeof fetch };

// ---------------------------------------------------------------------------
// Sending the link
// ---------------------------------------------------------------------------

export async function startSignIn(request: Request, { env, now, fetchImpl }: Context): Promise<Response> {
  if (!isSameOrigin(request)) {
    return failure(403, 'wrong-origin', 'Sign in from the site itself.');
  }
  const body = await jsonBody(request);
  if (!body) {
    return failure(400, 'bad-request', 'Expected a JSON body.');
  }

  const name = cleanName(body.name);
  const email = cleanEmail(body.email);
  if (!name) {
    return failure(400, 'bad-name', `Give a name of up to ${MAX_NAME_LENGTH} characters.`);
  }
  if (!email) {
    return failure(400, 'bad-email', 'That doesn’t look like an email address.');
  }

  const ip = request.headers.get('CF-Connecting-IP');
  if (!(await isHuman(body.turnstileToken, env.TURNSTILE_SECRET, ip, fetchImpl))) {
    return failure(400, 'not-verified', 'The check that you’re not a bot didn’t pass. Please try again.');
  }

  // Not too many emails to one address, or from one sender.
  const ipHash = ip ? await sha256(`ip:${ip}:${env.TURNSTILE_SECRET}`) : null;
  const toEmail = await env.DB.prepare('SELECT COUNT(*) AS count FROM sign_in_links WHERE email = ? AND created_at > ?')
    .bind(email, now - 15 * MINUTE)
    .first<{ count: number }>();
  const fromIp = ipHash
    ? await env.DB.prepare('SELECT COUNT(*) AS count FROM sign_in_links WHERE ip_hash = ? AND created_at > ?')
        .bind(ipHash, now - 60 * MINUTE)
        .first<{ count: number }>()
    : null;
  if ((toEmail?.count ?? 0) >= LINKS_PER_EMAIL || (fromIp?.count ?? 0) >= LINKS_PER_IP) {
    return failure(429, 'too-many', 'Too many sign-in emails for now. Check your inbox, or try again in a while.');
  }

  // The link, stored only by its hash.
  const token = randomToken();
  await env.DB.prepare(
    'INSERT INTO sign_in_links (token_hash, email, name, return_to, ip_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(await sha256(token), email, name, safeReturnTo(body.returnTo), ipHash, now, now + LINK_LIFETIME)
    .run();

  const link = `${new URL(request.url).origin}/api/sign-in/confirm?token=${token}`;
  const message = signInEmail({ name, link });
  try {
    await env.EMAIL.send({
      from: { name: 'The Fake Story of Music', email: env.EMAIL_FROM },
      to: { name, email },
      ...message,
    });
  } catch {
    return failure(502, 'email-failed', 'The sign-in email couldn’t be sent. Please try again later.');
  }

  return json({ sent: true }, 202);
}

// ---------------------------------------------------------------------------
// Opening the link
// ---------------------------------------------------------------------------

/** The link's page: who it signs in, and a button to do it. */
export async function confirmPage(request: Request, { env, now }: Context): Promise<Response> {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  const link = await usableLink(env.DB, token, now);
  if (!link) {
    return expiredPage();
  }

  return page(
    'Sign in to comment',
    `<p>Sign in as <strong>${escapeHtml(link.name)}</strong> (${escapeHtml(link.email)}) to comment on The Fake Story of Music?</p>
<form method="post" action="/api/sign-in/confirm">
  <input type="hidden" name="token" value="${escapeHtml(token)}">
  <button type="submit">Sign in</button>
</form>`,
  );
}

/** Pressing the button: the link is used up, and this browser signed in. */
export async function confirmSignIn(request: Request, { env, now }: Context): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (origin !== null && origin !== new URL(request.url).origin) {
    return page('Couldn’t sign in', '<p>Sign in from the link in your email.</p>', 403);
  }

  const form = await request.formData().catch(() => null);
  const token = String(form?.get('token') ?? '');
  const tokenHash = await sha256(token);

  // Use the link up, if it's still good: only one request can.
  const used = await env.DB.prepare(
    'UPDATE sign_in_links SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?',
  )
    .bind(now, tokenHash, now)
    .run();
  if (used.meta.changes !== 1) {
    return expiredPage();
  }
  const link = (await env.DB.prepare('SELECT email, name, return_to FROM sign_in_links WHERE token_hash = ?')
    .bind(tokenHash)
    .first<{ email: string; name: string; return_to: string }>())!;

  // The commenter, created on first sign-in. Signing in again updates their name.
  await env.DB.prepare(
    'INSERT INTO commenters (email, name, created_at) VALUES (?, ?, ?) ON CONFLICT (email) DO UPDATE SET name = excluded.name',
  )
    .bind(link.email, link.name, now)
    .run();
  const commenter = (await env.DB.prepare('SELECT id FROM commenters WHERE email = ?')
    .bind(link.email)
    .first<{ id: number }>())!;

  // A session for this browser.
  const session = randomToken();
  await env.DB.prepare('INSERT INTO sessions (token_hash, commenter_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256(session), commenter.id, now, now + SESSION_LIFETIME)
    .run();

  return new Response(null, {
    status: 303,
    headers: {
      Location: link.return_to,
      'Set-Cookie': sessionCookie(session, SESSION_LIFETIME / 1000),
      'Cache-Control': 'no-store',
    },
  });
}

function expiredPage(): Response {
  return page(
    'This link has expired',
    '<p>Sign-in links work once, for 20 minutes. To get a new one, open the comments on any page and sign in again.</p><p><a href="/">Back to the story</a></p>',
    410,
  );
}

/** A sign-in link, if its token is good: not used, and not expired. */
async function usableLink(db: Database, token: string, now: number) {
  if (!token) {
    return null;
  }
  return db
    .prepare('SELECT email, name FROM sign_in_links WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?')
    .bind(await sha256(token), now)
    .first<{ email: string; name: string }>();
}

// ---------------------------------------------------------------------------
// Being signed in
// ---------------------------------------------------------------------------

/** Who's signed in on this request's browser, if anyone. */
export async function signedIn(request: Request, { env, now }: Context): Promise<Commenter | null> {
  const token = cookie(request, SESSION_COOKIE);
  if (!token) {
    return null;
  }
  return env.DB.prepare(
    `SELECT commenters.id AS id, commenters.name AS name, commenters.email AS email
     FROM sessions JOIN commenters ON commenters.id = sessions.commenter_id
     WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
  )
    .bind(await sha256(token), now)
    .first<Commenter>();
}

export async function me(request: Request, context: Context): Promise<Response> {
  const commenter = await signedIn(request, context);
  return json(commenter ? { signedIn: true, name: commenter.name, email: commenter.email } : { signedIn: false });
}

export async function rename(request: Request, context: Context): Promise<Response> {
  const commenter = await signedIn(request, context);
  if (!commenter) {
    return failure(401, 'signed-out', 'Sign in first.');
  }
  if (!isSameOrigin(request)) {
    return failure(403, 'wrong-origin', 'Change your name from the site itself.');
  }

  const name = cleanName((await jsonBody(request))?.name);
  if (!name) {
    return failure(400, 'bad-name', `Give a name of up to ${MAX_NAME_LENGTH} characters.`);
  }
  await context.env.DB.prepare('UPDATE commenters SET name = ? WHERE id = ?').bind(name, commenter.id).run();
  return json({ signedIn: true, name, email: commenter.email });
}

export async function signOut(request: Request, { env }: Context): Promise<Response> {
  if (!isSameOrigin(request)) {
    return failure(403, 'wrong-origin', 'Sign out from the site itself.');
  }
  const token = cookie(request, SESSION_COOKIE);
  if (token) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?')
      .bind(await sha256(token))
      .run();
  }
  return json({ signedIn: false }, 200, { 'Set-Cookie': sessionCookie('', 0) });
}

/** Delete the commenter's account: their sessions everywhere, and (once there are comments) their comments. */
export async function deleteAccount(request: Request, context: Context): Promise<Response> {
  const commenter = await signedIn(request, context);
  if (!commenter) {
    return failure(401, 'signed-out', 'Sign in first.');
  }
  if (!isSameOrigin(request)) {
    return failure(403, 'wrong-origin', 'Delete your account from the site itself.');
  }

  const { DB } = context.env;
  await DB.batch([
    DB.prepare('DELETE FROM sessions WHERE commenter_id = ?').bind(commenter.id),
    DB.prepare('DELETE FROM sign_in_links WHERE email = ?').bind(commenter.email),
    DB.prepare('DELETE FROM commenters WHERE id = ?').bind(commenter.id),
  ]);
  return json({ signedIn: false, deleted: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function sessionCookie(value: string, maxAgeSeconds: number): string {
  return `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Lax`;
}

/** A name to show: trimmed, its spaces collapsed, no control characters, and not too long. */
export function cleanName(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const name = value
    .replace(/\p{Cc}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  return name && [...name].length <= MAX_NAME_LENGTH ? name : null;
}

/** An email address, lowercased: something@somewhere.tld, with no spaces. */
export function cleanEmail(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** Where to go after signing in: a page of this site, or the opening page. */
export function safeReturnTo(value: unknown): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')
    ? value
    : '/';
}
