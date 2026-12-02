import { describe, expect, it } from 'vitest';

import { cleanEmail, cleanName, LINK_LIFETIME, safeReturnTo, SESSION_COOKIE } from '../worker/auth.ts';
import { handle } from '../worker/index.ts';
import { testEnv, turnstile } from './worker-test-env.ts';

const ORIGIN = 'https://fakestory.music';

describe('signing in to comment', () => {
  // A site with its database, email and Turnstile, and helpers to call its API.
  const site = (human = true) => {
    const { env, sent } = testEnv();
    let now = 1_000_000;
    const call = (path: string, init: RequestInit = {}) =>
      handle(new Request(ORIGIN + path, init), env, { now, fetchImpl: turnstile(human) });
    const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
      call(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: ORIGIN, ...headers },
        body: JSON.stringify(body),
      });
    const startSignIn = (overrides: Record<string, unknown> = {}) =>
      post('/api/sign-in', {
        name: 'Ada',
        email: 'Ada@Example.com',
        returnTo: '/hertz-and-cents/',
        turnstileToken: 'ok',
        ...overrides,
      });
    const linkToken = (index = sent.length - 1) => sent[index].text!.match(/token=(?<token>[\w-]+)/)!.groups!.token;
    const confirm = (token: string) =>
      call('/api/sign-in/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: ORIGIN },
        body: new URLSearchParams({ token }),
      });
    const sessionFrom = (response: Response) =>
      response.headers.get('Set-Cookie')!.match(new RegExp(`${SESSION_COOKIE}=(?<value>[^;]*)`))!.groups!.value;
    const withSession = (session: string, init: RequestInit = {}) => ({
      ...init,
      headers: { ...(init.headers as Record<string, string>), Cookie: `${SESSION_COOKIE}=${session}`, Origin: ORIGIN },
    });
    return {
      env,
      sent,
      call,
      post,
      startSignIn,
      linkToken,
      confirm,
      sessionFrom,
      withSession,
      later: (ms: number) => (now += ms),
    };
  };

  it('sends a link to the address, then signs in with it, back on the page they came from', async () => {
    const s = site();

    const started = await s.startSignIn();
    expect(started.status).toBe(202);
    expect(s.sent).toHaveLength(1);
    expect(s.sent[0].to).toEqual({ name: 'Ada', email: 'ada@example.com' });
    expect(s.sent[0].text).toContain(`${ORIGIN}/api/sign-in/confirm?token=`);

    // The link opens a page with a button, without signing in yet.
    const page = await s.call(`/api/sign-in/confirm?token=${s.linkToken()}`);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('<strong>Ada</strong> (ada@example.com)');

    const confirmed = await s.confirm(s.linkToken());
    expect(confirmed.status).toBe(303);
    expect(confirmed.headers.get('Location')).toBe('/hertz-and-cents/');
    expect(confirmed.headers.get('Set-Cookie')).toMatch(/HttpOnly; Secure; SameSite=Lax/);

    const me = await s.call('/api/me', s.withSession(s.sessionFrom(confirmed)));
    expect(await me.json()).toEqual({ signedIn: true, name: 'Ada', email: 'ada@example.com' });
  });

  it('uses each link once, and only while it’s fresh', async () => {
    const s = site();
    await s.startSignIn();
    const token = s.linkToken();

    expect((await s.confirm(token)).status).toBe(303);
    expect((await s.confirm(token)).status).toBe(410);

    await s.startSignIn();
    s.later(LINK_LIFETIME + 1);
    expect((await s.confirm(s.linkToken())).status).toBe(410);
    expect((await s.call(`/api/sign-in/confirm?token=${s.linkToken()}`)).status).toBe(410);
  });

  it('turns away bots, bad names and addresses, and other sites', async () => {
    expect((await site(false).startSignIn()).status).toBe(400);
    expect((await site().startSignIn({ name: '   ' })).status).toBe(400);
    expect((await site().startSignIn({ email: 'not an email' })).status).toBe(400);
    expect((await site().post('/api/sign-in', {}, { Origin: 'https://elsewhere.example' })).status).toBe(403);
  });

  it('sends at most three links to an address in 15 minutes', async () => {
    const s = site();
    for (let i = 0; i < 3; i++) {
      expect((await s.startSignIn()).status).toBe(202);
    }
    expect((await s.startSignIn()).status).toBe(429);
    expect(s.sent).toHaveLength(3);
  });

  it('lets a commenter rename themselves, sign out, and delete their account', async () => {
    const s = site();
    await s.startSignIn();
    const session = s.sessionFrom(await s.confirm(s.linkToken()));
    const json = (body: unknown, method: string) =>
      s.withSession(session, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

    expect(await (await s.call('/api/me', json({ name: 'Ada L.' }, 'PATCH'))).json()).toMatchObject({ name: 'Ada L.' });

    const signedOut = await s.call('/api/sign-out', s.withSession(session, { method: 'POST' }));
    expect(signedOut.headers.get('Set-Cookie')).toContain('Max-Age=0');
    expect(await (await s.call('/api/me', s.withSession(session))).json()).toEqual({ signedIn: false });

    // Signed in again, then gone for good.
    await s.startSignIn();
    const again = s.sessionFrom(await s.confirm(s.linkToken()));
    expect((await s.call('/api/me', s.withSession(again, { method: 'DELETE' }))).status).toBe(200);
    expect(await (await s.call('/api/me', s.withSession(again))).json()).toEqual({ signedIn: false });
    expect(await s.env.DB.prepare('SELECT COUNT(*) AS count FROM commenters').first()).toEqual({ count: 0 });
  });

  it('serves the site for everything but /api/', async () => {
    expect(await (await site().call('/hertz-and-cents/')).text()).toBe('asset');
    expect((await site().call('/api/nothing')).status).toBe(404);
  });

  it('cleans names and addresses, and only goes back to the site’s own pages', () => {
    expect(cleanName('  Ada \n Lovelace ')).toBe('Ada Lovelace');
    expect(cleanName('x'.repeat(61))).toBeNull();
    expect(cleanEmail(' Ada@Example.COM ')).toBe('ada@example.com');
    expect(cleanEmail('ada@example')).toBeNull();
    expect(safeReturnTo('/intro/#where')).toBe('/intro/#where');
    expect(safeReturnTo('//evil.example/')).toBe('/');
    expect(safeReturnTo('https://evil.example/')).toBe('/');
  });
});
