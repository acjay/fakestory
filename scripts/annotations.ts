/**
 * Annotations: comments in Notion that tell the site to do something with
 * the words they're on.
 *
 * Every annotation has the same shape, so the import can save annotations it
 * doesn't know yet, and the site can learn a new kind without a re-import:
 *
 *   Name: body
 *   Name (attribute; key: value; key: a, b): body
 *
 * - The name is one to three words, e.g. "Footnote" or "Unreleased", stored
 *   as a lowercase slug ("footnote", "unreleased").
 * - Attributes, in parentheses, are separated by semicolons. Each is a flag
 *   ("sic") or a key and its value ("use: scale"). Values are kept as written;
 *   a kind that takes a list splits it on commas itself.
 * - The body is the rich text after the colon, and may be empty
 *   ("Unreleased:").
 *
 * Only a discussion's first comment counts: replies are discussion. A comment
 * that doesn't start this way is an ordinary comment, and isn't saved.
 *
 * The import keeps each annotation's block and marks the words it's anchored
 * to (`RichText.annotation_ids`). What each kind does is up to the site
 * (src/annotations.ts).
 */

import { termId as slug } from '../src/annotations.ts';
import type { Annotation, Block, RichText } from '../src/model.ts';
import {
  firstComments,
  indexBlocks,
  markAnchor,
  normalizeId,
  removeLeadingCharacters,
  type MarkdownAnchor,
  type NotionComment,
} from './anchors.ts';
import { withExamples } from '../src/regex.ts';

/** "Name:" or "Name (attributes):", at the start of a comment: a name of one to three words. */
const HEAD_PATTERN = withExamples(
  /^\s*(?<name>\p{L}[\p{L}\p{N}]*(?:[ -][\p{L}\p{N}]+){0,2})\s*(?:\((?<attributes>[^)]*)\))?\s*:\s*/u,
  {
    matches: {
      'Footnote: A note.': { name: 'Footnote' },
      'Unreleased:': { name: 'Unreleased' },
      'Glossary (use: scale; also: mode): A set of notes.': { name: 'Glossary', attributes: 'use: scale; also: mode' },
      'Demo link (wide):https://…': { name: 'Demo link', attributes: 'wide' },
    },
    rejects: ['Nice!', 'Coming soon', 'Is this right? Not sure: ask.', 'A long name of words: no', '3 things: a, b'],
  },
);

/** Read a comment's text as an annotation, or null if it's an ordinary comment. */
export function parseAnnotation(runs: RichText[], block: string): Annotation | null {
  const text = runs.map((run) => run.plain_text).join('');
  const head = text.match(HEAD_PATTERN);
  if (!head?.groups) {
    return null;
  }

  const attributes = parseAttributes(head.groups.attributes ?? '');
  return {
    name: slug(head.groups.name),
    ...(Object.keys(attributes).length > 0 ? { attributes } : {}),
    body: removeLeadingCharacters(runs, head[0].length),
    block,
  };
}

/** "sic; use: scale; also: mode, key" → { sic: true, use: "scale", also: "mode, key" }. */
function parseAttributes(text: string): Record<string, string | true> {
  const attributes: Record<string, string | true> = {};

  for (const part of text.split(';')) {
    const [key, ...value] = part.split(':');
    if (!slug(key)) {
      continue;
    }
    attributes[slug(key)] = value.length > 0 ? value.join(':').trim() : true;
  }

  return attributes;
}

/** A comment with the block it's on: the import fetches comments block by block. */
export type BlockComment = NotionComment & { block_id: string };

/** Every annotation, by discussion ID. */
export function selectAnnotations(comments: BlockComment[]): Record<string, Annotation> {
  const blocks = new Map(comments.map((comment) => [normalizeId(comment.discussion_id), comment.block_id]));
  const annotations: Record<string, Annotation> = {};

  for (const [id, comment] of firstComments(comments)) {
    const annotation = parseAnnotation(comment.rich_text, blocks.get(id) ?? comment.block_id);
    if (annotation) {
      annotations[id] = annotation;
    }
  }
  return annotations;
}

export type AnchoredAnnotations = {
  /** A copy of the block tree, with each anchored run's `annotation_ids`. */
  blocks: Block[];

  /** Anchors that couldn't be placed, by ID only. */
  problems: string[];
};

/**
 * Mark the words each annotation is anchored to. An annotation on a whole
 * block, with no words selected, is kept with its block alone: whether that's
 * a problem is up to its kind.
 */
export function anchorAnnotations(
  blocks: Block[],
  anchors: MarkdownAnchor[],
  annotations: Record<string, Annotation>,
): AnchoredAnnotations {
  const tree = structuredClone(blocks);
  const blocksById = indexBlocks(tree);
  const problems: string[] = [];

  for (const anchor of anchors) {
    for (const id of anchor.discussionIds.filter((discussionId) => discussionId in annotations)) {
      const problem = markAnchor(blocksById.get(anchor.blockId), anchor, id);
      if (problem) {
        problems.push(`Annotation ${id} ("${annotations[id].name}") in block ${anchor.blockId}: ${problem}`);
      }
    }
  }

  return { blocks: tree, problems };
}
