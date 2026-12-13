/**
 * What the site does with each kind of annotation: Notion comments saved by
 * the import as a name, attributes and body, anchored to words (see
 * scripts/annotations.ts for the format).
 *
 * The import saves every annotation, known kind or not, so a new kind only
 * needs a case here, not a re-import. Turning them into the story the reader
 * renders happens as the story loads (src/loadStory.ts), and also during the
 * import, whose problems stop it, so a typo in Notion can't publish.
 *
 * The kinds:
 *
 * - `Footnote: text` on words: a footnote.
 * - `Dynamic: base tone + octave` on a number: a number that follows the
 *   reader's base tone (src/music/dynamicNumbers.ts).
 * - `Units: as written`, `Units: cents only` or `Units: octaves only` on
 *   words: how the reader's choice of pitch units treats them (see
 *   `RichText.units` in src/model.ts).
 * - `Glossary (use: name; also: other, names; sic): definition` on a term
 *   where the story introduces it (src/glossary.tsx).
 * - `Unreleased:` on a part's or a section's heading: left out until it's
 *   ready (src/unreleased.ts).
 * - `Flatten:` on a part's heading: the part reads as one page, its sections
 *   not pages of their own, nor listed in the table of contents
 *   (src/sectionPages.ts).
 *
 * Anything else is kept, and ignored.
 */

import {
  PITCH_UNITS_MARKS,
  type Annotation,
  type Block,
  type GlossaryEntry,
  type PitchUnitsMark,
  type RichText,
  type Story,
  type StoredStory,
} from './model.ts';
import { dynamicProblem } from './music/dynamicNumbers.ts';
import { singular } from './plurals.ts';

/** The story to render, and anything in its annotations that doesn't work, by ID only. */
export type Interpreted = { story: Story; problems: string[] };

export function interpretAnnotations(stored: StoredStory): Interpreted {
  const { title, annotations } = stored;

  // A snapshot from before annotations already has its footnotes and glossary.
  if (!annotations) {
    return {
      story: { title, blocks: stored.blocks, glossary: stored.glossary ?? {}, footnotes: stored.footnotes ?? {} },
      problems: [],
    };
  }

  const blocks = structuredClone(stored.blocks);
  const anchored = anchoredRuns(blocks);
  const problems: string[] = [];
  const footnotes: Record<string, RichText[]> = {};
  const glossary = new GlossaryBuilder(problems);

  // In story order, so e.g. the glossary's earlier term keeps a contested name.
  const ids = [...new Set([...anchored.keys(), ...Object.keys(annotations)])].filter((id) => id in annotations);

  for (const id of ids) {
    const annotation = annotations[id];
    const runs = anchored.get(id) ?? [];
    const text = runs.map((run) => run.plain_text).join('');
    const label = `${titleCase(annotation.name)} ${id} in block ${annotation.block}`;

    const needsWords = ['footnote', 'dynamic', 'glossary', 'units'].includes(annotation.name);
    if (needsWords && runs.length === 0) {
      problems.push(`${label}: no anchored text found in the page Markdown.`);
      continue;
    }

    switch (annotation.name) {
      case 'footnote': {
        const problem = mark(runs, 'footnote', id);
        if (problem) {
          problems.push(`${label}: ${problem}`);
        } else {
          footnotes[id] = annotation.body;
        }
        break;
      }

      case 'dynamic': {
        const expression = plainText(annotation.body).trim();
        const problem = dynamicProblem(text, expression) ?? mark(runs, 'dynamic', expression);
        if (problem) {
          problems.push(`${label}: ${problem}`);
        }
        break;
      }

      case 'units': {
        const choice = plainText(annotation.body).trim().toLowerCase() as PitchUnitsMark;
        const problem = PITCH_UNITS_MARKS.includes(choice)
          ? mark(runs, 'units', choice)
          : `"${choice}" isn't one of ${PITCH_UNITS_MARKS.map((each) => `"${each}"`).join(', ')}.`;
        if (problem) {
          problems.push(`${label}: ${problem}`);
        }
        break;
      }

      case 'glossary':
        glossary.add(label, text, annotation);
        break;

      case 'unreleased': {
        const heading = blocks.find((block) => sameId(block.id, annotation.block));
        if (!heading || (heading.type !== 'heading_1' && heading.type !== 'heading_2')) {
          problems.push(`${label}: not on a part's or a section's heading.`);
        } else {
          heading.unreleased = true;
        }
        break;
      }

      case 'flatten': {
        const heading = blocks.find((block) => sameId(block.id, annotation.block));
        if (!heading || heading.type !== 'heading_1') {
          problems.push(`${label}: not on a part's heading.`);
        } else {
          heading.flatten = true;
        }
        break;
      }
    }
  }

  return { story: { title, blocks, glossary: glossary.entries, footnotes }, problems };
}

