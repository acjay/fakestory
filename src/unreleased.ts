/**
 * Unreleased parts: the author marks a part's heading in Notion with an
 * "Unreleased:" comment, which sets `unreleased` on it as the story loads
 * (see src/annotations.ts). Such a part keeps its heading and introduction,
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
import { summaryOf } from './shareTags';

/** The callout block this adds: a type of our own, not Notion's. */
export const UNRELEASED_BLOCK = 'unreleased_callout';

export type UnreleasedData = {
  /** What's unreleased: a whole part, or one section. */
  kind: 'part' | 'section';

  /** A part's sections, in order, each with what it's about; none for a section. */
  sections: { title: string; summary?: string }[];

  /** Whether its sections are showing anyway, through `?unreleased`. */
  revealed: boolean;
};

export function withUnreleased(story: Story, { hide }: { hide: boolean }): Story {
  // Nothing unreleased, or already applied (its callouts are in).
  if (!story.blocks.some(isUnreleased) || story.blocks.some((block) => block.type === UNRELEASED_BLOCK)) {
    return story;
  }

  const blocks: Block[] = [];
  let part: Block | null = null; // the unreleased part being passed through, if any
  let inSection = false;
  let inUnreleasedSection = false; // a section unreleased on its own, in a released part

  // A part's sections: each heading_2 up to the next part, with the first line of what follows it.
  const sectionsOf = (heading: Block) => {
    const start = story.blocks.indexOf(heading) + 1;
    const end = story.blocks.findIndex((block, index) => index >= start && block.type === 'heading_1');
    const partBlocks = story.blocks.slice(start, end === -1 ? undefined : end);

    return partBlocks.flatMap((block, index) => {
      if (block.type !== 'heading_2') {
        return [];
      }
      const next = partBlocks.findIndex((each, at) => at > index && each.type === 'heading_2');
      const summary = summaryOf(partBlocks.slice(index + 1, next === -1 ? undefined : next));
      return [{ title: textOf(block), ...(summary ? { summary } : {}) }];
    });
  };

  const callout = (heading: Block): Block => ({
    id: `${heading.id}-unreleased`,
    type: UNRELEASED_BLOCK,
    [UNRELEASED_BLOCK]: {
      kind: heading.type === 'heading_1' ? 'part' : 'section',
      sections: heading.type === 'heading_1' ? sectionsOf(heading) : [],
      revealed: !hide,
    } satisfies UnreleasedData,
  });

  for (const block of story.blocks) {
    if (block.type === 'heading_1') {
      // The end of a unreleased part with no sections: its callout closes its introduction.
      if (part && !inSection) {
        insertBeforeTrailingDivider(blocks, callout(part));
      }
      part = isUnreleasedPart(block) ? block : null;
      inSection = false;
      inUnreleasedSection = false;
      blocks.push(block);
      continue;
    }

    // A section unreleased on its own: it keeps its page, with its heading and a callout.
    if (!part && block.type === 'heading_2') {
      inUnreleasedSection = block.unreleased === true;
      blocks.push(block);
      if (inUnreleasedSection) {
        blocks.push(callout(block));
      }
      continue;
    }
    if (inUnreleasedSection && hide) {
      continue;
    }

    if (part && block.type === 'heading_2') {
      // The part's first section: its introduction is over.
      if (!inSection) {
        insertBeforeTrailingDivider(blocks, callout(part));
        inSection = true;
      }
      // Hidden, the heading stays only for the table of contents.
      blocks.push(hide ? { id: block.id, type: block.type, [block.type]: block[block.type], left_out: true } : block);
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

  // Footnotes still shown: the story's, and its subpages'.
  const shown = [...blocks, ...(story.subpages ?? []).flatMap((subpage) => subpage.blocks)];
  return { ...story, blocks, footnotes: hide ? footnotesUsedIn(shown, story.footnotes) : story.footnotes };
}

export function isUnreleasedPart(block: Block): boolean {
  return block.type === 'heading_1' && block.unreleased === true;
}

/** A part or a section marked "Unreleased:". */
function isUnreleased(block: Block): boolean {
  return (block.type === 'heading_1' || block.type === 'heading_2') && block.unreleased === true;
}

/** A heading that stays only for the table of contents: its section is hidden. */
export function isLeftOut(block: Block): boolean {
  return block.left_out === true;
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
 * The story as a reader sees it: unreleased parts with their sections
 * hidden, unless `?unreleased` shows them. Hidden at first, as the build
 * draws the pages ahead of time, then shown once in the browser if asked.
 */
export function useUnreleased(story: Story): Story {
  const [reveal, setReveal] = useState(false);
  useEffect(() => setReveal(revealsUnreleased()), []);
  return useMemo(() => withUnreleased(story, { hide: !reveal }), [story, reveal]);
}
