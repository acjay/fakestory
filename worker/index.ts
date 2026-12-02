/**
 * The site's Worker: the comments API under /api/, and the built site for
 * everything else (wrangler.jsonc sends only /api/ here first; other
 * requests go straight to the files).
 */

import { confirmPage, confirmSignIn, deleteAccount, me, rename, signOut, startSignIn, type Context } from './auth.ts';
import type { Env } from './env.ts';
import { failure } from './http.ts';
import { ensureSchema } from './schema.ts';

type Route = (request: Request, context: Context) => Promise<Response>;

const ROUTES: Record<string, Partial<Record<string, Route>>> = {
  '/api/sign-in': { POST: startSignIn },
  '/api/sign-in/confirm': { GET: confirmPage, POST: confirmSignIn },
  '/api/me': { GET: me, PATCH: rename, DELETE: deleteAccount },
  '/api/sign-out': { POST: signOut },
};

export async function handle(request: Request, env: Env, context: Partial<Context> = {}): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith('/api/')) {
    return env.ASSETS.fetch(request);
  }

  const route = ROUTES[pathname]?.[request.method];
  if (!route) {
    return ROUTES[pathname] ? failure(405, 'method', 'Not allowed.') : failure(404, 'not-found', 'No such API.');
  }

  await ensureSchema(env.DB);
  return route(request, { env, now: Date.now(), ...context });
}

export default {
  fetch: (request: Request, env: Env) => handle(request, env),
};
