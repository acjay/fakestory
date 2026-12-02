/**
 * Turnstile, Cloudflare's check that a form was sent by a person, not a
 * bot: the page gets a token from Turnstile's widget, and the Worker asks
 * Turnstile whether it's good. Used on the sign-in form, so bots can't use
 * it to send email.
 */

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export async function isHuman(
  token: unknown,
  secret: string,
  ip: string | null,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  if (typeof token !== 'string' || !token) {
    return false;
  }

  const form = new FormData();
  form.set('secret', secret);
  form.set('response', token);
  if (ip) {
    form.set('remoteip', ip);
  }

  try {
    const response = await fetchImpl(SITEVERIFY, { method: 'POST', body: form });
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}