/** The story to render, ignoring problems: the import has already reported them. */
export function storyFrom(stored: StoredStory): Story {
  return interpretAnnotations(stored).story;
}

// ---------------------------------------------------------------------------
// Anchored words
// ---------------------------------------------------------------------------

/** Every annotated run in a tree, by annotation ID, in story order. */
function anchoredRuns(blocks: Block[], found = new Map<string, RichText[]>()): Map<string, RichText[]> {
  for (const block of blocks) {
    for (const run of textRuns(block)) {
      for (const id of run.annotation_ids ?? []) {
        found.set(id, [...(found.get(id) ?? []), run]);
      }
    }
    anchoredRuns(block.children ?? [], found);
  }
  return found;
}

/** A block's own text: its rich text, or a table row's cells. */
function textRuns(block: Block): RichText[] {
  const data = block[block.type] as { rich_text?: RichText[]; cells?: RichText[][] } | undefined;
  return [...(data?.rich_text ?? []), ...(data?.cells?.flat() ?? [])];
}

/** Set a footnote, dynamic number or units mark on its runs, unless one of the same kind is already there. */
function mark<Key extends 'footnote' | 'dynamic' | 'units'>(
  runs: RichText[],
  key: Key,
  value: NonNullable<RichText[Key]>,
): string | null {
  const existing = runs.find((run) => run[key] && run[key] !== value)?.[key];
  if (existing) {
    const kind = { footnote: 'footnote', dynamic: 'dynamic number', units: 'units mark' }[key];
    return `overlaps ${kind} ${existing}; kept the earlier one.`;
  }

  for (const run of runs) {
    run[key] = value;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Glossary
// ---------------------------------------------------------------------------

/**
 * Glossary entries, named after the words they're anchored to, in the
 * singular unless "sic", or by "use:". Every name, other names included, must
 * belong to one term only, so a use of it can't be ambiguous.
 */
class GlossaryBuilder {
  readonly entries: Record<string, GlossaryEntry> = {};

  /** Every name in use, as an ID ("perfect-fifth"). */
  private readonly taken = new Set<string>();

  private readonly problems: string[];

  constructor(problems: string[]) {
    this.problems = problems;
  }

  add(label: string, words: string, { attributes = {}, body, block }: Annotation) {
    const verbatim = attributes.sic === true;
    const anchored = words.trim();
    const use = typeof attributes.use === 'string' ? attributes.use.trim() : '';
    const name = use || (verbatim ? anchored : singular(anchored));
    const id = termId(name);

    // With "use:", the anchored words are another name, unless they're just its plural.
    const isSameName = termId(verbatim ? anchored : singular(anchored)) === id;
    const synonyms = [
      ...(isSameName ? [] : [anchored]),
      ...listAttribute(attributes.also).filter((synonym) => termId(synonym) !== termId(anchored)),
    ];

    if (!id) {
      this.problems.push(`${label}: its name has no words.`);
      return;
    }
    const clashes = [name, ...synonyms].map(termId).filter((key) => this.taken.has(key));
    if (clashes.length > 0) {
      this.problems.push(`${label}: ${clashes.length === 1 ? 'a name is' : 'names are'} already used by another term.`);
      return;
    }

    for (const key of [name, ...synonyms].map(termId)) {
      this.taken.add(key);
    }
    this.entries[id] = {
      name,
      definition: body,
      introducedIn: block,
      ...(synonyms.length > 0 ? { synonyms } : {}),
      ...(verbatim ? { verbatim } : {}),
    };
  }
}

/** An attribute that lists things, e.g. "also: fifth, P5". */
export function listAttribute(value: string | true | undefined): string[] {
  return typeof value === 'string'
    ? value
        .split(',')
        .map((each) => each.trim())
        .filter(Boolean)
    : [];
}

/** A term's ID, or an annotation's name: its words, lowercased and joined with hyphens, e.g. "perfect-fifth". */
export function termId(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function plainText(runs: RichText[]): string {
  return runs.map((run) => run.plain_text).join('');
}

/** "demo-link" → "Demo link", for problems. */
function titleCase(name: string): string {
  const words = name.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Notion IDs appear both with and without dashes. */
function sameId(a: string, b: string): boolean {
  return a.replace(/-/g, '').toLowerCase() === b.replace(/-/g, '').toLowerCase();
}
