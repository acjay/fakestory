/**
 * The links menu in the site header: a way to get in touch, the demos, the
 * source on GitHub, and the author's website (and on a preview build, its
 * pull request first), each with its icon. Icons are inline SVG in the text
 * color (`currentColor`), so they follow light and dark mode and need no
 * image files.
 */

import { HeaderMenu } from './HeaderMenu';

const LINKS = [
  { href: 'https://acjay.com/contact/#content', label: 'Tell me what you think!', Icon: ContactIcon },
  { href: '/demos/', label: 'Interactive demos', Icon: DemosIcon },
  { href: 'https://github.com/acjay/fakestory', label: 'Source code on GitHub', Icon: GitHubIcon },
  { href: 'https://acjay.com', label: 'Author’s website, acjay.com', Icon: AcjayIcon },
];

/** A link to the other way of reading the story: all on one page, or a section at a time. */
export type AlternateView = { href: string; label: string };

export function LinksMenu() {
  return (
    <HeaderMenu label="Links" icon={<LinkIcon />}>
      {(close) => <LinksList onFollow={close} />}
    </HeaderMenu>
  );
}

/** The links, each with its icon and name: the links menu's panel. */
/** On a preview build, its pull request (see scripts/previewLink.ts). */
// Only the site's build defines it; elsewhere (e.g. the prerender step), there's none.
const PREVIEW_LINK = typeof __PREVIEW_LINK__ === 'undefined' ? null : __PREVIEW_LINK__;

export function LinksList({
  onFollow,
  preview = PREVIEW_LINK,
}: {
  onFollow?: () => void;
  preview?: typeof PREVIEW_LINK;
}) {
  return (
    <nav aria-label="Elsewhere">
      <ul className="header-menu-list">
        {preview && (
          <li className="header-menu-preview">
            <a href={preview.url} className="header-menu-item" onClick={onFollow}>
              <span className="header-menu-item-icon">
                <PullRequestIcon />
              </span>
              {preview.label}
            </a>
          </li>
        )}
        {LINKS.map(({ href, label, Icon }) => (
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
    </nav>
  );
}

/** Two branches merging, from Lucide's "git-pull-request" (ISC). */
function PullRequestIcon() {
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
      <circle cx="18" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <path d="M13 6h3a2 2 0 0 1 2 2v7" />
      <line x1="6" x2="6" y1="9" y2="21" />
    </svg>
  );
}

/** Two chain links, from Lucide (ISC). */
function LinkIcon() {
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
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

/** GitHub's mark, from Octicons (MIT). */
function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
      />
    </svg>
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

/** The acjay.com logo, two interlocking arrows, traced in one color. */
function AcjayIcon() {
  return (
    <svg className="acjay-icon" viewBox="150 159 1700 1700" aria-hidden="true">
      <g fill="currentColor">
        <polygon points="682,596 1374,183 1608,916 1366,829 1248,1150 1373,1118 1099,1281 1311,702 1442,749 1307,364 986,564 1120,613 934,1129 761,1206 947,694" />
        <polygon points="1089,810 1172,979 1054,1303 1320,1402 627,1827 391,1077 642,1168 673,1082 582,1099 822,945 694,1295 557,1245 695,1631 1016,1432 881,1384" />
      </g>
    </svg>
  );
}
