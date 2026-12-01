/**
 * Parts that are coming soon: the author marks a part's heading in Notion
 * with a "Coming soon" comment (see scripts/comingSoon.ts), and the import
 * sets `coming_soon` on it. Such a part keeps its heading and introduction,
 * followed by a "Coming soon" callout that lists its sections' titles.
 *
 * On the published site, its sections' content is left out entirely, so it
 * isn't in the site at all, only their headings, for the table of contents;
 * links to them land on the part's page. In previews and local development,
 * everything stays, so the parts can be polished in place (see
 * scripts/unreleased.ts for which builds hide them).
 *
 * Type-only imports: this runs in the build's Vite plugin as well as the site.
 */

import type { Block, RichText, Story } from './model';

/** The callout block this adds: a type of our own, not Notion's. */
export const COMING_SOON_BLOCK = 'coming_soon_callout';

export type ComingSoonData = {
  /** The part's sections' titles, in order. */
  sections: string[];

  /** True where the sections still show below it (previews), false where they're left out. */
  preview: boolean;
};

export function withComingSoon(story: Story, { hide }: { hide: boolean }): Story {
  if (!story.blocks.some(isComingSoonPart)) {
    return story;
  }

  const blocks: Block[] = [];
  let part: Block | null = null; // the coming-soon part being passed through, if any
  let inSection = false;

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
    [COMING_SOON_BLOCK]: { sections: sectionsOf(heading), preview: !hide } satisfies ComingSoonData,
  });

  for (const block of story.blocks) {
    if (block.type === 'heading_1') {
      // The end of a coming-soon part with no sections: its callout closes its introduction.
      if (part && !inSection) {
        insertBeforeTrailingDivider(blocks, callout(part));
      }
      part = isComingSoonPart(block) ? block : null;
      inSection = false;
      blocks.push(block);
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

/** A heading that stays only for the table of contents: its section is left out. */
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
