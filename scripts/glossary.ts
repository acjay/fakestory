/**
 * Glossary entries: terms the reader can look up wherever they're used.
 *
 * The author comments on a term where the story introduces it, starting the
 * comment with "Glossary: " and then the definition, e.g. "Glossary: The
 * interval between two notes whose frequencies are in a 3:2 ratio." on the
 * words "perfect fifth". The commented words name the entry. Like footnotes,
 * only the first comment of an open discussion counts.
 *
 * The reader then finds the term's other uses itself, in the story and in
 * footnotes and other definitions (see src/glossary.tsx).
 */

import type { GlossaryEntry, RichText } from '../src/model.ts';
import { firstComments, removeLeadingCharacters, type MarkdownAnchor, type NotionComment } from './footnotes.ts';

export const GLOSSARY_PREFIX = 'Glossary: ';

/** The definition in each glossary discussion, by discussion ID. */
export function selectGlossary(comments: NotionComment[]): Record<string, RichText[]> {
  const definitions: Record<string, RichText[]> = {};
  for (const [id, comment] of firstComments(comments)) {
    const text = comment.rich_text.map((run) => run.plain_text).join('');

    if (text.startsWith(GLOSSARY_PREFIX)) {
      definitions[id] = removeLeadingCharacters(comment.rich_text, GLOSSARY_PREFIX.length);
    }
  }
  return definitions;
}

export type GlossaryResult = {
  /** The entries, by an ID made from the term, e.g. "perfect-fifth". */
  glossary: Record<string, GlossaryEntry>;

  /** Anything that couldn't be made into an entry, described by ID only. */
  problems: string[];
};

/** Name each definition after the words it's anchored to. */
export function buildGlossary(anchors: MarkdownAnchor[], definitions: Record<string, RichText[]>): GlossaryResult {
  const glossary: Record<string, GlossaryEntry> = {};
  const problems: string[] = [];
  const named = new Set<string>();

  for (const anchor of anchors) {
    for (const discussionId of anchor.discussionIds.filter((id) => id in definitions)) {
      named.add(discussionId);

      const name = anchor.text.trim();
      const id = termId(name);
      if (!id) {
        problems.push(`Glossary entry ${discussionId} in block ${anchor.blockId}: its anchored text has no words.`);
      } else if (glossary[id]) {
        problems.push(`Glossary entry ${discussionId} in block ${anchor.blockId}: the term is already defined.`);
      } else {
        glossary[id] = { name, definition: definitions[discussionId] };
      }
    }
  }

  // E.g. a glossary comment on a whole block rather than on its term.
  for (const discussionId of Object.keys(definitions)) {
    if (!named.has(discussionId)) {
      problems.push(`Glossary entry ${discussionId}: no anchored text found in the page Markdown.`);
    }
  }

  return { glossary, problems };
}

/** A term's ID: its words, lowercased and joined with hyphens, e.g. "perfect-fifth". */
export function termId(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
}
