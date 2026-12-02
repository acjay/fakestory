# Comments

> 🤖 **Agent-written.** This document was written by an AI agent.

Readers can comment on the story's pages. Comments stay out of the way unless a reader opens them, every comment waits for the author's approval before it appears, and commenters sign in with their name and email. This page covers how that works and how to set it up. It's being built in stages: so far, signing in.

## How signing in works

There are no passwords. A commenter gives their name and email, and gets a link by email. Opening it shows a page with a **Sign in** button; pressing it confirms the email and signs them in on that browser for 180 days.

- **The link** works once, for 20 minutes. It opens a page with a button, rather than signing in at once, because some email services open links to scan them, which would use the link up.
- **Spam:** the sign-in form has a Turnstile check (Cloudflare's alternative to a CAPTCHA), and at most 3 links go to one address in 15 minutes, and 10 from one IP address in an hour.
- **What's stored:** each commenter's name and email, and their sessions, in the comments database. Emails are never shown; names are, with comments. Links and session cookies are stored only as hashes, so the database alone can't sign anyone in. IP addresses are stored only as salted hashes, for the rate limit.
- **The cookie** (`__Host-session`) is set only when someone signs in: it's HTTPS-only, unreadable by the page's scripts, and sent only to this site. Readers who never sign in get no cookies.
- **Commenters can** change their name, sign out, and delete their account (signing them out everywhere).

## The API

The Worker (`worker/index.ts`) handles only `/api/*`; every other request goes straight to the built files.

| Request                                                         | Does                                         |
| --------------------------------------------------------------- | -------------------------------------------- |
| `POST /api/sign-in` `{ name, email, returnTo, turnstileToken }` | Sends a sign-in link                         |
| `GET /api/sign-in/confirm?token=…`                              | The link's page, with a **Sign in** button   |
| `POST /api/sign-in/confirm`                                     | Signs in, then back to `returnTo`            |
| `GET /api/me`                                                   | Who's signed in: `{ signedIn, name, email }` |
| `PATCH /api/me` `{ name }`                                      | Changes their name                           |
| `POST /api/sign-out`                                            | Signs this browser out                       |
| `DELETE /api/me`                                                | Deletes their account                        |

Requests that change something must come from the site itself (their `Origin`), and send JSON.

## The database

D1, Cloudflare's SQLite: `fakestory-comments` for production, `fakestory-comments-preview` for preview builds, so trying comments on a preview never touches real ones. The Worker creates its tables on first use (`worker/schema.ts`), so a new database needs no setup. Wrangler creates each database on the first deploy that needs it.

## One-time setup in Cloudflare

Before merging the first comments pull request:

1. **Workers Paid plan,** for the Email Service: **Workers & Pages → Plans**.
2. **Email Service:** turn on email sending for `fakestory.music`. Cloudflare adds the DNS records that let its emails reach inboxes (SPF, DKIM). The Worker sends from `comments@fakestory.music`.
3. **Turnstile:** **Turnstile → Add widget**, for the hostnames `fakestory.music` and `alanjay1.workers.dev` (previews). Keep its **site key** (public; it goes in the page) and **secret key**.
4. **The secret key:** in the `fakestory` Worker, **Settings → Variables and Secrets → Add**, type **Secret**, name `TURNSTILE_SECRET`, value the secret key. Add it for previews too.

Cloudflare's dashboard changes; if a step's name doesn't match, its search box finds them.

## Testing

`tests/worker-sign-in.test.ts` runs the API against an in-memory SQLite database standing in for D1 (`tests/worker-test-env.ts`). Locally, `npm run build` then `npx wrangler dev` runs the Worker with a local database; sign-in emails need the real Email Service.
