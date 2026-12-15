/**
 * The links at the foot of the main (contents) menu: the demos and a way to
 * get in touch, and on preview builds the build's pull request and the switch
 * for unreleased sections.
 */

import { useEffect, useState } from 'react';

import { PREVIEW_LINK, UnreleasedSwitch } from './PreviewTools';

const LINKS = [
  { href: '/demos/', label: 'Interactive demos' },
  { href: 'https://acjay.com/contact/#content', label: 'Tell me what you think!' },
];

/** A link to the other way of reading the story: all on one page, or a section at a time. */
export type AlternateView = { href: string; label: string };

/** The links, each with its icon and name. */
export function MenuLinks({ onFollow }: { onFollow?: () => void }) {
  // The pull request shows once the page's script runs: pages drawn ahead of time have
  // none, so the first render here must match them.
  const [preview, setPreview] = useState<typeof PREVIEW_LINK>(null);
  useEffect(() => setPreview(PREVIEW_LINK), []);

  const links = [...LINKS, ...(preview ? [{ href: preview.url, label: preview.label }] : [])];

  return (
    <>
      <ul className="header-menu-list menu-links">
        {links.map(({ href, label }) => (
          <li key={href}>
            <a href={href} className="header-menu-item" onClick={onFollow}>
              {label}
            </a>
          </li>
        ))}
      </ul>
      {preview && <UnreleasedSwitch />}
    </>
  );
}
