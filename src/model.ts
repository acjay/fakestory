/**
 * The content model the reader renders.
 *
 * Blocks and rich text deliberately mirror the Notion REST API's shapes (only
 * the subset we support), so an API snapshot can be rendered without a
 * translation step. Fields we don't use are ignored.
 */

/**
 * A run of inline content with uniform formatting. Blocks don't hold text
 * directly: a paragraph, heading, quote, etc. carries an array of these under
 * its type key, e.g. `block.paragraph.rich_text`.
 */
export type PitchUnitsMark = 'as written' | 'cents only' | 'octaves only';

export const PITCH_UNITS_MARKS: PitchUnitsMark[] = ['as written', 'cents only', 'octaves only'];

export type RichText = {
  type: 'text' | 'equation' | 'mention';
  plain_text: string;
  href?: string | null;
  text?: { content: string; link?: { url: string } | null };
  equation?: { expression: string };
  annotations?: {
    bold?: boolean;
    italic?: boolean;
    strikethrough?: boolean;
    underline?: boolean;
    code?: boolean;
  };

  /**
   * Our extension, not part of the Notion API: the ID of the footnote anchored
   * to this run. A footnote anchored across several runs (e.g. bold text then
   * plain text) has the same ID on each of them. Set by the importer.
   */
  footnote?: string;

  /**
   * Our extension: a number that follows the reader's base tone, as the
   * author's expression for it, e.g. "base tone + octave" on "400Hz". Set by
   * the importer from "Dynamic: " comments (see src/music/dynamicNumbers.ts).
   */
  dynamic?: string;

  /**
   * Our extension: how the reader's choice of pitch units (src/pitchUnits.ts)
   * treats this run, from a "Units: " comment. Pitch distances in the story's
   * text ("702 cents") are shown in the reader's units unless marked:
   *
   * - "as written": as the author wrote them, in either units, e.g. where
   *   the story defines the cent.
   * - "cents only" / "octaves only": shown only to readers using those
   *   units, e.g. a passage written both ways.
   */
  units?: PitchUnitsMark;

  /**
   * Our extension: the annotations anchored to this run, by ID (see
   * `Annotation`). Set by the importer; the reader derives `footnote` and
   * `dynamic` from them (see src/annotations.ts).
   */
  annotation_ids?: string[];
};

/**
 * A Notion comment that tells the site to do something, e.g. "Footnote: …" or
 * "Glossary (use: scale): …" (see scripts/annotations.ts for the format).
 * Saved whether or not the site knows its kind yet, so a new kind needs no
 * re-import.
 */
export type Annotation = {
  /** Its kind, as a lowercase slug, e.g. "footnote" or "unreleased". */
  name: string;

  /** What's in its parentheses: flags (`true`) and values, by lowercase key. */
  attributes?: Record<string, string | true>;

  /** The rich text after the colon, possibly empty. */
  body: RichText[];

  /** The block its comment is on. Its words, if any, carry its ID in `RichText.annotation_ids`. */
  block: string;
};

/**
 * One node in the page's block tree. As in the Notion API, the type-specific
 * data lives under a key named after the type: a block with
 * `type: 'paragraph'` has a `paragraph` field.
 */
export type Block = {
  id: string;
  type: string;
  has_children?: boolean;
  children?: Block[];

  /** Our extension: a part (heading_1) or section (heading_2) marked "Unreleased:" in Notion (see annotations.ts). */
  unreleased?: boolean;

  /** Our extension: a section heading kept only for the table of contents, its section left out. */
  left_out?: boolean;

  /** Our extension: a part (heading_1) marked "Flatten:" in Notion, read as one page (see sectionPages.ts). */
  flatten?: boolean;

  [typeKey: string]: unknown;
};

/** A term the reader can look up wherever it's used, e.g. "perfect fifth" (see src/glossary.tsx). */
export type GlossaryEntry = {
  /** The term, as written where the story introduces it. */
  name: string;

  /** Other names for it, e.g. "fifth" for "perfect fifth", which open it too. */
  synonyms?: string[];

  /** Found only as written, not in the plural: "(sic)" in its comment. */
  verbatim?: boolean;

  /** The block its comment is anchored in: where the story introduces it, by convention. */
  introducedIn?: string;

  definition: RichText[];
};

/** Lookup tables for the glossary terms and footnotes referenced from rich text. */
export type References = {
  /** Glossary entries, keyed by an ID made from the term, e.g. "perfect-fifth". */
  glossary: Record<string, GlossaryEntry>;

  /** Footnote text, keyed by the ID in `RichText.footnote`. */
  footnotes: Record<string, RichText[]>;
};

export type Story = References & {
  title: string;
  blocks: Block[];

  /** Pages embedded in the story's page, each shown on its own (see subpages.ts), once split off from `blocks`. */
  subpages?: Subpage[];
};

/** A page embedded in the story's page in Notion, e.g. "About the Fake Story of Music". */
export type Subpage = {
  /** In its address: its title, as a slug, e.g. "about-the-fake-story-of-music". */
  id: string;
  title: string;
  blocks: Block[];
};

/**
 * The story as the import saves it (content/story.json): blocks and
 * annotations, which the reader turns into a `Story` (src/annotations.ts).
 * Snapshots from before annotations have the footnotes and glossary instead.
 */
export type StoredStory = {
  title: string;
  blocks: Block[];
  annotations?: Record<string, Annotation>;
} & Partial<References>;
