/**
 * The links at the foot of the main (contents) menu: the demos and a way to
 * get in touch, each with its icon, and on preview builds the build's pull
 * request. Icons are inline SVG in the text color (`currentColor`), so they
 * follow light and dark mode and need no image files.
 */

import { useEffect, useState } from 'react';

import { PREVIEW_LINK, PullRequestIcon } from './DevMenu';

const LINKS = [
  { href: '/demos/', label: 'Interactive demos', Icon: DemosIcon },
  { href: 'https://acjay.com/contact/#content', label: 'Tell me what you think!', Icon: ContactIcon },
];

/** A link to the other way of reading the story: all on one page, or a section at a time. */
export type AlternateView = { href: string; label: string };

/** The links, each with its icon and name. */
export function MenuLinks({ onFollow }: { onFollow?: () => void }) {
  // The pull request shows once the page's script runs: pages drawn ahead of time have
  // none, so the first render here must match them.
  const [preview, setPreview] = useState<typeof PREVIEW_LINK>(null);
  useEffect(() => setPreview(PREVIEW_LINK), []);

  const links = [...LINKS, ...(preview ? [{ href: preview.url, label: preview.label, Icon: PullRequestIcon }] : [])];

  return (
    <ul className="header-menu-list menu-links">
      {links.map(({ href, label, Icon }) => (
        <li key={href}>
          <a href={href} className="header-menu-item" onClick={onFollow}>
            <span className="header-menu-item-icon">
              <Icon />
            </span>
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** A speech bubble, for getting in touch, from Lucide's "message-circle" (ISC). */
function ContactIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  );
}

/** A sound wave, for the demos. */
function DemosIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        d="M2 12c1.7-5.3 3.3-8 5-8s3.3 2.7 5 8 3.3 8 5 8 3.3-2.7 5-8"
      />
    </svg>
  );
}
