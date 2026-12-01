/**
 * Parts that are coming soon: the author marks a part's heading in Notion
 * with an "Unreleased:" comment, which sets `coming_soon` on it as the story
 * loads (see src/annotations.ts). Such a part keeps its heading and introduction,
 * followed by a "Coming soon" callout that lists its sections' titles.
 *
 * A section can be marked the same way, in a part that's released: it keeps
 * its page, with its heading and a callout, and its content is hidden.
 *
 * Its sections are hidden: only their headings stay, for the table of
 * contents, and links to them land on the part's page. The sections are
 * still in the site, though, and `?unreleased` on any address shows them, for
 * the rest of the browser tab (see `revealsUnreleased`); `?unreleased=0`
 * hides them again.
 */

import { useEffect, useMemo, useState } from 'react';

import type { Block, RichText, Story } from './model';

/** The callout block this adds: a type of our own, not Notion's. */
export const COMING_SOON_BLOCK = 'coming_soon_callout';

export type ComingSoonData = {
  /** What's coming soon: a whole part, or one section. */
  kind: 'part' | 'section';

  /** A part's sections' titles, in order; none for a section. */
  sections: string[];

  /** Whether its sections are showing anyway, through `?unreleased`. */
  revealed: boolean;
};

export function withComingSoon(story: Story, { hide }: { hide: boolean }): Story {
  // Nothing coming soon, or already applied (its callouts are in).
  if (!story.blocks.some(isComingSoon) || story.blocks.some((block) => block.type === COMING_SOON_BLOCK)) {
    return story;
  }

  const blocks: Block[] = [];
  let part: Block | null = null; // the coming-soon part being passed through, if any
  let inSection = false;
  let inComingSoonSection = false; // a section coming soon on its own, in a released part

  const sectionsOf = (heading: Block) => {
    const start = story.blocks.indexOf(heading) + 1;
    const end = story.blocks.findIndex((block, index) => index >= start && block.type === 'heading_1');
    return story.blocks
      .slice(start, end === -1 ? undefined : end)
      .filter((block) => block.type === 'heading_2')
      .map(textOf);
  };

  const callout = (heading: Block): Block => ({
    id: `${heading.id}-coming-soon`,
    type: COMING_SOON_BLOCK,
    [COMING_SOON_BLOCK]: {
      kind: heading.type === 'heading_1' ? 'part' : 'section',
      sections: heading.type === 'heading_1' ? sectionsOf(heading) : [],
      revealed: !hide,
    } satisfies ComingSoonData,
  });

  for (const block of story.blocks) {
    if (block.type === 'heading_1') {
      // The end of a coming-soon part with no sections: its callout closes its introduction.
      if (part && !inSection) {
        insertBeforeTrailingDivider(blocks, callout(part));
      }
      part = isComingSoonPart(block) ? block : null;
      inSection = false;
      inComingSoonSection = false;
      blocks.push(block);
      continue;
    }

    // A section coming soon on its own: it keeps its page, with its heading and a callout.
    if (!part && block.type === 'heading_2') {
      inComingSoonSection = block.coming_soon === true;
      blocks.push(block);
      if (inComingSoonSection) {
        blocks.push(callout(block));
      }
      continue;
    }
    if (inComingSoonSection && hide) {
      continue;
    }

    if (part && block.type === 'heading_2') {
      // The part's first section: its introduction is over.
      if (!inSection) {
        insertBeforeTrailingDivider(blocks, callout(part));
        inSection = true;
      }
      // Hidden, the heading stays only for the table of contents.
      blocks.push(hide ? { id: block.id, type: block.type, [block.type]: block[block.type], unreleased: true } : block);
      continue;
    }

    // A section's content: left out where hidden.
    if (part && inSection && hide) {
      continue;
    }
    blocks.push(block);
  }
  if (part && !inSection) {
    insertBeforeTrailingDivider(blocks, callout(part));
  }

  return { ...story, blocks, footnotes: hide ? footnotesUsedIn(blocks, story.footnotes) : story.footnotes };
}

export function isComingSoonPart(block: Block): boolean {
  return block.type === 'heading_1' && block.coming_soon === true;
}

/** A part or a section marked "Unreleased:". */
function isComingSoon(block: Block): boolean {
  return (block.type === 'heading_1' || block.type === 'heading_2') && block.coming_soon === true;
}

/** A heading that stays only for the table of contents: its section is hidden. */
export function isUnreleased(block: Block): boolean {
  return block.unreleased === true;
}

/** A divider at the end of a part's introduction closes the part, so the callout goes before it. */
function insertBeforeTrailingDivider(blocks: Block[], block: Block) {
  const index = blocks.at(-1)?.type === 'divider' ? blocks.length - 1 : blocks.length;
  blocks.splice(index, 0, block);
}

function textOf(block: Block): string {
  const data = block[block.type] as { rich_text?: RichText[] } | undefined;
  return (data?.rich_text ?? [])
    .map((run) => run.plain_text)
    .join('')
    .trim();
}

/** Only the footnotes the remaining blocks cite, so left-out sections' notes go too. */
function footnotesUsedIn(blocks: Block[], footnotes: Story['footnotes']): Story['footnotes'] {
  const used = new Set<string>();
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
    } else if (value && typeof value === 'object') {
      const footnote = (value as RichText).footnote;
      if (typeof footnote === 'string') {
        used.add(footnote);
      }
      Object.values(value).forEach(visit);
    }
  };
  visit(blocks);

  // A footnote's own text can cite another.
  for (const id of [...used]) {
    visit(footnotes[id]);
  }
  return Object.fromEntries(Object.entries(footnotes).filter(([id]) => used.has(id)));
}

/** The address parameter that shows unreleased sections, and where that choice lasts. */
export const REVEAL_PARAMETER = 'unreleased';
const REVEAL_KEY = 'fakestory.unreleased';

/**
 * Whether to show parts' unreleased sections: `?unreleased` in the address
 * says so, and is remembered for the rest of the tab, so moving between
 * pages keeps them; `?unreleased=0` hides them and forgets. The browser's
 * address and storage by default; others for tests.
 */
export function revealsUnreleased(
  search = globalThis.location?.search ?? '',
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = sessionStore(),
): boolean {
  const value = new URLSearchParams(search).get(REVEAL_PARAMETER);
  try {
    if (value === '0') {
      storage?.removeItem(REVEAL_KEY);
      return false;
    }
    if (value !== null) {
      storage?.setItem(REVEAL_KEY, '1');
      return true;
    }
    return storage?.getItem(REVEAL_KEY) === '1';
  } catch {
    // Storage blocked: only the address counts.
    return value !== null && value !== '0';
  }
}

function sessionStore(): Storage | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * The story as a reader sees it: parts coming soon with their sections
 * hidden, unless `?unreleased` shows them. Hidden at first, as the build
 * draws the pages ahead of time, then shown once in the browser if asked.
 */
export function useComingSoon(story: Story): Story {
  const [reveal, setReveal] = useState(false);
  useEffect(() => setReveal(revealsUnreleased()), []);
  return useMemo(() => withComingSoon(story, { hide: !reveal }), [story, reveal]);
}
