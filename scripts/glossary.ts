/**
 * Glossary entries: terms the reader can look up wherever they're used.
 *
 * The author comments on a term where the story introduces it, starting the
 * comment with "Glossary: " and then the definition, e.g. "Glossary: The
 * interval between two notes whose frequencies are in a 3:2 ratio." on the
 * words "perfect fifth". The commented words name the entry, unless the
 * comment names it with "use:", e.g. "Glossary (use: scale): …" on "scales".
 * Other names for it go after "also:", e.g. "Glossary (also: fifth, P5): …",
 * and both can be given, separated by a semicolon:
 * "Glossary (use: scale; also: mode): …". Like footnotes, only the first
 * comment of an open discussion counts.
 *
 * Plurals are handled: an entry on "perfect fifths" is named "perfect fifth",
 * and found as either (src/plurals.ts). Where those rules go wrong, "(sic)"
 * takes the words as they are, and finds them only as written:
 * "Glossary (sic): …", or "Glossary (sic; also: …): …".
 *
 * The reader then finds the term's other uses itself, in the story and in
 * footnotes and other definitions (see src/glossary.tsx).
 */

import type { GlossaryEntry, RichText } from '../src/model.ts';
import { singular } from '../src/plurals.ts';
import { firstComments, removeLeadingCharacters, type MarkdownAnchor, type NotionComment } from './footnotes.ts';

export const GLOSSARY_PREFIX = 'Glossary: ';

/** "Glossary: ", or with settings in parentheses: "Glossary (use: scale; also: mode): ". */
const PREFIX_PATTERN = /^Glossary(?:\s*\(([^)]*)\))?: /;

/** A glossary comment: its definition, the name it gives the term, if any, other names, and "(sic)". */
export type GlossaryDefinition = { definition: RichText[]; name?: string; synonyms: string[]; verbatim?: boolean };

/** The definition in each glossary discussion, by discussion ID. */
export function selectGlossary(comments: NotionComment[]): Record<string, GlossaryDefinition> {
  const definitions: Record<string, GlossaryDefinition> = {};
  for (const [id, comment] of firstComments(comments)) {
    const text = comment.rich_text.map((run) => run.plain_text).join('');
    const prefix = text.match(PREFIX_PATTERN);

    if (prefix) {
      definitions[id] = {
        definition: removeLeadingCharacters(comment.rich_text, prefix[0].length),
        ...parseSettings(prefix[1] ?? ''),
      };
    }
  }
  return definitions;
}

/** The settings in parentheses, e.g. "use: scale; also: mode, key", or "sic". */
function parseSettings(settings: string): Omit<GlossaryDefinition, 'definition'> {
  let name: string | undefined;
  const synonyms: string[] = [];
  let verbatim = false;

  for (const part of settings.split(';')) {
    if (/^\s*sic\s*$/i.test(part)) {
      verbatim = true;
      continue;
    }
    const [, key, value] = part.match(/^\s*(use|also)\s*:(.*)$/i) ?? [];
    if (key?.toLowerCase() === 'use') {
      name = value.trim() || undefined;
    } else if (key) {
      synonyms.push(
        ...value
          .split(',')
          .map((each) => each.trim())
          .filter(Boolean),
      );
    }
  }

  return { ...(name ? { name } : {}), synonyms, ...(verbatim ? { verbatim } : {}) };
}

export type GlossaryResult = {
  /** The entries, by an ID made from the term, e.g. "perfect-fifth". */
  glossary: Record<string, GlossaryEntry>;

  /** Anything that couldn't be made into an entry, described by ID only. */
  problems: string[];
};

/**
 * Name each definition after the words it's anchored to. Every name, other
 * names included, must belong to one term only, so a use of it can't be
 * ambiguous.
 */
export function buildGlossary(
  anchors: MarkdownAnchor[],
  definitions: Record<string, GlossaryDefinition>,
): GlossaryResult {
  const glossary: Record<string, GlossaryEntry> = {};
  const problems: string[] = [];
  const named = new Set<string>();

  // Every name in use, as an ID ("perfect-fifth"), and the term it belongs to.
  const owners = new Map<string, string>();

  for (const anchor of anchors) {
    for (const discussionId of anchor.discussionIds.filter((id) => id in definitions)) {
      named.add(discussionId);

      const where = `Glossary entry ${discussionId} in block ${anchor.blockId}`;
      // Named by "use:", if given, or else by the anchored words, in the singular
      // unless "(sic)". With "use:", the anchored words are another name, unless
      // they're just its plural (e.g. "scales"), which matches anyway.
      const { definition, verbatim } = definitions[discussionId];
      const anchored = anchor.text.trim();
      const name = definitions[discussionId].name ?? (verbatim ? anchored : singular(anchored));
      const id = termId(name);
      const isSameName = termId(verbatim ? anchored : singular(anchored)) === id;
      const synonyms = [
        ...(isSameName ? [] : [anchored]),
        ...definitions[discussionId].synonyms.filter((synonym) => termId(synonym) !== termId(anchored)),
      ];

      if (!id) {
        problems.push(`${where}: its name has no words.`);
        continue;
      }
      const taken = [name, ...synonyms].map(termId).filter((key) => owners.has(key));
      if (taken.length > 0) {
        problems.push(`${where}: ${taken.length === 1 ? 'a name is' : 'names are'} already used by another term.`);
        continue;
      }

      for (const key of [name, ...synonyms].map(termId)) {
        owners.set(key, id);
      }
      glossary[id] = {
        name,
        definition,
        ...(synonyms.length > 0 ? { synonyms } : {}),
        ...(verbatim ? { verbatim } : {}),
      };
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
