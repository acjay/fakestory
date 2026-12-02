/** Small helpers for the Worker's responses and requests. */

/** A JSON response, never cached. */
export function json(body: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

/** An error, as JSON with a code the page can act on and a message it can show. */
export function failure(status: number, code: string, message: string): Response {
  return json({ error: code, message }, status);
}

/**
 * Whether a request that changes something came from the site itself, not
 * another site posting to it: its Origin must be this site's. (Session
 * cookies are SameSite=Lax as well.)
 */
export function isSameOrigin(request: Request): boolean {
  return request.headers.get('Origin') === new URL(request.url).origin;
}

/** A cookie's value from a request, if it has one. */
export function cookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get('Cookie') ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) {
      return value.join('=');
    }
  }
  return null;
}

/** A request's JSON body, or null if it isn't JSON. */
export async function jsonBody(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
    return null;
  }
  try {
    const body: unknown = await request.json();
    return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** A small HTML page, for the steps that happen outside the site's own pages (e.g. confirming a sign-in link). */
export function page(title: string, body: string, status = 200, headers: HeadersInit = {}): Response {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)} · The Fake Story of Music</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; font: 17px/1.5 system-ui, -apple-system, sans-serif; background: #f8f7f3; color: #252725; }
  main { max-width: 480px; margin: 12vh auto; padding: 0 20px; }
  h1 { font: 400 30px/1.2 Georgia, serif; margin: 0 0 16px; }
  button { font: inherit; font-weight: 600; min-height: 44px; padding: 0 20px; border: 0; border-radius: 8px; background: #264c45; color: #f8f7f3; cursor: pointer; }
  a { color: #264c45; }
  @media (prefers-color-scheme: dark) {
    body { background: #1a1d1b; color: #eeefea; }
    button { background: #a5d1bb; color: #191d1b; }
    a { color: #a5d1bb; }
  }
</style>
</head>
<body><main><h1>${escapeHtml(title)}</h1>${body}</main></body>
</html>`;

  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'",
      'X-Robots-Tag': 'noindex',
      ...headers,
    },
  });
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Random, URL-safe and unguessable: for sign-in links and sessions. */
export function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** SHA-256, in hex. Tokens are stored only hashed, so a leaked database holds no working links or sessions. */
export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
