/** The sign-in email: a link to confirm the address and sign in. */

import { escapeHtml } from './http.ts';

export function signInEmail({ name, link }: { name: string; link: string }) {
  const subject = 'Sign in to comment on The Fake Story of Music';
  const text = [
    `Hi ${name},`,
    '',
    'To confirm your email and sign in to comment on The Fake Story of Music, open this link:',
    '',
    link,
    '',
    'It works once, for the next 20 minutes.',
    '',
    'If you didn’t ask to sign in, ignore this email: nothing happens without the link.',
  ].join('\n');
  const html = `<p>Hi ${escapeHtml(name)},</p>
<p>To confirm your email and sign in to comment on The Fake Story of Music, open this link:</p>
<p><a href="${escapeHtml(link)}">Sign in to comment</a></p>
<p>It works once, for the next 20 minutes.</p>
<p style="color:#5c6760">If you didn’t ask to sign in, ignore this email: nothing happens without the link.</p>`;

  return { subject, text, html };
}
